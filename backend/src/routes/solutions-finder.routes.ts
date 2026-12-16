import { Router, Request, Response } from 'express';
import crypto from 'crypto';
import prisma from '../lib/prisma';
import { searchLogLimiter, solutionsSearchLimiter } from '../middleware/rate-limit.middleware';
import { finderService, FinderHttpError } from '../services/solutions-finder';
import { parseFinderQuery } from '../services/solutions-finder/finder-query';
import { redactPrivateText } from '../services/solutions-finder/privacy';

/**
 * Anonymize client IP address to protect privacy.
 * IPv4: Masks last octet to 0 (e.g., 192.168.1.123 -> 192.168.1.0)
 * IPv6: Hashes with SHA-256 and truncates to 12 hex chars.
 */
export function anonymizeIp(ip?: string | null): string | null {
  if (!ip || typeof ip !== 'string') return null;
  const cleanIp = ip.trim();
  if (!cleanIp) return null;

  // Handle standard IPv4 (or IPv4-mapped IPv6 like ::ffff:192.168.1.1)
  const ipv4Match = cleanIp.match(/(?:\d{1,3}\.){3}\d{1,3}/);
  if (ipv4Match) {
    const parts = ipv4Match[0].split('.');
    if (parts.length === 4) {
      parts[3] = '0';
      return parts.join('.');
    }
  }

  // IPv6 or localhost
  if (cleanIp === '::1') {
    return '127.0.0.0';
  }

  return crypto.createHash('sha256').update(cleanIp).digest('hex').slice(0, 12);
}

function bodyObject(req: Request): Record<string, unknown> {
  const body = req.body;
  if (!body || typeof body !== 'object' || Array.isArray(body)) return {};
  return body as Record<string, unknown>;
}

function withLegacyHints(input: Record<string, unknown>): Record<string, unknown> {
  const legacy = { ...input };
  if (legacy.institution == null && legacy.institutionType == null && legacy.institutionHint != null) {
    legacy.institution = legacy.institutionHint;
  }
  if (legacy.category == null && legacy.categorySlug == null && legacy.categoryHint != null) {
    legacy.category = legacy.categoryHint;
  }
  if (legacy.subcategory == null && legacy.subcategoryHint != null) {
    legacy.subcategory = legacy.subcategoryHint;
  }
  return legacy;
}

export interface SolutionsFinderRouteDeps {
  finderService?: Pick<typeof finderService, 'search' | 'loadMoreProducts'>;
  prisma?: Pick<typeof prisma, 'searchQueryLog'>;
}

