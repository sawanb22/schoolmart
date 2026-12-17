import crypto from 'crypto';
import { ISolutionsRepository, PublishedPageRecord } from './solutions-repository.interface';
import { compilePublishedFinderPages, PublishedFinderPage } from './search-page-suggestions.service';
import { safeImageUrl, safePublicPath } from './privacy';
import { SolutionCardDto, SolutionsTaxonomy, DataWatermarks, CaseStudyDto } from './types/solutions-card.types';
import type { SearchSite } from './types/solutions-search.types';

function resolveSiteCardPath(card: SolutionCardDto, pages: readonly PublishedFinderPage[]): string | undefined {
  const raw = (card.targetSlug || '').trim().replace(/^\/+|\/+$/g, '').toLowerCase();
  if (!raw || !/^[a-z0-9]+(?:-[a-z0-9]+)*(?:\/[a-z0-9]+(?:-[a-z0-9]+)*)*$/.test(raw)) return undefined;
  const bySlug = new Map(pages.map(page => [page.slug, page]));
  const byPath = new Map(pages.map(page => [page.targetUrl.replace(/^\/+|\/+$/g, ''), page]));
  const exact = bySlug.get(raw) || byPath.get(raw);
  if (exact) return exact.targetUrl;
  const [root, ...restParts] = raw.split('/');
  const rest = restParts.join('/');
  if (!rest) return undefined;
  const page = bySlug.get(root) || byPath.get(root);
  if (!page) return undefined;
  if (page.detailSlugs.has(rest)) {
    const path = page.targetUrl.replace(/\/+$/, '') + '/' + rest;
    if (safePublicPath(path)) return path;
  }
  return safePublicPath(page.targetUrl) ? page.targetUrl : undefined;
}

function unionCards(sets: readonly (readonly SolutionCardDto[])[]): readonly SolutionCardDto[] {
  const map = new Map<string, SolutionCardDto>();
  for (const cards of sets) {
    for (const card of cards) {
      if (!map.has(card.cardSlug)) map.set(card.cardSlug, card);
    }
  }
  return Object.freeze([...map.values()].sort((a, b) => {
    if (b.priority !== a.priority) return b.priority - a.priority;
    return a.cardSlug.localeCompare(b.cardSlug);
  }));
}

export class SolutionsIndexService {
  private cache: readonly SolutionCardDto[] = Object.freeze([]);
  private siteCards: Record<SearchSite, readonly SolutionCardDto[]> = {
    main: Object.freeze([]),
    wondergarten: Object.freeze([]),
  };
  private cardPaths: Record<SearchSite, ReadonlyMap<string, string>> = {
    main: new Map(),
    wondergarten: new Map(),
  };
  private publishedFinderPages: Record<SearchSite, readonly PublishedFinderPage[]> = {
    main: Object.freeze([]),
    wondergarten: Object.freeze([]),
  };
  private taxonomy: SolutionsTaxonomy | null = null;
  private caseStudies: readonly CaseStudyDto[] = Object.freeze([]);
  private version = '';
  private isInitialized = false;

  private currentRebuildPromise: Promise<void> | null = null;
  private needsRebuild = false;

  private initialNightlyTimer: NodeJS.Timeout | null = null;
  private heartbeatTimer: NodeJS.Timeout | null = null;
  private lastCmsVersion = 0;
  private memoizedCmsVersion: { version: number; expiresAt: number } | null = null;
  private clock: () => number = () => Date.now();
  private syncedWatermark: DataWatermarks = {
    pageMax: 0,
    pageCount: 0,
    cardMax: 0,
    cardCount: 0,
    taxonomyMax: 0,
    caseMax: 0,
    caseCount: 0,
    cmsVersion: 0,
  };

  constructor(private readonly repository: ISolutionsRepository) {}

  /**
   * Calculates milliseconds to the next occurrence of targetHour:targetMinute.
   * If now is at or past that target today, schedules for tomorrow.
   */
  static calculateDelayToTarget(now: Date, targetHour = 3, targetMinute = 0): number {
    const target = new Date(now);
    target.setHours(targetHour, targetMinute, 0, 0);
    if (now.getTime() >= target.getTime()) {
      target.setDate(target.getDate() + 1);
    }
    return Math.max(0, target.getTime() - now.getTime());
  }

