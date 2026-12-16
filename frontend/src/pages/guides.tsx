import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowRight, BookOpen, ShieldCheck } from 'lucide-react';
import { useRequireLogin } from '@/components/common/LoginGate';
import { useHubLegacy } from '@/hooks/useHubLegacy';
import { MediaImage } from '@/components/ui/media-image';
import { getCardCover } from '@/lib/card-covers';
import { CataloguesGridSkeleton } from '@/components/ui/page-skeleton';
import { validBrochureSlug } from '@/lib/brochure-handoff';
import { withRedirect } from '@/lib/safe-redirect';
import ProtectedDocumentActions from '@/components/documents/ProtectedDocumentActions';
import DocumentAccessNotice from '@/components/documents/DocumentAccessNotice';
import DocumentRequestModal, { type DocumentRequestTarget } from '@/components/documents/DocumentRequestModal';
import Seo from '@/components/seo/Seo';
import usePageSeo from '@/hooks/usePageSeo';

const PAGE_SIZE = 6;
const DEFAULT_TITLE = 'Institutional Knowledge & Architectural Guides Hub';
const DEFAULT_SUBTITLE =
  'Practical planning guides for school leaders, architects and facility teams. Browse every description freely, then sign in to download sample PDFs.';

interface GuideCard {
  id?: number | string;
  slug: string;
  title: string;
  description: string;
  image: string;
  badge: string;
  category: string;
  downloadLink: string;
}

type CardRecord = Record<string, unknown>;

const asText = (value: unknown, fallback = ''): string =>
  typeof value === 'string' ? value : fallback;