export function createSolutionsFinderRouter(deps: SolutionsFinderRouteDeps = {}): Router {
  const router = Router();
  const finder = deps.finderService ?? finderService;
  const db = deps.prisma ?? prisma;

  async function handleSearch(req: Request, res: Response): Promise<void> {
    let input: Record<string, unknown>;
    if (req.method === 'GET') {
      input = {
        site: req.query.site,
        query: req.query.q ?? req.query.query ?? req.query.queryText,
        institution: req.query.institution ?? req.query.institutionType,
        category: req.query.category ?? req.query.categorySlug,
        subcategory: req.query.subcategory,
      };
    } else {
      input = withLegacyHints(bodyObject(req));
    }

    let parsed;
    try {
      parsed = parseFinderQuery(input);
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Invalid search request' });
      return;
    }

    try {
      const reply = await finder.search(parsed);
      res.json(reply);
    } catch (err) {
      if (err instanceof FinderHttpError) {
        res.status(err.status).json({ error: err.message });
        return;
      }
      console.error('Failed to process solutions search proposal:', err instanceof Error ? err.message : 'unknown error');
      res.status(500).json({ error: 'Failed to process solutions search proposal' });
    }
  }

  // POST & GET /api/solutions-finder/search - Intent Extraction, Scoring & Proposal Generation
  router.post('/search', solutionsSearchLimiter, handleSearch);
  router.get('/search', solutionsSearchLimiter, handleSearch);

  // POST /api/solutions-finder/products - Continuation for direct catalog matches
  router.post('/products', solutionsSearchLimiter, async (req: Request, res: Response): Promise<void> => {
    const body = bodyObject(req);
    if (body.site !== 'main' && body.site !== 'wondergarten') {
      res.status(400).json({ error: 'Invalid search site' });
      return;
    }
    const site = body.site;
    if (typeof body.token !== 'string' || !body.token.trim()) {
      res.status(400).json({ error: 'A search token and valid result offset are required.' });
      return;
    }
    if (typeof body.offset !== 'number' || !Number.isSafeInteger(body.offset) || body.offset < 0) {
      res.status(400).json({ error: 'A search token and valid result offset are required.' });
      return;
    }

    try {
      const page = await finder.loadMoreProducts(site, body.token, body.offset);
      res.json(page);
    } catch (err) {
      if (err instanceof FinderHttpError) {
        res.status(err.status).json({ error: err.message });
        return;
      }
      console.error('Failed to load additional products:', err instanceof Error ? err.message : 'unknown error');
      res.status(503).json({ error: 'Unable to load additional products. Please try again.' });
    }
  });

  // POST /api/solutions-finder/log - Record telemetry from user search query
  router.post('/log', searchLogLimiter, async (req: Request, res: Response): Promise<void> => {
    try {
      const {
        queryText,
        institutionType,
        categorySlug,
        matchedCardSlugs,
        matchedCount,
        confidenceScore,
      } = req.body || {};

      if (!queryText || typeof queryText !== 'string' || !queryText.trim()) {
        res.status(400).json({ error: 'queryText is required and cannot be empty' });
        return;
      }

      const trimmedQuery = redactPrivateText(queryText.trim()).slice(0, 300);
      if (!trimmedQuery) {
        res.status(400).json({ error: 'queryText is required and cannot be empty' });
        return;
      }

      // Sanitize matchedCardSlugs
      const sanitizedSlugs: string[] = Array.isArray(matchedCardSlugs)
        ? matchedCardSlugs
            .filter(s => typeof s === 'string' && s.trim().length > 0)
            .map(s => s.trim())
            .slice(0, 50)
        : [];

      // Compute matched count
      const count = typeof matchedCount === 'number' && matchedCount >= 0
        ? Math.floor(matchedCount)
        : sanitizedSlugs.length;

      // Sanitize confidence score
      let clampedConfidence: number | null = null;
      if (typeof confidenceScore === 'number' && !isNaN(confidenceScore)) {
        clampedConfidence = Math.max(0, Math.min(1, confidenceScore));
      }

      // Extract and anonymize IP
      const rawIp = (req.headers['x-forwarded-for'] as string)?.split(',')[0] || req.socket.remoteAddress || req.ip;
      const userIp = anonymizeIp(rawIp);

      const log = await db.searchQueryLog.create({
        data: {
          queryText: trimmedQuery,
          institutionType: typeof institutionType === 'string' && institutionType.trim() ? institutionType.trim().slice(0, 100) : null,
          categorySlug: typeof categorySlug === 'string' && categorySlug.trim() ? categorySlug.trim().slice(0, 100) : null,
          matchedCardSlugs: sanitizedSlugs,
          matchedCount: count,
          confidenceScore: clampedConfidence,
          userIp,
          converted: false,
        },
        select: {
          id: true,
          queryText: true,
          matchedCount: true,
          createdAt: true,
        },
      });

      res.status(201).json({ success: true, logId: log.id });
    } catch (err) {
      console.error('Failed to log search query:', err instanceof Error ? err.message : 'unknown error');
      res.status(500).json({ error: 'Failed to record search query log' });
    }
  });

  // PATCH /api/solutions-finder/log/:id/convert - Flag query as converted
  router.patch('/log/:id/convert', searchLogLimiter, async (req: Request, res: Response): Promise<void> => {
    try {
      const logId = parseInt(String(req.params.id), 10);
      if (isNaN(logId) || logId <= 0) {
        res.status(400).json({ error: 'Valid positive integer log id is required' });
        return;
      }

      const existing = await db.searchQueryLog.findUnique({
        where: { id: logId },
        select: { id: true, converted: true },
      });

      if (!existing) {
        res.status(404).json({ error: 'Search query log not found' });
        return;
      }

      if (!existing.converted) {
        await db.searchQueryLog.update({
          where: { id: logId },
          data: { converted: true },
        });
      }

      res.json({ success: true, logId, converted: true });
    } catch (err) {
      console.error('Failed to mark search query converted:', err instanceof Error ? err.message : 'unknown error');
      res.status(500).json({ error: 'Failed to update search conversion' });
    }
  });

  return router;
}

export default createSolutionsFinderRouter();
