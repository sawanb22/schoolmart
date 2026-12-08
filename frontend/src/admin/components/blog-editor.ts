import { stripHtml } from '@/components/common/RichTextContent';

interface ArticleFields {
    title?: string;
    excerpt?: string;
    body?: string;
    imageUrl?: string;
    categoryId?: number;
    seoTitle?: string;
    seoDescription?: string;
    ogImage?: string;
    noindex?: boolean;
    published?: boolean;
}

export function getBlogSeoPreview(post: ArticleFields) {
    return {
        title: post.seoTitle?.trim() || post.title || '',
        description: post.seoDescription?.trim() || stripHtml(post.excerpt || post.body || ''),
        image: post.ogImage?.trim() || post.imageUrl || '',
    };
}

export function blogPostFormData(post: ArticleFields) {
    const data = new FormData();
    for (const field of ['title', 'excerpt', 'body', 'imageUrl', 'seoTitle', 'seoDescription', 'ogImage'] as const) {
        data.set(field, post[field]?.trim() || '');
    }
    data.set('categoryId', String(post.categoryId || ''));
    data.set('published', String(Boolean(post.published)));
    data.set('noindex', String(Boolean(post.noindex)));
    return data;
}