  /**
   * Validates that all watermark fields are valid, finite, non-negative numbers.
   */
  static isValidWatermarks(w: any): w is DataWatermarks {
    return (
      w !== null &&
      typeof w === 'object' &&
      typeof w.pageMax === 'number' && !isNaN(w.pageMax) && isFinite(w.pageMax) && w.pageMax >= 0 &&
      typeof w.pageCount === 'number' && !isNaN(w.pageCount) && isFinite(w.pageCount) && w.pageCount >= 0 &&
      typeof w.cardMax === 'number' && !isNaN(w.cardMax) && isFinite(w.cardMax) && w.cardMax >= 0 &&
      typeof w.cardCount === 'number' && !isNaN(w.cardCount) && isFinite(w.cardCount) && w.cardCount >= 0 &&
      typeof w.taxonomyMax === 'number' && !isNaN(w.taxonomyMax) && isFinite(w.taxonomyMax) && w.taxonomyMax >= 0 &&
      (w.caseMax === undefined || (typeof w.caseMax === 'number' && !isNaN(w.caseMax) && isFinite(w.caseMax) && w.caseMax >= 0)) &&
      (w.caseCount === undefined || (typeof w.caseCount === 'number' && !isNaN(w.caseCount) && isFinite(w.caseCount) && w.caseCount >= 0)) &&
      (w.cmsVersion === undefined || (typeof w.cmsVersion === 'number' && !isNaN(w.cmsVersion) && isFinite(w.cmsVersion) && w.cmsVersion >= 0))
    );
  }

  /**
   * Promise-chaining mutex pattern.
   * Guarantees all concurrent callers wait until their rebuild is fully complete.
   */
  async rebuild(): Promise<void> {
    if (this.currentRebuildPromise) {
      this.needsRebuild = true;
      await this.currentRebuildPromise;
      if (this.needsRebuild) {
        return this.rebuild();
      }
      return;
    }

    this.currentRebuildPromise = (async () => {
      try {
        do {
          this.needsRebuild = false;
          await this.compileIndex();
        } while (this.needsRebuild);
      } finally {
        this.currentRebuildPromise = null;
      }
    })();

    await this.currentRebuildPromise;
  }

