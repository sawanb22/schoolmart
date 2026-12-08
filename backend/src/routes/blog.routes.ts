import type { Prisma } from '@prisma/client';
import { Router, Request, Response } from 'express';
import prisma from '../lib/prisma';
import { verifyToken, requireAdmin, optionalAuth, AuthRequest } from '../middleware/auth.middleware';
import { uploadImage } from '../middleware/upload.middleware';
import { bumpCmsVersion, resetCmsVersionCache } from '../services/cms-cache';
import { scheduleSitemapSync } from '../services/sitemap.service';

const router = Router();

async function saveBlogChange<T>(write: (tx: Prisma.TransactionClient) => Promise<T>): Promise<T> {
    const result = await prisma.$transaction(async tx => {
        const saved = await write(tx);
        await bumpCmsVersion(tx);
        return saved;
    });
    resetCmsVersionCache();
    scheduleSitemapSync();
    return result;
}

// GET /api/blog/categories
router.get('/categories', async (req: Request, res: Response) => {
    try {
        const categories = await prisma.blogCategory.findMany({
            where: req.query.populated === 'true' ? { blogpost: { some: { published: true } } } : undefined,
            orderBy: { name: 'asc' },
        });
        res.json(categories);
    } catch (err) {
        console.error('Failed to fetch blog categories:', err);
        res.status(500).json({ error: 'An unexpected internal error occurred. Please try again later.' });
    }
});

// POST /api/blog/categories (admin)
router.post('/categories', verifyToken, requireAdmin, async (req: AuthRequest, res: Response) => {
    try {
        const { name } = req.body;
        const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
        const category = await prisma.blogCategory.create({ data: { name, slug } });
        res.status(201).json(category);
    } catch (err) {
        console.error('Failed to create blog category:', err);
        res.status(500).json({ error: 'An unexpected internal error occurred. Please try again later.' });
    }
});

// PUT /api/blog/categories/:id (admin)
router.put('/categories/:id', verifyToken, requireAdmin, async (req: AuthRequest, res: Response) => {
    try {
        const { name } = req.body;
        if (!name || !String(name).trim()) { res.status(400).json({ error: 'Category name is required' }); return; }
        const category = await prisma.blogCategory.update({ where: { id: Number(req.params.id) }, data: { name } });
        res.json(category);
    } catch (err) {
        console.error('Failed to update blog category:', err);
        res.status(500).json({ error: 'An unexpected internal error occurred. Please try again later.' });
    }
});

// DELETE /api/blog/categories/:id (admin)
router.delete('/categories/:id', verifyToken, requireAdmin, async (req: AuthRequest, res: Response) => {
    try {
        await saveBlogChange(tx => tx.blogCategory.delete({ where: { id: Number(req.params.id) } }));
        res.json({ message: 'Category deleted' });
    } catch (err) {
        console.error('Failed to delete blog category:', err);
        res.status(500).json({ error: 'An unexpected internal error occurred. Please try again later.' });
    }
});

// GET /api/blog
router.get('/', optionalAuth, async (req: AuthRequest, res: Response) => {
    try {
        const { page = '1', limit = '10', all, category, q, summary } = req.query;
        const safePage = Math.max(Number.parseInt(String(page), 10) || 1, 1);
        const safeLimit = Math.min(Math.max(Number.parseInt(String(limit), 10) || 10, 1), 100);
        const skip = (safePage - 1) * safeLimit;
        const isAdmin = req.user?.role === 'admin';
        const where: any = (all === 'true' && isAdmin) ? {} : { published: true };

        if (category) {
            where.blogcategory = { slug: String(category) };
        }

        const search = typeof q === 'string' ? q.trim() : '';
        if (search) where.OR = ['title', 'excerpt', 'body'].map(field => ({ [field]: { contains: search, mode: 'insensitive' } }));
        const summaryFields = {
            id: true, title: true, slug: true, excerpt: true, categoryId: true,
            imageUrl: true, publishedAt: true, blogcategory: true,
        } as const;
        const query = { where, skip, take: safeLimit, orderBy: [{ publishedAt: 'desc' as const }, { id: 'desc' as const }] };
        const [posts, total] = await Promise.all([
            summary === 'true'
                ? prisma.blogPost.findMany({ ...query, select: summaryFields })
                : prisma.blogPost.findMany({ ...query, include: { blogcategory: true } }),
            prisma.blogPost.count({ where }),
        ]);
        res.json({ posts, total, page: safePage, limit: safeLimit });
    } catch (err) {
        console.error('Failed to fetch blog posts:', err);
        res.status(500).json({ error: 'An unexpected internal error occurred. Please try again later.' });
    }
});

