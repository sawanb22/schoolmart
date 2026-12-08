import { describe, expect, it } from 'vitest';
import { getBlogSeoPreview, blogPostFormData } from './blog-editor';

describe('blog editor', () => {
  it('uses article fields when SEO overrides are blank', () => {
    expect(getBlogSeoPreview({ title: 'Learning spaces', excerpt: 'A useful guide', imageUrl: '/cover.jpg', seoTitle: '  ', seoDescription: '', ogImage: '' })).toEqual({ title: 'Learning spaces', description: 'A useful guide', image: '/cover.jpg' });
  });
  it('uses trimmed overrides and sends blank overrides to clear them', () => {
    const post = { title: 'Article', excerpt: 'Summary', seoTitle: ' Search title ', seoDescription: ' Search description ', ogImage: ' /social.jpg ', noindex: true, published: false };
    expect(getBlogSeoPreview(post)).toEqual({ title: 'Search title', description: 'Search description', image: '/social.jpg' });
    const data = blogPostFormData({ ...post, seoTitle: '' });
    expect(data.get('seoTitle')).toBe('');
    expect(data.get('noindex')).toBe('true');
    expect(data.get('published')).toBe('false');
  });
});
