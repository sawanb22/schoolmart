import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowRight, Search } from 'lucide-react';
import api from '@/api/client';
import Seo from '@/components/seo/Seo';
import { resolveMediaUrl } from '@/lib/media-url';
import MediaImage from '@/components/ui/media-image';
import { usePageData } from '@/hooks/usePageData';
import { BlogGridSkeleton } from '@/components/ui/page-skeleton';
import { SafeRichText, stripHtml } from '@/components/common/RichTextContent';

interface Category {
  id: number;
  name: string;
  slug: string;
}

interface Post {
  id: number;
  title: string;
  excerpt: string;
  body?: string;
  publishedAt?: string;
  imageUrl?: string;
  slug: string;
  category?: Category;
  blogcategory?: Category;
}

const formatDate = (value?: string) => {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString('en-IN', { month: 'short', day: '2-digit', year: 'numeric' });
};

const estimateReadTime = (content?: string) => {
  if (!content) return '4 min read';
  const words = stripHtml(content).trim().split(/\s+/).filter(Boolean).length;
  const minutes = Math.max(1, Math.ceil(words / 150));
  return `${minutes} min read`;
};

const PAGE_SIZE = 9;

const Blog = () => {
  const { data } = usePageData<any>('blog');
  const [searchParams, setSearchParams] = useSearchParams();
  const [posts, setPosts] = useState<Post[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loadingPosts, setLoadingPosts] = useState(true);
  const [error, setError] = useState('');
  const [categoryError, setCategoryError] = useState(false);
  const [total, setTotal] = useState(0);
  const [subscribed, setSubscribed] = useState(false);
  const activeCategory = searchParams.get('category') || 'all';
  const query = searchParams.get('q') || '';
  const rawPage = Number(searchParams.get('page'));
  const page = Number.isSafeInteger(rawPage) && rawPage > 0 ? rawPage : 1;
  const [searchQuery, setSearchQuery] = useState(query);

  useEffect(() => { setSearchQuery(query); }, [query]);

  useEffect(() => {
    let mounted = true;
    api.get('/blog/categories?populated=true')
      .then(({ data: result }) => { if (mounted) setCategories(Array.isArray(result) ? result : []); })
      .catch(() => { if (mounted) setCategoryError(true); });
    return () => { mounted = false; };
  }, []);

  useEffect(() => {
    let mounted = true;
    setLoadingPosts(true);
    setError('');
    const params = new URLSearchParams({ page: String(page), limit: String(PAGE_SIZE), summary: 'true' });
    if (activeCategory !== 'all') params.set('category', activeCategory);
    if (query) params.set('q', query);
    api.get('/blog?' + params.toString())
      .then(({ data: result }) => {
        if (!mounted) return;
        setPosts((result?.posts || []).map((post: Post) => ({ ...post, category: post.category ?? post.blogcategory })));
        setTotal(result?.total || 0);
      })
      .catch(() => { if (mounted) { setPosts([]); setError('Unable to load articles. Please try again.'); } })
      .finally(() => { if (mounted) setLoadingPosts(false); });
    return () => { mounted = false; };
  }, [activeCategory, query, page]);

  const archiveUrl = (changes: Record<string, string | null>) => {
    const params = new URLSearchParams(searchParams);
    Object.entries(changes).forEach(([key, value]) => value ? params.set(key, value) : params.delete(key));
    const suffix = params.toString();
    return `/blog${suffix ? `?${suffix}` : ''}`;
  };

  const handleSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const next = new URLSearchParams(searchParams);
    const value = searchQuery.trim();
    if (value) next.set('q', value); else next.delete('q');
    next.delete('page');
    setSearchParams(next);
  };

  const handleSubscribe = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubscribed(true);
    event.currentTarget.reset();
  };

  const featuredPost = data.hideFeatured !== true ? posts[0] : null;
  const gridPosts = featuredPost ? posts.slice(1) : posts;
  const totalPages = Math.ceil(total / PAGE_SIZE);

  return (
    <main className="ai-guide-page">
      <Seo title={[categories.find(cat => cat.slug === activeCategory)?.name, data.heroTitle || 'Knowledge Centre', page > 1 ? 'Page ' + page : ''].filter(Boolean).join(' | ')}
        description={data.heroSubtitle || data.sectionDescription} path={archiveUrl({ q: null, page: page === 1 ? null : String(page) })} noindex={Boolean(query)} />
      <style>{`
        .ai-guide-page {
          --ai-cream: #f1e5c4;
          --ai-orange: #ed9816;
          --ai-brown: #89614d;
          --ai-dark: #3c2f26;
          --ai-teal: #54a4a0;
          --ai-blue: #3d718f;
          --ai-white: #fffdf8;
          background: #faf8f0;
          color: var(--ai-dark);
          font-family: "DM Sans", "Open Sans", sans-serif;
          min-height: 100vh;
        }
        .ai-guide-page *, .ai-guide-page *::before, .ai-guide-page *::after {
          box-sizing: border-box;
        }
        .ai-guide-page img {
          width: 100%;
          display: block;
        }
        .ai-guide-page button, .ai-guide-page input {
          font: inherit;
        }
        .ai-guide-content {
          max-width: 1240px;
          margin: auto;
          padding: 36px 48px 50px;
          background: var(--ai-white);
        }
        .ai-guide-label {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          margin-bottom: 12px;
          font-size: 11px;
          font-weight: 700;
          letter-spacing: .12em;
          text-transform: uppercase;
          color: var(--ai-brown);
        }
        .ai-guide-label::before {
          content: "";
          width: 20px;
          height: 2px;
          background: var(--ai-orange);
        }
        .ai-guide-section-heading {
          display: flex;
          align-items: flex-end;
          justify-content: space-between;
          gap: 24px;
          margin-bottom: 20px;
        }
        .ai-guide-section-heading h1 {
          margin: 0;
          font-family: "Playfair Display", Georgia, serif;
          font-size: clamp(30px, 3.5vw, 40px);
          font-weight: 500;
          letter-spacing: -.04em;
        }
        .ai-guide-section-heading p {
          max-width: 520px;
          margin: 0;
          color: #594d45;
          font-size: 15px;
          line-height: 1.6;
          text-align: right;
        }
        .ai-guide-toolbar {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          justify-content: space-between;
          gap: 16px;
          margin-bottom: 28px;
          padding-bottom: 16px;
          border-bottom: 1px solid rgba(60, 47, 38, .1);
        }
        .ai-guide-filters {
          display: flex;
          flex-wrap: wrap;
          gap: 8px;
        }
        .ai-guide-filter {
          border: 1px solid rgba(60, 47, 38, .18);
          border-radius: 30px;
          padding: 6px 15px;
          color: var(--ai-dark);
          background: transparent;
          cursor: pointer;
          font-size: 12px;
          font-weight: 600;
          transition: all .2s ease;
          text-decoration: none;
        }
        .ai-guide-filter.active, .ai-guide-filter:hover {
          border-color: var(--ai-dark);
          background: var(--ai-dark);
          color: #fff;
        }
        .ai-guide-search {
          display: flex;
          align-items: center;
          gap: 8px;
          border: 1px solid rgba(60, 47, 38, .2);
          border-radius: 30px;
          padding: 6px 16px;
          background: #fff;
          width: 260px;
        }
        .ai-guide-search input {
          border: 0;
          outline: 0;
          background: transparent;
          font-size: 13px;
          width: 100%;
          color: var(--ai-dark);
        }
        .ai-guide-featured, .ai-guide-card {
          color: inherit;
          text-decoration: none;
        }
        .ai-guide-featured {
          display: grid;
          grid-template-columns: 1.22fr .78fr;
          min-height: 300px;
          margin-bottom: 28px;
          overflow: hidden;
          border-radius: 10px;
          background: #dce9e5;
          transition: transform .2s ease, box-shadow .2s ease;
        }
        .ai-guide-featured:hover {
          transform: translateY(-2px);
          box-shadow: 0 12px 28px rgba(60, 47, 38, .1);
        }
        .ai-guide-featured-image {
          min-height: 300px;
          overflow: hidden;
          background: var(--ai-teal);
        }
        .ai-guide-featured-image img {
          height: 100%;
          object-fit: cover;
          transition: transform .6s ease;
        }
        .ai-guide-featured:hover img {
          transform: scale(1.03);
        }
        .ai-guide-featured-copy {
          display: flex;
          flex-direction: column;
          justify-content: center;
          padding: 32px 34px;
        }
        .ai-guide-category {
          margin-bottom: 10px;
          color: var(--ai-orange);
          font-size: 11px;
          font-weight: 700;
          letter-spacing: .12em;
          text-transform: uppercase;
        }
        .ai-guide-featured-copy h3 {
          margin: 0 0 12px;
          font-family: "Playfair Display", Georgia, serif;
          font-size: clamp(22px, 2.5vw, 30px);
          font-weight: 500;
          line-height: 1.15;
          letter-spacing: -.03em;
        }
        .ai-guide-featured-copy p {
          margin: 0 0 18px;
          color: #594d45;
          font-size: 15px;
          line-height: 1.6;
        }
        .ai-guide-read-more {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          width: max-content;
          border-bottom: 1px solid var(--ai-dark);
          padding-bottom: 3px;
          font-size: 13px;
          font-weight: 700;
        }
        .ai-guide-read-more svg {
          transition: transform .2s ease;
        }
        .ai-guide-read-more:hover svg {
          transform: translateX(4px);
        }
        .ai-guide-articles-heading {
          display: flex;
          align-items: center;
          justify-content: space-between;
          margin-bottom: 18px;
        }
        .ai-guide-articles-heading h3 {
          margin: 0;
          font-family: "Playfair Display", Georgia, serif;
          font-size: 24px;
          font-weight: 500;
        }
        .ai-guide-view-all {
          font-size: 12px;
          font-weight: 700;
          color: var(--ai-dark);
        }
        .ai-guide-articles {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 20px;
        }
        .ai-guide-card {
          overflow: hidden;
          border-radius: 8px;
          background: #f7f2e7;
          transition: transform .25s ease, box-shadow .25s ease;
          display: flex;
          flex-direction: column;
        }
        .ai-guide-card:hover {
          transform: translateY(-4px);
          box-shadow: 0 12px 25px rgba(60, 47, 38, .1);
        }
        .ai-guide-card-image {
          height: 180px;
          overflow: hidden;
        }
        .ai-guide-card-image img {
          height: 100%;
          object-fit: cover;
          transition: transform .5s ease;
        }
        .ai-guide-card:hover img {
          transform: scale(1.04);
        }
        .ai-guide-card-body {
          padding: 16px 18px 18px;
          flex: 1;
          display: flex;
          flex-direction: column;
        }
        .ai-guide-card-body h4 {
          margin: 0 0 8px;
          font-family: "Playfair Display", Georgia, serif;
          font-size: 18px;
          font-weight: 500;
          line-height: 1.25;
          letter-spacing: -.02em;
        }
        .ai-guide-card-body p {
          margin: 0 0 14px;
          color: #594d45;
          font-size: 13px;
          line-height: 1.55;
          flex: 1;
        }
        .ai-guide-card-meta {
          display: flex;
          align-items: center;
          justify-content: space-between;
          color: #786c62;
          font-size: 11px;
          margin-top: auto;
          padding-top: 10px;
          border-top: 1px solid rgba(60, 47, 38, .1);
        }
        .ai-guide-card-meta strong {
          color: var(--ai-brown);
          font-weight: 700;
          letter-spacing: .06em;
          text-transform: uppercase;
          font-size: 11px;
        }
        .ai-guide-newsletter {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 36px;
          margin-top: 48px;
          overflow: hidden;
          position: relative;
          border-radius: 12px;
          padding: 32px 40px;
          background: var(--ai-dark);
          color: #fff;
        }
        .ai-guide-newsletter-copy {
          position: relative;
          z-index: 1;
        }
        .ai-guide-newsletter .ai-guide-category {
          color: var(--ai-cream);
        }
        .ai-guide-newsletter h3 {
          margin: 0 0 8px;
          font-family: "Playfair Display", Georgia, serif;
          font-size: 28px;
          font-weight: 500;
          line-height: 1.15;
        }
        .ai-guide-newsletter p {
          max-width: 440px;
          margin: 0;
          color: rgba(255, 255, 255, .82);
          font-size: 13px;
          line-height: 1.6;
        }
        .ai-guide-newsletter-form {
          display: flex;
          width: 360px;
          position: relative;
          z-index: 1;
        }
        .ai-guide-newsletter-form input {
          flex: 1;
          height: 42px;
          border: 0;
          border-radius: 4px 0 0 4px;
          padding: 0 14px;
          outline: 0;
          font-size: 13px;
        }
        .ai-guide-newsletter-form button {
          width: 95px;
          border: 0;
          border-radius: 0 4px 4px 0;
          background: var(--ai-orange);
          color: #fff;
          cursor: pointer;
          font-size: 13px;
          font-weight: 700;
        }
        @media (max-width: 760px) {
          .ai-guide-content {
            padding: 24px 16px 36px;
          }
          .ai-guide-section-heading {
            display: block;
          }
          .ai-guide-section-heading h1 {
            margin-bottom: 8px;
            font-size: 30px;
          }
          .ai-guide-section-heading p {
            text-align: left;
            font-size: 14px;
          }
          .ai-guide-toolbar {
            flex-direction: column;
            align-items: stretch;
          }
          .ai-guide-search {
            width: 100%;
          }
          .ai-guide-featured {
            grid-template-columns: 1fr;
          }
          .ai-guide-featured-image {
            min-height: 220px;
          }
          .ai-guide-featured-copy {
            padding: 24px 20px;
          }
          .ai-guide-articles {
            grid-template-columns: 1fr;
            gap: 16px;
          }
          .ai-guide-card-image {
            height: 200px;
          }
          .ai-guide-newsletter {
            display: block;
            padding: 26px 20px;
          }
          .ai-guide-newsletter-form {
            width: 100%;
            margin-top: 20px;
          }
        }
      `}</style>

      <section className="ai-guide-content">
        {data.hideHero !== true && (
          <div className="ai-guide-section-heading">
            <div>
              {(data.heroEyebrow || data.sectionLabel) && (
                <div className="ai-guide-label">{data.heroEyebrow || data.sectionLabel}</div>
              )}
              <h1>{data.heroTitle || data.sectionTitle || 'Knowledge Centre'}</h1>
            </div>
            {(data.heroSubtitle || data.sectionDescription) && (
              <p>
                {data.heroSubtitle || data.sectionDescription}
              </p>
            )}
          </div>
        )}

        <h2 className="mb-2 text-sm font-semibold">Browse by topic</h2>
        <div className="ai-guide-toolbar">
          <nav className="ai-guide-filters" aria-label="Filter blog categories">
            <Link to={archiveUrl({ category: null, page: null })} className={`ai-guide-filter ${activeCategory === 'all' ? 'active' : ''}`} aria-current={activeCategory === 'all' ? 'page' : undefined}>All</Link>
            {categories.map((cat) => (
              <Link key={cat.id} to={archiveUrl({ category: cat.slug, page: null })} className={`ai-guide-filter ${activeCategory === cat.slug ? 'active' : ''}`} aria-current={activeCategory === cat.slug ? 'page' : undefined}>{cat.name}</Link>
            ))}
            {categoryError && <span role="status">Categories could not be loaded.</span>}
          </nav>

          <form className="ai-guide-search" onSubmit={handleSearch}>
            <Search size={14} className="text-gray-400 shrink-0" />
            <input type="search" aria-label="Search articles" placeholder={data.searchPlaceholder || 'Search articles...'} value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} />
            <button type="submit" aria-label="Submit search">Search</button>
          </form>
        </div>

        {loadingPosts ? (
          <BlogGridSkeleton count={6} />
        ) : error ? (
          <div role="alert" className="py-12 text-center">{error} <button type="button" onClick={() => window.location.reload()} className="underline">Retry</button></div>
        ) : posts.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#89614d]/30 bg-[#faf8f0] py-20 text-center text-[#594d45]">
            No articles found matching your criteria.
          </div>
        ) : (
          <>
            {/* Featured Post Hero */}
            {data.hideFeatured !== true && featuredPost && (
              <Link to={`/blog/${featuredPost.slug}`} className="ai-guide-featured">
                <div className="ai-guide-featured-image">
                  <MediaImage
                    src={featuredPost.imageUrl ? resolveMediaUrl(featuredPost.imageUrl) : ''}
                    alt={featuredPost.title}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="ai-guide-featured-copy">
                  <div className="ai-guide-category">
                    {featuredPost.category?.name || ''}
                  </div>
                  <h3>{featuredPost.title}</h3>
                  <SafeRichText content={featuredPost.excerpt} context="card" className="block" />
                  <span className="ai-guide-read-more">
                    {data.featuredReadMoreLabel || 'Read article'} <ArrowRight size={13} />
                  </span>
                </div>
              </Link>
            )}

            {/* Articles Grid */}
            {data.hideArticles !== true && (
              <>
                {gridPosts.length > 0 && (
                  <div className="ai-guide-articles-heading">
                    <h3>{data.latestArticlesHeading || 'Latest Articles'}</h3>
                  </div>
                )}

                {gridPosts.length > 0 && (
                  <div className="ai-guide-articles">
                    {gridPosts.map((post) => {
                      const imgSrc = post.imageUrl ? resolveMediaUrl(post.imageUrl) : '';
                      const postCategoryName = post.category?.name || '';

                      return (
                        <Link to={`/blog/${post.slug}`} className="ai-guide-card" key={post.id}>
                          <div className="ai-guide-card-image">
                            <MediaImage
                              src={imgSrc}
                              alt={post.title}
                              className="w-full h-full object-cover"
                            />
                          </div>
                          <div className="ai-guide-card-body">
                            {postCategoryName && <div className="ai-guide-category">{postCategoryName}</div>}
                            <h4>{post.title}</h4>
                            <SafeRichText content={post.excerpt} context="card" className="block" />
                            <div className="ai-guide-card-meta">
                              <strong>{postCategoryName}</strong>
                              <span>{post.publishedAt ? formatDate(post.publishedAt) : estimateReadTime(post.excerpt)}</span>
                            </div>
                          </div>
                        </Link>
                      );
                    })}
                  </div>
                )}

                {totalPages > 1 && (
                  <nav aria-label="Article pages" className="mt-10 flex flex-wrap items-center justify-center gap-4">
                    {page > 1 && <Link className="ai-guide-filter" to={archiveUrl({ page: page === 2 ? null : String(page - 1) })}>Previous</Link>}
                    <span>Page {page} of {totalPages}</span>
                    {page < totalPages && <Link className="ai-guide-filter" to={archiveUrl({ page: String(page + 1) })}>Next</Link>}
                  </nav>
                )}
              </>
            )}
          </>
        )}

        {/* Newsletter Section */}
        {data.hideNewsletter !== true && (data.newsletterTitle || data.newsletterDescription) && (
          <section className="ai-guide-newsletter">
            <div className="ai-guide-newsletter-copy">
              {data.newsletterLabel && <div className="ai-guide-category">{data.newsletterLabel}</div>}
              <h3>{data.newsletterTitle}</h3>
              <p>
                {data.newsletterDescription}
              </p>
            </div>
            <form className="ai-guide-newsletter-form" onSubmit={handleSubscribe}>
              <input
                type="email"
                placeholder={data.newsletterPlaceholder || 'Your email address'}
                aria-label={data.newsletterPlaceholder || 'Your email address'}
                required
              />
              <button type="submit">
                {subscribed ? 'Subscribed' : (data.newsletterButtonLabel || 'Subscribe')}
              </button>
            </form>
          </section>
        )}
      </section>
    </main>
  );
};

export default Blog;

