import { useEffect, useMemo, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { usePagination } from '@/hooks/usePagination';
import PaginationControl from '@/components/common/PaginationControl';
import { resolveCtaButtonStyles } from '@/lib/ctaStyles';
import { safeHref } from '@/lib/richtext-normalizer';
import { Link } from 'react-router-dom';
import { ArrowRight, Sparkles, Users, Palette, Music, Microscope, Zap } from 'lucide-react';
import { useHubLegacy } from '@/hooks/useHubLegacy';
import MediaImage from '@/components/ui/media-image';
import { PageCardGridSkeleton } from '@/components/ui/page-skeleton';
import Seo from '@/components/seo/Seo';
import usePageSeo from '@/hooks/usePageSeo';
import {
  ENVIRONMENT_CLOSING,
  NEW_ENVIRONMENTS_DEFAULTS,
  NEW_ENVIRONMENTS_PAGE_SLUG,
  resolveEnvironmentCards,
} from './new-environments.utils';
import './new-environments.css';

gsap.registerPlugin(ScrollTrigger);

const ICONS = [Sparkles, Users, Palette, Music, Microscope, Zap];

const NewEnvironments = () => {
  const heroRef = useRef<HTMLDivElement>(null);
  const cardsRef = useRef<HTMLDivElement>(null);
  const { data, loading } = useHubLegacy(NEW_ENVIRONMENTS_PAGE_SLUG);

  const heroTitle =
    typeof data.heroTitle === 'string' && data.heroTitle.trim()
      ? data.heroTitle.trim()
      : NEW_ENVIRONMENTS_DEFAULTS.heroTitle;
  const heroSubtitle =
    typeof data.heroSubtitle === 'string' && data.heroSubtitle.trim()
      ? data.heroSubtitle.trim()
      : NEW_ENVIRONMENTS_DEFAULTS.heroSubtitle;
  const heroImage =
    typeof data.heroImage === 'string' && data.heroImage.trim()
      ? data.heroImage.trim()
      : NEW_ENVIRONMENTS_DEFAULTS.heroImage;
  const section1Title =
    typeof data.section1Title === 'string' && data.section1Title.trim()
      ? data.section1Title.trim()
      : NEW_ENVIRONMENTS_DEFAULTS.section1Title;

  const closing = { ...ENVIRONMENT_CLOSING, ...data };
  const ctaHref = safeHref(closing.ctaHref) || ENVIRONMENT_CLOSING.ctaHref;
  const showQuote = !data.hideQuote && Boolean(closing.quoteText);
  const showCta = !data.hideCta && Boolean(closing.ctaButtonLabel || data.ctaTitle || data.ctaSubtitle);
  const seoProps = usePageSeo(data, heroTitle, heroSubtitle, `/${NEW_ENVIRONMENTS_PAGE_SLUG}`);
  const cards = useMemo(() => resolveEnvironmentCards(data.cards), [data.cards]);

  const { page, totalPages, paginatedItems, setPage } = usePagination(cards, 12);

  useEffect(() => {
    if (loading) return;
    if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      return;
    }

    const ctx = gsap.context(() => {
      if (heroRef.current) {
        gsap.fromTo(
          heroRef.current,
          { opacity: 0.92, y: 16 },
          { opacity: 1, y: 0, duration: 0.55, ease: 'power3.out', clearProps: 'transform,opacity' }
        );
      }

      const cardNodes = cardsRef.current?.children;
      if (cardNodes && cardNodes.length > 0) {
        gsap.fromTo(
          cardNodes,
          { y: 16 },
          {
            y: 0,
            duration: 0.45,
            stagger: 0.06,
            ease: 'power2.out',
            clearProps: 'transform',
            scrollTrigger: {
              trigger: cardsRef.current,
              start: 'top 90%',
              once: true,
            },
          }
        );
      }
    });

    return () => ctx.revert();
  }, [loading, cards.length, page]);

  if (loading && !data.cards) {
    return (
      <>
        <Seo {...seoProps} />
        <PageCardGridSkeleton cardCount={6} />
      </>
    );
  }

  return (
    <main className="min-h-screen bg-white">
      <Seo {...seoProps} />

      {/* Standard Corporate Hero - Side by Side */}
      {!data.hideHero && <section
        ref={heroRef}
        className="relative mx-3 mt-4 overflow-hidden rounded-[2rem] bg-cm-blue py-6 shadow-inner sm:mx-6 md:py-8 lg:mx-8"
      >
        <div className="relative z-10 mx-auto flex max-w-6xl flex-col items-center gap-8 px-4 lg:flex-row">
          <div className="text-left text-white lg:w-1/2">
            <h1 className="mb-3 text-2xl font-bold tracking-tight md:text-3xl">{heroTitle}</h1>
            <p className="max-w-xl text-sm leading-snug text-white/85 md:text-base">{heroSubtitle}</p>
          </div>
          <div className="w-full lg:w-1/2">
            <MediaImage
              src={heroImage}
              alt={heroTitle}
              priority
              className="h-[240px] w-full rounded-2xl border-2 border-cm-blue-dark object-cover shadow-xl sm:h-[260px]"
            />
          </div>
        </div>
      </section>}

      {/* Learning Environments Grid Layout */}
      {!data.hideCards && <section className="py-8 md:py-10" aria-labelledby="environments-section-heading">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-4">
          <div className="mb-8 flex items-center justify-between gap-4 border-b border-slate-100 pb-4">
            <h2
              id="environments-section-heading"
              className="text-2xl font-bold tracking-tight text-cm-blue-dark md:text-3xl"
            >
              {section1Title}
            </h2>
            <div className="hidden h-1 w-24 shrink-0 rounded-full bg-cm-yellow md:block" aria-hidden="true" />
          </div>

          {cards.length === 0 ? (
            <div
              role="status"
              className="rounded-2xl border border-slate-200 bg-slate-50 px-6 py-12 text-center"
            >
              <p className="text-base font-semibold text-slate-800">
                Learning environment details are currently being updated.
              </p>
              <p className="mt-2 text-sm text-slate-600">
                Reach out to our campus planning team for customized space recommendations.
              </p>
              <Link
                to="/contact-us"
                className="mt-5 inline-flex items-center gap-2 rounded-full bg-cm-blue px-5 py-2.5 text-xs font-bold text-white transition-colors hover:bg-cm-blue-dark"
              >
                <span>Talk to our team</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          ) : (
            <div ref={cardsRef} className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {paginatedItems.map((space, i) => {
                const Icon = ICONS[i % ICONS.length];
                const fallbackVisual = (
                  <div
                    role="img"
                    aria-label={space.title}
                    className="flex h-full w-full items-center justify-center bg-gradient-to-br from-blue-50 via-slate-50 to-amber-50/70 text-cm-blue/70"
                  >
                    <Icon className="h-10 w-10" aria-hidden="true" />
                  </div>
                );

                return (
                  <article
                    key={space.key}
                    className="env-card group flex h-full flex-col overflow-hidden rounded-[1.5rem] border border-slate-200/80 bg-white shadow-[0_16px_40px_-28px_rgba(15,23,42,0.35)] transition duration-300"
                  >
                    <div className="relative aspect-[4/3] w-full shrink-0 overflow-hidden bg-slate-100">
                      {space.image ? (
                        <MediaImage
                          src={space.image}
                          alt={space.title}
                          widths={[480, 960]}
                          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                          fallbackNode={fallbackVisual}
                        />
                      ) : (
                        fallbackVisual
                      )}
                      <div
                        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950/35 via-transparent to-transparent"
                        aria-hidden="true"
                      />
                      {space.badge && (
                        <span className="absolute left-3.5 top-3.5 rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-slate-800 shadow-sm">
                          {space.badge}
                        </span>
                      )}
                      <div
                        className="absolute right-3.5 top-3.5 flex h-9 w-9 items-center justify-center rounded-xl border border-white/25 bg-cm-blue-dark/80 text-white backdrop-blur-sm transition-colors duration-300 group-hover:bg-cm-blue"
                        aria-hidden="true"
                      >
                        <Icon className="h-4 w-4" />
                      </div>
                    </div>

                    <div className="flex flex-1 flex-col p-5 sm:p-6">
                      <span className="mb-1.5 text-xs font-bold uppercase tracking-[0.14em] text-cm-blue">
                        {space.category}
                      </span>

                      <h3 className={`line-clamp-2 text-lg font-bold leading-snug tracking-tight text-slate-900 transition-colors group-hover:text-cm-blue sm:text-xl ${space.summary ? '' : 'mb-5'}`}>
                        {space.isExternal ? (
                          <a
                            href={space.href}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="env-card-link"
                          >
                            {space.title}
                          </a>
                        ) : (
                          <Link to={space.href} className="env-card-link">
                            {space.title}
                          </Link>
                        )}
                      </h3>

                      {space.summary && (
                        <p className="env-card-summary mb-5 mt-2.5 break-words text-sm leading-relaxed text-slate-600">
                          {space.summary}
                        </p>
                      )}

                      <div className="mt-auto flex items-center justify-between border-t border-slate-100 pt-3.5 text-xs font-bold text-cm-blue">
                        <span>{space.ctaLabel}</span>
                        <ArrowRight
                          className="h-4 w-4 shrink-0 transition-transform duration-300 group-hover:translate-x-1"
                          aria-hidden="true"
                        />
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
          <PaginationControl page={page} totalPages={totalPages} scrollToTop={false}
            onPageChange={next => {
              setPage(next);
              document.getElementById('environments-section-heading')?.scrollIntoView({ block: 'center' });
            }} />
        </div>
      </section>}

      {(showQuote || showCta) && (
        <section className="mx-3 mb-8 rounded-3xl border border-slate-200 bg-slate-50 px-6 py-8 text-center text-slate-800 sm:mx-6 lg:mx-8">
          {showQuote && (
            <figure className="mx-auto max-w-2xl">
              <blockquote className="text-xl font-bold leading-relaxed md:text-2xl">“{closing.quoteText}”</blockquote>
              {closing.quoteLabel && <figcaption className="mt-3 text-xs font-bold uppercase tracking-widest text-cm-blue">{closing.quoteLabel}</figcaption>}
            </figure>
          )}
          {showCta && (
            <div className={showQuote ? 'mt-5' : ''}>
              {data.ctaTitle && <h2 className="mb-2 text-2xl font-bold">{data.ctaTitle}</h2>}
              {data.ctaSubtitle && <p className="mx-auto mb-4 max-w-xl">{data.ctaSubtitle}</p>}
              {closing.ctaButtonLabel && (
                <Link to={ctaHref} style={resolveCtaButtonStyles({
                  ctaBg: '#f8fafc', ctaBtnBg: data.ctaBtnBg || data.styles?.ctaBtnBg || '#004b9e',
                  ctaBtnText: data.ctaBtnText || data.styles?.ctaBtnText,
                })} className="inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-bold shadow-sm transition-shadow hover:shadow-md">
                  {closing.ctaButtonLabel} <ArrowRight className="size-4" aria-hidden="true" />
                </Link>
              )}
            </div>
          )}
        </section>
      )}
    </main>
  );
};

export default NewEnvironments;