// GET /api/blog/:slug
router.get('/:slug', optionalAuth, async (req: AuthRequest, res: Response) => {
    try {
        const isAdmin = req.user?.role === 'admin';
        const post = await prisma.blogPost.findFirst({
            where: {
                OR: [{ slug: String(req.params.slug) }, { id: Number(req.params.slug) || 0 }],
                ...(isAdmin ? {} : { published: true }),
            },
            include: { blogcategory: true }
        });
        if (!post) { res.status(404).json({ error: 'Post not found' }); return; }
        res.json(post);
    } catch (err) {
        console.error('Failed to fetch blog post:', err);
        res.status(500).json({ error: 'An unexpected internal error occurred. Please try again later.' });
    }
});

// POST /api/blog (admin)
router.post('/', verifyToken, requireAdmin, uploadImage.single('image'), async (req: AuthRequest, res: Response) => {
    try {
        const { title, excerpt, body, published, categoryId, seoTitle, seoDescription, ogImage, noindex } = req.body;
        if (typeof title !== 'string' || !title.trim() || typeof excerpt !== 'string' || typeof body !== 'string') { res.status(400).json({ error: 'Title, excerpt and body are required' }); return; }
        const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') + '-' + Date.now();
        const imageUrl = req.file ? `/uploads/images/${req.file.filename}` : req.body.imageUrl;
        const isPublished = published === 'true' || published === true;
        const post = await saveBlogChange(tx => tx.blogPost.create({
                data: {
                    title, slug, excerpt, body, imageUrl, seoTitle: seoTitle || null, seoDescription: seoDescription || null, ogImage: ogImage || null, noindex: noindex === true || noindex === 'true',
                    published: isPublished, publishedAt: isPublished ? new Date() : null,
                    authorId: req.user!.id,
                    ...(categoryId && categoryId !== 'null' ? { categoryId: Number(categoryId) } : {})
                },
                include: { blogcategory: true }
            }));
        res.status(201).json(post);
    } catch (err: unknown) {
        console.error('Failed to create blog post:', err);
        res.status(500).json({ error: 'An unexpected internal error occurred. Please try again later.' });
    }
});

// PUT /api/blog/:id (admin)
router.put('/:id', verifyToken, requireAdmin, uploadImage.single('image'), async (req: AuthRequest, res: Response) => {
    try {
        const existing = await prisma.blogPost.findUnique({ where: { id: Number(req.params.id) } });
        if (!existing) { res.status(404).json({ error: 'Post not found' }); return; }
        const { title, excerpt, body, published, imageUrl: bodyImageUrl, categoryId, seoTitle, seoDescription, ogImage, noindex } = req.body;
        const updateData: any = {};
        if (title !== undefined) {
            if (typeof title !== 'string' || !title.trim()) { res.status(400).json({ error: 'Title is required' }); return; }
            updateData.title = title;
        }
        if (excerpt !== undefined) updateData.excerpt = excerpt;
        if (body !== undefined) updateData.body = body;
        if (published !== undefined) {
            updateData.published = published === true || published === 'true';
            if (updateData.published && !existing.publishedAt) updateData.publishedAt = new Date();
        }
        if (req.file) updateData.imageUrl = `/uploads/images/${req.file.filename}`;
        else if (bodyImageUrl !== undefined) updateData.imageUrl = bodyImageUrl || null;
        if (categoryId !== undefined) updateData.categoryId = categoryId && categoryId !== 'null' ? Number(categoryId) : null;
        if (seoTitle !== undefined) updateData.seoTitle = seoTitle || null;
        if (seoDescription !== undefined) updateData.seoDescription = seoDescription || null;
        if (ogImage !== undefined) updateData.ogImage = ogImage || null;
        if (noindex !== undefined) updateData.noindex = noindex === true || noindex === 'true';

        const post = await saveBlogChange(tx => tx.blogPost.update({
                where: { id: Number(req.params.id) },
                data: updateData,
                include: { blogcategory: true }
            }));
        res.json(post);
    } catch (err) {
        console.error('Failed to update blog post:', err);
        res.status(500).json({ error: 'An unexpected internal error occurred. Please try again later.' });
    }
});

// DELETE /api/blog/:id (admin)
router.delete('/:id', verifyToken, requireAdmin, async (_req: AuthRequest, res: Response) => {
    try {
        await saveBlogChange(tx => tx.blogPost.delete({ where: { id: Number(_req.params.id) } }));
        res.json({ message: 'Post deleted' });
    } catch (err) {
        console.error('Failed to delete blog post:', err);
        res.status(500).json({ error: 'An unexpected internal error occurred. Please try again later.' });
    }
});

export default router;
