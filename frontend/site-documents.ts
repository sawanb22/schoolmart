import type { Connect, Plugin } from 'vite';
import { isWondergartenPath, PREVIEW_PREFIX } from './src/lib/site-paths';

// Intercept document requests before Vite's SPA fallback. Other hosts keep their existing routes.
const checkDocument: Connect.NextHandleFunction = (req, res, next) => {
  const host = req.headers.host?.split(':')[0].toLowerCase().replace(/\.$/, '');
  const path = req.url?.split('?')[0] || '/';
  const preview = path === PREVIEW_PREFIX || path.startsWith(PREVIEW_PREFIX + '/');
  const unknown = host === 'wondergarten.localhost' && !isWondergartenPath(path);
  if ((req.method === 'GET' || req.method === 'HEAD') &&
      (preview || unknown) && req.headers.accept?.includes('text/html') &&
      !/^\/(api|uploads|assets|src|@vite|@fs|node_modules)\//.test(path)) {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Page not found');
    return;
  }
  next();
};

export const siteDocuments: Plugin = {
  name: 'schoolmart-site-documents',
  configureServer(server) { server.middlewares.use(checkDocument); },
  configurePreviewServer(server) { server.middlewares.use(checkDocument); },
};
