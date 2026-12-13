import { Router, Request, Response } from 'express';
import { generateSitemapXml } from '../services/sitemap.service';

const router = Router();

/**
 * GET /sitemap.xml
 * Returns XML sitemap with published pages and structured items.
 * Cached via publicCmsCache() based on CmsState.version.
 */
const lastGood = new Map<string, string>();
router.get(['/', '/sitemap.xml'], async (req: Request, res: Response): Promise<void> => {
  const site = req.baseUrl.startsWith('/wondergarten/') || req.hostname.toLowerCase() === 'wondergarten.schoolmart.in' ? 'wondergarten' : 'main';
  try {
    const xml = await generateSitemapXml(site);
    lastGood.set(site, xml);
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    res.status(200).send(xml);
  } catch (error) {
    console.error('[SeoRoutes] Error generating sitemap.xml:', error);
    const previous = lastGood.get(site);
    if (previous) { res.setHeader('Cache-Control', 'no-store'); res.status(200).type('application/xml').send(previous); return; }
    res.status(503).setHeader('Content-Type', 'text/plain').send('Error generating sitemap');
  }
});

export default router;
