import { approvedProjectStudies } from '../lib/wondergarten-projects';
import fs from 'fs';
import path from 'path';
import prisma from '../lib/prisma';
import { parsePageData } from '../lib/page-data';
import { CARD_COLLECTIONS } from './page-content/constants';
import { isRoomDraft, canonicalUrl, mainPagePath, wondergartenPath, isWondergartenSlug } from '../lib/site-pages';

let sitemapTimer: NodeJS.Timeout | null = null;

function isSearchRoute(pathname: string): boolean {
  const normalized = pathname.replace(/\/+$/, '') || '/';
  return normalized === '/find-solutions' || normalized.startsWith('/find-solutions/');
}

/**
 * Escapes special XML characters in string.
 */
export function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

/**
 * Generates sitemap.xml content from database pages and structured items.
 */
export async function generateSitemapXml(site: 'main' | 'wondergarten' = 'main'): Promise<string> {
  const siteUrl = canonicalUrl(site, '/').replace(/\/$/, '');

  // 1. Fetch published pages
  const pages = await prisma.page.findMany({
    where: { published: true },
    select: {
      id: true,
      slug: true,
      template: true,
      contentModel: true,
      pageData: true,
      updatedAt: true,
    },
    orderBy: { slug: 'asc' },
  });

  // Filter eligible pages
  const eligiblePages: Array<{
    id: number;
    slug: string;
    contentModel: string;
    updatedAt: Date;
  }> = [];

  const eligiblePageIdMap = new Map<number, string>();
  const projectUrls: Array<{ slug: string; updatedAt: Date }> = [];

  for (const page of pages) {
    const slug = (page.slug || '').trim();
    const lowerSlug = slug.toLowerCase();

    const specialistPath = wondergartenPath(slug);
    if (site === 'wondergarten' && specialistPath === undefined) continue;
    if (site === 'main' && isWondergartenSlug(slug) && slug !== 'kindergarten-design') continue;

    // Exclude home, test-*, draft-*
    if (!slug || lowerSlug === 'home' || lowerSlug.startsWith('test-') || lowerSlug.startsWith('draft-')) {
      continue;
    }

    // Check noindex in pageData
    const data = parsePageData(page.pageData);
    const isNoindex = Boolean(
      data.noindex === true ||
      (data.settings && typeof data.settings === 'object' && (data.settings as any).noindex === true) ||
      (data.seo && typeof data.seo === 'object' && (data.seo as any).noindex === true)
    );

    if (isNoindex || isRoomDraft(slug, data)) {
      continue;
    }

    const publicPath = site === 'wondergarten' ? specialistPath! : mainPagePath(slug, page.template);
    if (isSearchRoute(publicPath)) {
      continue;
    }

    if (site === 'wondergarten' && slug === 'wondergarten-page-projects') {
      for (const project of approvedProjectStudies(data)) {
        if (project.noindex !== true && (project.seo as { noindex?: boolean })?.noindex !== true) projectUrls.push({ slug: project.slug as string, updatedAt: page.updatedAt });
      }
    }
    eligiblePages.push({
      id: page.id,
      slug: publicPath,
      contentModel: page.contentModel,
      updatedAt: page.updatedAt,
    });

    if (page.contentModel === 'structured') {
      eligiblePageIdMap.set(page.id, publicPath);
    }
  }

  // 2. Fetch published items in CARD_COLLECTIONS for structured pages
  const items = await prisma.pageItem.findMany({
    where: {
      published: true,
      collection: { in: Array.from(CARD_COLLECTIONS) },
      page: {
        published: true,
        contentModel: 'structured',
      },
      slug: { not: '' },
    },
    select: {
      id: true,
      pageId: true,
      slug: true,
      data: true,
      updatedAt: true,
    },
    orderBy: [{ pageId: 'asc' }, { sortOrder: 'asc' }, { id: 'asc' }],
  });

  const eligibleItems: Array<{
    hubSlug: string;
    itemSlug: string;
    updatedAt: Date;
  }> = [];

  for (const item of items) {
    const hubSlug = eligiblePageIdMap.get(item.pageId);
    if (!hubSlug) continue; // Parent page was excluded

    const itemSlug = (item.slug || '').trim();
    const lowerItemSlug = itemSlug.toLowerCase();

    if (!itemSlug || lowerItemSlug.startsWith('test-') || lowerItemSlug.startsWith('draft-')) {
      continue;
    }

    // Check item data.seo?.noindex
    const itemData = (item.data && typeof item.data === 'object' ? item.data : {}) as Record<string, unknown>;
    const itemSeo = (itemData.seo && typeof itemData.seo === 'object' ? itemData.seo : {}) as Record<string, unknown>;
    if (itemSeo.noindex === true) {
      continue;
    }

    eligibleItems.push({
      hubSlug,
      itemSlug,
      updatedAt: item.updatedAt,
    });
  }

  const blogPosts = site === 'main' ? await prisma.blogPost.findMany({
    where: { published: true, noindex: false },
    select: { slug: true, updatedAt: true, blogcategory: { select: { slug: true } } },
    orderBy: { slug: 'asc' },
  }) : [];

  // 3. Build XML
  const urls: string[] = [];

  // Root URL
  if (site === 'main') urls.push(`  <url>\n    <loc>${escapeXml(siteUrl)}/</loc>\n  </url>`);

  // Page URLs
  for (const page of eligiblePages) {
    const loc = canonicalUrl(site, '/' + page.slug.replace(/^\/+/, ''));
    const lastmod = page.updatedAt.toISOString().split('T')[0];
    urls.push(`  <url>\n    <loc>${escapeXml(loc)}</loc>\n    <lastmod>${lastmod}</lastmod>\n  </url>`);
  }

  for (const project of projectUrls) {
    const loc = canonicalUrl(site, '/projects/' + project.slug);
    urls.push('  <url><loc>' + escapeXml(loc) + '</loc><lastmod>' + project.updatedAt.toISOString().split('T')[0] + '</lastmod></url>');
  }

  // Item URLs
  for (const item of eligibleItems) {
    const loc = canonicalUrl(site, `/${item.hubSlug.replace(/^\/+/, '')}/${item.itemSlug.replace(/^\/+/, '')}`.replace(/^\/\//, '/'));
    const lastmod = item.updatedAt.toISOString().split('T')[0];
    urls.push(`  <url>\n    <loc>${escapeXml(loc)}</loc>\n    <lastmod>${lastmod}</lastmod>\n  </url>`);
  }

  const topics = new Set(blogPosts.flatMap(post => post.blogcategory ? [post.blogcategory.slug] : []));
  for (const topic of topics) {
    const loc = siteUrl + '/blog?category=' + encodeURIComponent(topic);
    urls.push('  <url><loc>' + escapeXml(loc) + '</loc></url>');
  }

  for (const post of blogPosts) {
    const loc = `${siteUrl}/blog/${encodeURIComponent(post.slug)}`;
    const lastmod = post.updatedAt.toISOString().split('T')[0];
    urls.push(`  <url>\n    <loc>${escapeXml(loc)}</loc>\n    <lastmod>${lastmod}</lastmod>\n  </url>`);
  }

  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`;
}

/**
 * Atomically writes sitemap.xml to destination path by writing to a temporary file
 * and renaming it into place. Never throws.
 */
export async function writeSitemapFileAtomic(destPath?: string, site: 'main' | 'wondergarten' = 'main'): Promise<boolean> {
  const targetPath = destPath || (site === 'main' ? process.env.SITEMAP_WRITE_PATH : process.env.WONDERGARTEN_SITEMAP_WRITE_PATH);
  if (!targetPath) return false;

  let tempPath: string | null = null;
  try {
    const xml = await generateSitemapXml(site);
    const dir = path.dirname(targetPath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }

    tempPath = `${targetPath}.tmp.${process.pid}.${Date.now()}`;
    fs.writeFileSync(tempPath, xml, 'utf8');
    fs.renameSync(tempPath, targetPath);
    console.log(`[Sitemap] Atomically wrote sitemap to ${targetPath}`);
    return true;
  } catch (err) {
    console.warn(`[Sitemap] Failed to write atomic sitemap to ${targetPath}:`, err);
    if (tempPath && fs.existsSync(tempPath)) {
      try {
        fs.unlinkSync(tempPath);
      } catch {
        // Ignore cleanup failure
      }
    }
    return false;
  }
}

/**
 * Cancels any pending debounced sitemap generation timer.
 */
export function cancelPendingSitemapSync(): void {
  if (sitemapTimer) {
    clearTimeout(sitemapTimer);
    sitemapTimer = null;
  }
}

/** Writes configured targets in sequence and reports configuration or write failures. */
export async function syncSitemapFiles(): Promise<boolean> {
  const main = process.env.SITEMAP_WRITE_PATH;
  const wondergarten = process.env.WONDERGARTEN_SITEMAP_WRITE_PATH;
  if (main && wondergarten && path.resolve(main).toLowerCase() === path.resolve(wondergarten).toLowerCase()) {
    console.error('[Sitemap] Main and Wondergarten paths must be different');
    return false;
  }
  let success = true;
  if (main && !await writeSitemapFileAtomic(main, 'main')) success = false;
  if (wondergarten && !await writeSitemapFileAtomic(wondergarten, 'wondergarten')) success = false;
  return success;
}

let running = false;
let needsSync = false;
async function runSync(): Promise<void> {
  if (running) { needsSync = true; return; }
  running = true;
  try {
    const ok = await syncSitemapFiles();
    if (!ok) {
      console.warn('[Sitemap] Sync failed; retrying once');
      if (!await syncSitemapFiles()) console.error('[Sitemap] Retry failed');
    }
  } catch (error) {
    console.error('[Sitemap] Sync failed unexpectedly', error);
  } finally {
    running = false;
    if (needsSync) { needsSync = false; scheduleSitemapSync(0); }
  }
}

/** Debounces writes after content changes, preserving the last valid files on error. */
export function scheduleSitemapSync(delayMs = 10000): void {
  if (!process.env.SITEMAP_WRITE_PATH && !process.env.WONDERGARTEN_SITEMAP_WRITE_PATH) return;
  cancelPendingSitemapSync();
  sitemapTimer = setTimeout(() => { sitemapTimer = null; void runSync(); }, delayMs);
  sitemapTimer.unref?.();
}
