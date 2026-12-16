import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import api from '@/api/client';
import MediaImage from '@/components/ui/media-image';
import RichTextContent, { stripHtml } from '@/components/common/RichTextContent';
import Seo from '@/components/seo/Seo';
import { resolveMediaUrl } from '@/lib/media-url';
import { ArticleDetailSkeleton } from '@/components/ui/page-skeleton';

interface Category { id: number; name: string; slug: string; }
interface Post { title: string; body: string; excerpt: string; imageUrl?: string; category?: Category; blogcategory?: Category; seoTitle?: string; seoDescription?: string; ogImage?: string; noindex?: boolean; }

const BlogPost = () => {
  const { slug } = useParams();
  const [post, setPost] = useState<Post | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!slug) return;
    let mounted = true;
    setLoading(true);
    setError('');
    setPost(null);
    api.get(`/blog/${encodeURIComponent(slug)}`)
      .then(({ data }) => { if (mounted) setPost({ ...data, category: data.category ?? data.blogcategory }); })
      .catch((requestError) => { if (mounted) setError(requestError.response?.status === 404 ? 'Article not found.' : 'Unable to load article. Please try again.'); })
      .finally(() => { if (mounted) setLoading(false); });
    return () => { mounted = false; };
  }, [slug]);

  if (loading) return <ArticleDetailSkeleton />;
  if (error || !post) return <main className="min-h-[60vh] flex flex-col items-center justify-center gap-4 px-4 bg-[#faf8f0]"><p className="text-gray-600">{error || 'Article not found.'}</p><Link to="/blog" className="btn-primary">Back to Blog</Link></main>;

  return (
    <main className="ai-guide-article-page bg-[#faf8f0] py-5 sm:py-8 font-sans">
      <Seo title={post.seoTitle?.trim() || post.title} description={post.seoDescription?.trim() || stripHtml(post.excerpt || '')} image={resolveMediaUrl(post.ogImage?.trim() || post.imageUrl)} path={`/blog/${slug}`} noindex={post.noindex} />
      <article className="mx-auto max-w-4xl px-4 sm:px-6">
        <Link to="/blog" className="mb-4 inline-flex items-center gap-2 text-sm font-semibold text-[#3d718f] hover:text-[#3c2f26]">
          <ArrowLeft size={16} /> Back to Articles
        </Link>
        <div className="overflow-hidden rounded-xl bg-[#fffdf8] shadow-sm border border-[rgba(60,47,38,0.08)]">
          {post.imageUrl && (
            <MediaImage src={post.imageUrl} alt={post.title} className="sm-banner-media object-cover" />
          )}
          <div className="px-5 py-6 sm:px-8 sm:py-8">
            <div className="mb-3 text-[10px] font-bold uppercase tracking-[0.14em] text-[#ed9816]">
              {post.category ? <Link to={`/blog?category=${encodeURIComponent(post.category.slug)}`}>{post.category.name}</Link> : 'General'}
            </div>
            <h1
              style={{ fontFamily: '"Playfair Display", Georgia, serif' }}
              className="mb-4 text-3xl font-medium leading-tight tracking-tight text-[#3c2f26] sm:text-5xl"
            >
              {post.title}
            </h1>
            {post.excerpt && (
              <p className="max-w-2xl border-l-2 border-[#ed9816] pl-4 text-base leading-7 text-[#695e56] sm:text-lg mb-5">
                {post.excerpt}
              </p>
            )}
            <RichTextContent
              content={post.body}
              className="text-[#3c2f26] leading-relaxed text-base"
            />
          </div>
        </div>
        <Link to="/blog" className="mt-8 inline-flex items-center gap-2 text-sm font-bold text-[#3c2f26]">
          Explore more articles <ArrowRight size={15} />
        </Link>
      </article>
    </main>
  );
};

export default BlogPost;