  private async compileIndex(): Promise<void> {
    const [rawCards, published, taxonomy, rawCaseStudies, currentCmsVersion] = await Promise.all([
      this.repository.fetchActiveCards(),
      this.repository.fetchPublishedPages
        ? this.repository.fetchPublishedPages()
        : this.repository.fetchPublishedSlugs(),
      this.repository.fetchTaxonomy(),
      this.repository.fetchCaseStudies(),
      this.repository.fetchCmsVersion
        ? this.repository.fetchCmsVersion()
        : this.repository.fetchDataWatermarks().then(w => w.cmsVersion ?? 1),
    ]);

    const publishedRecords: PublishedPageRecord[] = published instanceof Set
      ? [...published].map(slug => ({ slug, title: slug, published: true, pageData: {} }))
      : [...published];
    const publishedSlugs = new Set(
      publishedRecords.filter(page => page.published !== false).map(page => page.slug.trim())
    );

    const compiledBySite: Record<SearchSite, readonly PublishedFinderPage[]> = {
      main: Object.freeze(compilePublishedFinderPages('main', publishedRecords)),
      wondergarten: Object.freeze(compilePublishedFinderPages('wondergarten', publishedRecords)),
    };
    const compiledPagesBySlug: Record<SearchSite, ReadonlyMap<string, PublishedFinderPage>> = {
      main: new Map(compiledBySite.main.map(page => [page.slug, page])),
      wondergarten: new Map(compiledBySite.wondergarten.map(page => [page.slug, page])),
    };

    const compiledCardsBySite: Record<SearchSite, readonly SolutionCardDto[]> = {
      main: Object.freeze([]),
      wondergarten: Object.freeze([]),
    };
    const cardPathsBySite: Record<SearchSite, Map<string, string>> = {
      main: new Map(),
      wondergarten: new Map(),
    };

    for (const site of ['main', 'wondergarten'] as const) {
      const pages = compiledBySite[site];
      const valid: { card: SolutionCardDto; path: string }[] = [];
      for (const card of rawCards) {
        if (!card.active) continue;
        let path = resolveSiteCardPath(card, pages);
        if (!path) {
          // Saved cards always target an exact published page slug; validate the page per site.
          const page = compiledPagesBySlug[site].get((card.targetSlug || '').trim().toLowerCase());
          path = page?.targetUrl;
        }
        if (!path || !safePublicPath(path)) continue;
        valid.push({ card, path });
      }
      const validSlugs = new Set(valid.map(entry => entry.card.cardSlug));
      const frozenCards = valid.map(({ card, path }) => {
        cardPathsBySite[site].set(card.cardSlug, path);
        return Object.freeze({
          ...card,
          summary: card.summary,
          imageUrl: card.imageUrl ? (safeImageUrl(card.imageUrl) ?? null) : null,
          inclusions: Object.freeze([...card.inclusions]),
          keywords: Object.freeze([...card.keywords]),
          institutionTypes: Object.freeze([...card.institutionTypes]),
          secondaryCategorySlugs: Object.freeze([...card.secondaryCategorySlugs]),
          relatedCardSlugs: Object.freeze(
            (card.relatedCardSlugs || []).filter(
              slug => slug !== card.cardSlug && validSlugs.has(slug),
            ),
          ),
        });
      }).sort((a, b) => {
        if (b.priority !== a.priority) return b.priority - a.priority;
        return a.cardSlug.localeCompare(b.cardSlug);
      });
      compiledCardsBySite[site] = Object.freeze(frozenCards);
    }

    const validCards = rawCards.filter(card => card.active && (
      publishedSlugs.has(card.targetSlug) ||
      publishedSlugs.has(card.targetSlug.split('/')[0])
    ));
    const validSlugs = new Set(validCards.map(c => c.cardSlug));
    const sanitizedCards: SolutionCardDto[] = validCards.map(c => {
      const cleanRelated = (c.relatedCardSlugs || []).filter(
        slug => slug !== c.cardSlug && validSlugs.has(slug)
      );
      return {
        ...c,
        summary: c.summary,
        imageUrl: c.imageUrl ? (safeImageUrl(c.imageUrl) ?? null) : null,
        relatedCardSlugs: cleanRelated,
      };
    });
    const legacyCards = Object.freeze(
      sanitizedCards.map(c =>
        Object.freeze({
          ...c,
          inclusions: Object.freeze([...c.inclusions]),
          keywords: Object.freeze([...c.keywords]),
          institutionTypes: Object.freeze([...c.institutionTypes]),
          secondaryCategorySlugs: Object.freeze([...c.secondaryCategorySlugs]),
          relatedCardSlugs: Object.freeze([...c.relatedCardSlugs]),
        })
      )
    );
    const unionVisibleCards = unionCards([compiledCardsBySite.main, compiledCardsBySite.wondergarten]);

    const frozenCaseStudies: readonly CaseStudyDto[] = Object.freeze(
      (rawCaseStudies || []).map(cs => Object.freeze({ ...cs }))
    );

    // 4. Deterministic content hash (cards + taxonomy + case studies + site pages)
    const hashPayload = JSON.stringify({
      cards: legacyCards,
      siteCards: {
        main: compiledCardsBySite.main.map(card => ({
          ...card,
          targetUrl: cardPathsBySite.main.get(card.cardSlug),
        })),
        wondergarten: compiledCardsBySite.wondergarten.map(card => ({
          ...card,
          targetUrl: cardPathsBySite.wondergarten.get(card.cardSlug),
        })),
      },
      taxonomy: taxonomy || null,
      caseStudies: frozenCaseStudies,
      publishedPages: {
        main: compiledBySite.main.map(page => ({
          slug: page.slug, targetUrl: page.targetUrl, title: page.title, summary: page.summary,
          identity: [...page.identity], evidence: [...page.evidence], detailSlugs: [...page.detailSlugs],
        })),
        wondergarten: compiledBySite.wondergarten.map(page => ({
          slug: page.slug, targetUrl: page.targetUrl, title: page.title, summary: page.summary,
          identity: [...page.identity], evidence: [...page.evidence], detailSlugs: [...page.detailSlugs],
        })),
      },
    });
    const nextVersion = crypto.createHash('sha256').update(hashPayload).digest('hex').slice(0, 16);

    // 5. Atomic pointer swap
    this.cache = unionVisibleCards.length > 0 ? unionVisibleCards : legacyCards;
    this.siteCards = compiledCardsBySite;
    this.cardPaths = {
      main: new Map(cardPathsBySite.main),
      wondergarten: new Map(cardPathsBySite.wondergarten),
    };
    this.publishedFinderPages = compiledBySite;
    this.taxonomy = taxonomy ? Object.freeze(taxonomy) : null;
    this.caseStudies = frozenCaseStudies;
    this.version = nextVersion;
    this.lastCmsVersion = currentCmsVersion;
    this.isInitialized = true;
  }

  /**
   * Heartbeat polling for multi-worker Passenger environments.
   * Watermark only advances if rebuild() succeeds.
   */
  async checkSync(): Promise<boolean> {
    try {
      const current = await this.repository.fetchDataWatermarks();
      if (!SolutionsIndexService.isValidWatermarks(current)) {
        console.warn('[SolutionsIndexService] Background sync received invalid watermarks, skipping check');
        return false;
      }
      if (this.hasWatermarkAdvanced(current, this.syncedWatermark)) {
        await this.rebuild();
        this.syncedWatermark = current;
        return true;
      }
      return false;
    } catch (err: any) {
      console.warn('[SolutionsIndexService] Background sync check warning; watermark not advanced:', err?.message || err);
      return false;
    }
  }

