import fs from 'node:fs/promises';
import type { RequestHandler } from 'express';
import sanitizeHtml from 'sanitize-html';
import prisma from '../lib/prisma';
import { escapeXml } from './sitemap.service';

export function serveBlogArticle(shellPath: string): RequestHandler {
    return async (req, res, next) => {
        try {
            const post = await prisma.blogPost.findFirst({
                where: { slug: String(req.params.slug), published: true },
                select: { title: true, slug: true, excerpt: true, seoTitle: true, seoDescription: true,
                    imageUrl: true, ogImage: true, noindex: true },
            });
            res.setHeader('Cache-Control', 'no-store');
            if (!post) {
                res.status(404).type('html').send('<title>Article not found | SchoolMart</title><h1>Article not found</h1><a href="/blog">Browse articles</a>');
                return;
            }
            const origin = process.env.SITE_URL || 'https://schoolmart.in';
            const canonical = new URL('/blog/' + encodeURIComponent(post.slug), origin).href;
            const title = post.seoTitle?.trim() || post.title;
            const description = post.seoDescription?.trim() || sanitizeHtml(post.excerpt, { allowedTags: [], allowedAttributes: {} });
            const image = post.ogImage || post.imageUrl;
            const formattedTitle = escapeXml(/schoolmart/i.test(title) ? title : title + ' | SchoolMart');
            const head = [
                '<title data-blog-head>' + formattedTitle + '</title>',
                '<meta data-blog-head name="description" content="' + escapeXml(description) + '">',
                '<link data-blog-head rel="canonical" href="' + escapeXml(canonical) + '">',
                '<meta data-blog-head property="og:title" content="' + formattedTitle + '">',
                '<meta data-blog-head property="og:description" content="' + escapeXml(description) + '">',
                '<meta data-blog-head property="og:url" content="' + escapeXml(canonical) + '">',
                '<meta data-blog-head property="og:type" content="article">',
            ];
            if (image) {
                try {
                    const url = new URL(image, origin);
                    if (['http:', 'https:'].includes(url.protocol)) head.push('<meta data-blog-head property="og:image" content="' + escapeXml(url.href) + '">');
                } catch { /* The article can still be served without its optional social image. */ }
            }
            if (post.noindex) head.push('<meta data-blog-head name="robots" content="noindex">');
            const shell = await fs.readFile(shellPath, 'utf8');
            res.type('html').send(shell.replace(/<title>[^<]*<\/title>/i, '')
                .replace(/<meta\s+name="description"[^>]*>/i, '').replace('</head>', () => head.join('\n') + '</head>'));
        } catch (error) { next(error); }
    };
}
