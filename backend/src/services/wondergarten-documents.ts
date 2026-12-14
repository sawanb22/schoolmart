import helmet from 'helmet';
import { readFile } from 'node:fs/promises';
import type { RequestHandler } from 'express';
import { canonicalUrl, wondergartenSlug } from '../lib/site-pages';
import { parsePageData } from '../lib/page-data';
import prisma from '../lib/prisma';
import { logger } from '../lib/logger';
import { escapeXml } from './sitemap.service';

const proxyPrefix = '/_sites/wondergarten';
const documentPolicy = helmet.contentSecurityPolicy({ directives: {
  defaultSrc: ["'self'"], connectSrc: ["'self'", 'https://api.schoolmart.in'],
  imgSrc: ["'self'", 'https:', 'data:'], frameAncestors: ["'none'"],
  styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
  fontSrc: ["'self'", 'https://fonts.gstatic.com', 'data:'],
  frameSrc: ['https://www.youtube.com', 'https://www.google.com'],
} });
const shared = /^\/(?:login|register|registration|my-account|request-quote|admin|find-solutions|furniture|contact-us|product|completed-projects|catalogues|shop|wishlist)(?:\/|$)/;
const text = (...values: unknown[]) => values.map(value =>
  typeof value === 'string' ? value.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim() : ''
).find(Boolean) || '';

function documentHead(url: string, pageTitle: string, data: Record<string, unknown>) {
  const name = text(data.seoTitle, data.heroTitle, data.title, data.pageTitle, pageTitle, 'SchoolMart');
  const title = escapeXml(/schoolmart/i.test(name) ? name : name + ' | SchoolMart');
  const description = text(data.seoDescription, data.heroSubtitle, data.summary, data.description);
  const head = [
    '<title data-wg-head>' + title + '</title>',
    '<link data-wg-head rel="canonical" href="' + escapeXml(url) + '">',
    '<meta data-wg-head property="og:url" content="' + escapeXml(url) + '">',
    '<meta data-wg-head property="og:title" content="' + title + '">',
    '<meta data-wg-head property="og:type" content="website">',
  ];
  if (description) {
    head.push('<meta data-wg-head name="description" content="' + escapeXml(description) + '">',
      '<meta data-wg-head property="og:description" content="' + escapeXml(description) + '">');
  }
  const image = text(data.ogImage, data.heroImage, data.featuredImage, data.image);
  if (image) {
    try {
      const src = new URL(image, 'https://schoolmart.in');
      if (src.protocol === 'https:' && !src.hostname.endsWith('.vercel.app')) {
        head.push('<meta data-wg-head property="og:image" content="' + escapeXml(src.href) + '">');
      }
    } catch { /* An invalid optional image does not invalidate the page. */ }
  }
  if (data.noindex) head.push('<meta data-wg-head name="robots" content="noindex">');
  else {
    const facts = { '@context': 'https://schema.org', '@type': 'WebPage', name, url, description: description || undefined };
    head.push('<script data-wg-head type="application/ld+json">' + JSON.stringify(facts).replace(/</g, '\\u003c') + '</script>');
  }
  return head.join('\n');
}

// Read publication state on every document request, independently of the SPA's API cache.
export function wondergartenDocuments(shellPath: string): RequestHandler {
  return async (req, res, next) => {
    const proxy = req.path.startsWith(proxyPrefix + '/');
    if ((!proxy && req.hostname.toLowerCase() !== 'wondergarten.schoolmart.in') ||
        !['GET', 'HEAD'].includes(req.method)) return next();
    const path = (proxy ? req.path.slice(proxyPrefix.length) : req.path).replace(/\/$/, '') || '/';
    if (!proxy && (/^\/(?:api|uploads|assets)\//.test(path) || /^\/[^/]+\.(?:ico|png|webmanifest)$/.test(path))) return next();
    res.set('Cache-Control', 'no-store');
    if (path === '/robots.txt') {
      res.type('text').send('User-agent: *\nAllow: /\nSitemap: ' + canonicalUrl('wondergarten', '/sitemap.xml') + '\n');
      return;
    }
    if (shared.test(path)) {
      res.redirect(302, canonicalUrl('main', path) + req.url.slice(req.path.length));
      return;
    }
    try {
      const slug = wondergartenSlug(path);
      const page = slug && await prisma.page.findFirst({
        where: { slug, published: true }, select: { title: true, pageData: true },
      });
      if (!page) {
        res.status(404).set('X-Robots-Tag', 'noindex').type('text').send('Page not found');
        return;
      }
      const data = parsePageData(page.pageData);
      if (data.noindex || (data.settings as { noindex?: boolean })?.noindex === true ||
          (data.seo as { noindex?: boolean })?.noindex === true) {
        data.noindex = true;
        res.set('X-Robots-Tag', 'noindex');
      }
      const head = documentHead(canonicalUrl('wondergarten', path), page.title, data);
      const shell = await readFile(shellPath, 'utf8');
      const html = shell.replace(/<title>[^<]*<\/title>/i, '')
        .replace(/<meta\s+name="description"[^>]*>/i, '').replace('</head>', () => head + '</head>');
      documentPolicy(req, res, err => err ? next(err) : res.type('html').send(html));
    } catch (err) {
      logger.error({ err }, 'Wondergarten document unavailable');
      res.status(503).set('Retry-After', '60').type('text').send('Temporarily unavailable');
    }
  };
}