  private hasWatermarkAdvanced(current: DataWatermarks, synced: DataWatermarks): boolean {
    return (
      current.pageMax > synced.pageMax ||
      current.pageCount !== synced.pageCount ||
      current.cardMax > synced.cardMax ||
      current.cardCount !== synced.cardCount ||
      current.taxonomyMax > synced.taxonomyMax ||
      (current.caseMax ?? 0) > (synced.caseMax ?? 0) ||
      (current.caseCount ?? 0) !== (synced.caseCount ?? 0) ||
      (current.cmsVersion !== undefined && synced.cmsVersion !== undefined && current.cmsVersion > synced.cmsVersion)
    );
  }

  /**
   * Schedules a daily background sync at targetHour:targetMinute (default: 03:00 AM off-peak).
   * Calculates milliseconds to the next off-peak target, runs the sync safely,
   * then repeats every 24 hours. Both timers are marked with .unref() so Node exits cleanly.
   */
  startNightlySync(targetHour = 3, targetMinute = 0): void {
    this.stopHeartbeat();

    const initialDelayMs = SolutionsIndexService.calculateDelayToTarget(new Date(), targetHour, targetMinute);
    this.initialNightlyTimer = setTimeout(async () => {
      try {
        await this.checkSync();
      } catch (err: any) {
        console.warn('[SolutionsIndexService] Off-peak nightly sync check warning:', err?.message || err);
      }

      this.heartbeatTimer = setInterval(async () => {
        try {
          await this.checkSync();
        } catch (err: any) {
          console.warn('[SolutionsIndexService] Off-peak nightly sync recurring interval warning:', err?.message || err);
        }
      }, 24 * 60 * 60 * 1000);

      if (this.heartbeatTimer.unref) {
        this.heartbeatTimer.unref();
      }
    }, initialDelayMs);

    if (this.initialNightlyTimer.unref) {
      this.initialNightlyTimer.unref();
    }
  }

  /**
   * Heartbeat interval polling (retained for backward compatibility or testing).
   * Defaults to 24 hours if no interval provided.
   */
  startHeartbeat(intervalMs = 86400000): void {
    if (this.heartbeatTimer || this.initialNightlyTimer) return;
    this.heartbeatTimer = setInterval(() => {
      this.checkSync().catch((err: any) => {
        console.warn('[SolutionsIndexService] Heartbeat sync warning:', err?.message || err);
      });
    }, intervalMs);
    // Unref timer so it doesn't prevent Node process exits or test runner completion
    if (this.heartbeatTimer.unref) {
      this.heartbeatTimer.unref();
    }
  }

  stopHeartbeat(): void {
    if (this.initialNightlyTimer) {
      clearTimeout(this.initialNightlyTimer);
      this.initialNightlyTimer = null;
    }
    if (this.heartbeatTimer) {
      clearInterval(this.heartbeatTimer);
      this.heartbeatTimer = null;
    }
  }

  stop(): void {
    this.stopHeartbeat();
  }

  getCards(): readonly SolutionCardDto[] {
    return this.cache;
  }

  getSiteCards(site: SearchSite): readonly SolutionCardDto[] {
    return this.siteCards[site];
  }

  getCardTargetUrl(site: SearchSite, cardSlug: string): string | undefined {
    return this.cardPaths[site].get(cardSlug);
  }

  getPublishedFinderPages(site: SearchSite = 'main'): readonly PublishedFinderPage[] {
    return this.publishedFinderPages[site];
  }

  getTaxonomy(): SolutionsTaxonomy | null {
    return this.taxonomy;
  }

  getCaseStudies(): readonly CaseStudyDto[] {
    return this.caseStudies;
  }

  getVersion(): string {
    return this.version;
  }

  isReady(): boolean {
    return this.isInitialized;
  }

  setClock(fn: () => number): void {
    this.clock = fn;
  }

  resetFreshnessMemo(): void {
    this.memoizedCmsVersion = null;
  }

  getLastCmsVersion(): number {
    return this.lastCmsVersion;
  }

  /**
   * Ensures the index reflects current CmsState.version across processes.
   * Compares lastCmsVersion with CmsState.version (memoized in-process for up to 5s).
   * If changed or index not ready, triggers rebuild() behind the mutex lock.
   */
  async ensureFresh(): Promise<void> {
    const now = this.clock();
    let currentVersion: number;

    if (this.memoizedCmsVersion && this.memoizedCmsVersion.expiresAt > now) {
      currentVersion = this.memoizedCmsVersion.version;
    } else {
      currentVersion = this.repository.fetchCmsVersion
        ? await this.repository.fetchCmsVersion()
        : ((await this.repository.fetchDataWatermarks()).cmsVersion ?? 1);
      this.memoizedCmsVersion = {
        version: currentVersion,
        expiresAt: now + 5000,
      };
    }

    if (!this.isInitialized || this.lastCmsVersion !== currentVersion) {
      await this.rebuild();
      this.memoizedCmsVersion = {
        version: this.lastCmsVersion,
        expiresAt: this.clock() + 5000,
      };
    }
  }
}