const Guides = () => {
  const { data, loading } = useHubLegacy('guides');
  const { loggedIn, loginHref, registerHref } = useRequireLogin();
  const [searchParams] = useSearchParams();
  const selectedId = validBrochureSlug(searchParams.get('guide'));
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [requestTarget, setRequestTarget] = useState<DocumentRequestTarget | null>(null);

  const rawSubtitle = data.heroSubtitle || '';
  const heroSubtitle = (rawSubtitle || DEFAULT_SUBTITLE).replace(/CampusMart/g, 'SchoolMart');
  const heroEyebrow = data.heroEyebrow || 'Knowledge Repository';
  const heroTitle = data.heroTitle || DEFAULT_TITLE;
  const heroImage = data.heroImage?.trim() || '/images/hero_architecture.webp';
  const heroButtonLabel = data.heroButtonLabel || '';
  const heroButtonHref = data.heroButtonHref || '/contact-us';
  const section1Title = data.section1Title || 'Downloadable Planning Guides';
  const section1Description =
    data.section1Description ||
    'Each guide is a PDF download. Descriptions are open to everyone; files require a free SchoolMart account.';
  const ctaTitle = data.ctaTitle || 'Need a tailored planning pack for your campus?';
  const ctaSubtitle =
    data.ctaSubtitle ||
    'Talk to our advisory team for feasibility studies, room-by-room planning briefs and implementation support.';
  const ctaButtonLabel = data.ctaButtonLabel || 'Request an Advisory Session';
  const ctaHref = data.ctaHref || '/contact-us';

  const seoProps = usePageSeo(
    data,
    DEFAULT_TITLE,
    heroSubtitle || DEFAULT_SUBTITLE,
    '/guides'
  );

  const rawCards: CardRecord[] = Array.isArray(data.cards) ? data.cards as CardRecord[] : [];
  const guides: GuideCard[] = loading
    ? []
    : rawCards.map((guide, index) => ({
        id: typeof guide.id === 'number' || typeof guide.id === 'string' ? guide.id : `guide-${index + 1}`,
        slug: asText(guide.slug),
        title: asText(guide.title)
          .replace(/CAMPUSMART/g, 'SCHOOLMART')
          .replace(/CampusMart/g, 'SchoolMart'),
        description: asText(guide.description).replace(/CampusMart/g, 'SchoolMart'),
        image: asText(guide.image),
        badge: asText(guide.badge),
        category: asText(guide.category),
        downloadLink: asText(guide.downloadLink ?? guide.fileUrl),
      }));

  const selectedIndex = selectedId
    ? guides.findIndex((guide) => validBrochureSlug(guide.slug) === selectedId)
    : -1;
  const visibleGuides = guides.slice(0, Math.max(visibleCount, selectedIndex + 1));
  const hasMore = visibleGuides.length < guides.length;
  const selectedReturnPath = selectedId ? `/guides?guide=${encodeURIComponent(selectedId)}` : null;

  return (
    <main className="min-h-screen bg-white">
      <Seo {...seoProps} />

      {!data.hideHero && (
        <section className="bg-cm-blue mx-3 mt-4 mb-2 overflow-hidden rounded-[2rem] py-6 shadow-inner relative sm:mx-6 md:py-8 lg:mx-8">
          <div className="relative z-10 mx-auto flex max-w-6xl flex-col items-center gap-8 px-4 lg:flex-row">
            <div className="text-left text-white lg:w-1/2">
              <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-white/90 backdrop-blur-sm">
                <BookOpen className="h-3.5 w-3.5 text-cm-yellow" aria-hidden="true" />
                <span>{heroEyebrow}</span>
              </div>
              <h1 className="mb-3 text-2xl font-black leading-tight tracking-tight text-white sm:text-3xl lg:text-4xl">
                {heroTitle}
              </h1>
              <p className="max-w-xl text-sm leading-relaxed text-white/85 md:text-base">
                {heroSubtitle}
              </p>
              {heroButtonLabel && (
                <div className="mt-5 flex flex-wrap gap-4">
                  <Link to={heroButtonHref} className="btn-secondary px-6 py-2.5 text-sm font-bold shadow-md">
                    {heroButtonLabel}
                  </Link>
                </div>
              )}
            </div>
            {heroImage && (
              <div className="relative w-full lg:w-1/2">
                <MediaImage
                  src={heroImage}
                  alt={heroTitle}
                  priority
                  loading="eager"
                  className="relative z-10 h-[240px] w-full rounded-2xl border-2 border-cm-blue-dark object-cover shadow-xl sm:h-[260px]"
                />
              </div>
            )}
          </div>
        </section>
      )}

      {!loading && !loggedIn && (
        <section className="px-4 pt-6 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-6xl">
            <DocumentAccessNotice
              loginHref={loginHref}
              registerHref={registerHref}
              title="Unlock every planning guide"
              message="Review the full guide descriptions for free. Create a SchoolMart account to download the PDFs, and your selected guide will be waiting when you return."
            />
          </div>
        </section>
      )}

      {!loading && selectedId && (selectedIndex < 0 || data.hideCards) && (
        <p role="status" className="mx-auto max-w-6xl p-4 text-sm">
          The selected guide is currently unavailable.
        </p>
      )}

      {!data.hideCards && (
        <section className="px-4 py-8 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-6xl">
            {!loading && (section1Title || section1Description) && (
              <div className="mb-8 max-w-2xl">
                <div className="mb-2 inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-cm-blue">
                  <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                  <span>Account-protected PDF library</span>
                </div>
                {section1Title && (
                  <h2 className="text-2xl font-bold tracking-tight text-cm-blue-dark sm:text-3xl">
                    {section1Title}
                  </h2>
                )}
                {section1Description && (
                  <p className="mt-2 text-sm leading-relaxed text-slate-500">{section1Description}</p>
                )}
              </div>
            )}

            {loading ? (
              <CataloguesGridSkeleton count={6} label="Loading guides..." />
            ) : visibleGuides.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-gray-200 bg-gray-50/50 px-4 py-16 text-center">
                <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50 text-cm-blue shadow-sm">
                  <BookOpen className="h-6 w-6" aria-hidden="true" />
                </div>
                <h3 className="text-base font-bold text-gray-800">No Guides Published Yet</h3>
                <p className="mx-auto mt-1 max-w-md text-xs leading-relaxed text-gray-500">
                  Planning guides and specification downloads configured in the Page Editor will appear here.
                </p>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 gap-x-5 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
                  {visibleGuides.map((guide, index) => {
                    const cover = getCardCover(index);
                    const selected = selectedId !== null && validBrochureSlug(guide.slug) === selectedId;
                    const guideSlug = validBrochureSlug(guide.slug);
                    const returnPath = selected && selectedReturnPath
                      ? selectedReturnPath
                      : guideSlug
                        ? `/guides?guide=${encodeURIComponent(guideSlug)}`
                        : '/guides';
                    const cardLoginHref = withRedirect('/login', returnPath);
                    const cardRegisterHref = withRedirect('/registration', returnPath);

                    return (
                      <div
                        key={guide.id ?? (guide.title || index)}
                        className={`group flex min-w-0 flex-col justify-between rounded-2xl border bg-white p-4 shadow-sm transition hover:shadow-md ${
                          selected ? 'border-blue-600 ring-2 ring-blue-300' : 'border-slate-100'
                        }`}
                      >
                        <div>
                          {selected && <p className="text-sm font-semibold text-blue-700">Selected guide</p>}
                          <div
                            className="relative h-48 overflow-hidden rounded-xl"
                            style={{ background: cover.background }}
                          >
                            {guide.badge && (
                              <span className="absolute left-3 top-3 z-10 rounded-full bg-white/95 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-cm-blue-dark shadow-sm">
                                {guide.badge}
                              </span>
                            )}
                            <MediaImage
                              src={guide.image}
                              alt={guide.title}
                              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                            />
                            <span
                              className="absolute bottom-0 left-0 h-7 w-7 rounded-tr-xl rounded-bl-xl"
                              style={{ background: cover.accent }}
                            />
                          </div>

                          <div className="mt-3 flex flex-wrap items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-cm-blue">
                            <span>{guide.category || 'Planning Guide'}</span>
                            <span className="text-slate-300" aria-hidden="true">/</span>
                            <span className="text-slate-500">PDF Download</span>
                          </div>

                          <h3 className="mt-1.5 text-base font-extrabold leading-snug tracking-tight text-cm-blue-dark line-clamp-2 sm:text-lg">
                            {guide.title}
                          </h3>
                          <p className="mt-1.5 line-clamp-3 text-sm leading-relaxed text-gray-500">
                            {guide.description}
                          </p>
                        </div>

                        <div className="pt-4">
                          <ProtectedDocumentActions
                            downloadLink={guide.downloadLink}
                            loggedIn={loggedIn}
                            loginHref={cardLoginHref}
                            registerHref={cardRegisterHref}
                            onRequest={() => setRequestTarget({ title: guide.title, slug: guide.slug })}
                            requestLabel="Request this guide"
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>

                {hasMore && (
                  <div className="mt-10 text-center">
                    <button
                      type="button"
                      onClick={() => setVisibleCount(visibleGuides.length + PAGE_SIZE)}
                      className="rounded-full border border-gray-200 bg-white px-6 py-2.5 text-xs font-semibold text-gray-600 transition-colors hover:border-cm-blue hover:text-cm-blue"
                    >
                      Load More Guides
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        </section>
      )}

      {!data.hideCta && (
        <section className="bg-cm-yellow px-4 py-8 sm:px-6 md:py-10 lg:px-8">
          <div className="mx-auto max-w-4xl text-center">
            <h2 className="mb-4 text-2xl font-bold text-cm-blue-dark md:text-3xl">{ctaTitle}</h2>
            <p className="mx-auto mb-6 max-w-2xl text-base text-gray-700 md:text-lg">{ctaSubtitle}</p>
            <div className="flex flex-col justify-center gap-4 sm:flex-row">
              {ctaButtonLabel && (
                <Link to={ctaHref} className="btn-primary inline-flex items-center justify-center gap-2 shadow-sm transition hover:shadow-md">
                  {ctaButtonLabel}
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              )}
              <Link
                to="/catalogues"
                className="rounded-full bg-white px-6 py-3 font-semibold text-cm-blue-dark transition-colors hover:bg-gray-100"
              >
                Browse Catalogues
              </Link>
            </div>
          </div>
        </section>
      )}

      <DocumentRequestModal
        target={requestTarget}
        onClose={() => setRequestTarget(null)}
        kind="guide"
      />
    </main>
  );
};

export default Guides;
