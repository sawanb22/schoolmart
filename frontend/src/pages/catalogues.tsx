import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { FileText } from 'lucide-react';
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

const slugify = (text: string) =>
  text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'case-study';

const PAGE_SIZE = 6;

interface CatalogueCard {
  id?: number | string;
  slug: string;
  title: string;
  description: string;
  image: string;
  badge?: string;
  downloadLink: string;
}

interface CaseStudyCard {
  id?: number | string;
  slug: string;
  title: string;
  description: string;
  image: string;
  category: string;
}

type CardRecord = Record<string, unknown>;

const asText = (value: unknown, fallback = ''): string =>
  typeof value === 'string' ? value : fallback;

const Catalogues = () => {
  const { data, loading } = useHubLegacy('catalogues');
  const { loggedIn, loginHref, registerHref } = useRequireLogin();
  const [searchParams] = useSearchParams();
  const selectedId = validBrochureSlug(searchParams.get('brochure'));

  const heroTitle = data.heroTitle || '';
  const rawSubtitle = data.heroSubtitle || '';
  const heroSubtitle = rawSubtitle.replace(/CampusMart/g, 'SchoolMart');
  const heroImage = data.heroImage?.trim() || '';
  const heroButtonLabel = data.heroButtonLabel || '';
  const heroButtonHref = data.heroButtonHref || '/request-quote';

  const caseStudiesEyebrow = data.caseStudiesEyebrow || '';
  const caseStudiesTitle = data.caseStudiesTitle || '';
  const caseStudiesSubtitle = data.caseStudiesSubtitle || '';

  const ctaTitle = data.ctaTitle || '';
  const ctaSubtitle = data.ctaSubtitle || '';
  const ctaButtonLabel = data.ctaButtonLabel || '';
  const ctaSecondaryLabel = data.ctaSecondaryLabel || '';
  const ctaSecondaryHref = data.ctaSecondaryHref || '/contact-us';

  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  // Request Catalogue Modal state
  const [requestTarget, setRequestTarget] = useState<DocumentRequestTarget | null>(null);

  const openRequestModal = (catalogue: { title: string; slug?: string }) => {
    setRequestTarget({ title: catalogue.title, slug: catalogue.slug });
  };

  const closeRequestModal = () => {
    setRequestTarget(null);
  };

  // Pure database-driven binding to useHubLegacy('catalogues')
  const rawCards: CardRecord[] = Array.isArray(data.cards) ? data.cards as CardRecord[] : [];
  const catalogues: CatalogueCard[] = loading
    ? []
    : rawCards.map((card, index) => ({
        id: typeof card.id === 'number' || typeof card.id === 'string' ? card.id : `catalogue-${index + 1}`,
        slug: asText(card.slug),
        title: asText(card.title).replace(/CAMPUSMART/g, 'SCHOOLMART').replace(/CampusMart/g, 'SchoolMart'),
        description: asText(card.description).replace(/CampusMart/g, 'SchoolMart'),
        image: asText(card.image),
        badge: asText(card.badge) || undefined,
        downloadLink: asText(card.downloadLink ?? card.fileUrl),
      }));

  const rawCaseStudies: CardRecord[] = Array.isArray(data.caseStudies) ? data.caseStudies as CardRecord[] : [];
  const caseStudies: CaseStudyCard[] = loading
    ? []
    : rawCaseStudies
        .filter((cs) => cs && cs.active !== false)
        .map((cs, index) => {
          const title = asText(cs.title);
          const id = cs.id;
          return {
            id: typeof id === 'number' || typeof id === 'string' ? id : `case-study-${index + 1}`,
            slug: asText(cs.slug) || slugify(title),
            title,
            description: asText(cs.description),
            image: asText(cs.image),
            category: asText(cs.category),
          };
        });

  const selectedIndex = selectedId ? catalogues.findIndex((item) => validBrochureSlug(item.slug) === selectedId) : -1;
  const visibleCatalogues = catalogues.slice(0, Math.max(visibleCount, selectedIndex + 1));
  const hasMore = visibleCatalogues.length < catalogues.length;
  const selectedReturnPath = selectedId ? `/catalogues?brochure=${encodeURIComponent(selectedId)}` : null;

  return (
    <main className="min-h-screen bg-white">
      {/* Hero Section */}
      {!data.hideHero && (
        <section className="bg-cm-blue mx-3 sm:mx-6 lg:mx-8 rounded-[2rem] py-6 md:py-8 overflow-hidden relative shadow-inner mt-4 mb-2">
          <div className="max-w-6xl mx-auto flex flex-col lg:flex-row items-center gap-8 relative z-10 px-4">
            <div className="lg:w-1/2 text-left text-white">
              <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black mb-3 tracking-tight text-white leading-tight">
                {heroTitle}
              </h1>
              <p className="text-sm md:text-base text-white/85 leading-relaxed max-w-xl">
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
              <div className="lg:w-1/2 relative w-full">
                <MediaImage
                  src={heroImage}
                  alt={heroTitle}
                  priority
                  loading="eager"
                  className="rounded-2xl shadow-xl w-full h-[240px] sm:h-[260px] object-cover border-2 border-cm-blue-dark relative z-10"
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
              title="Unlock every SchoolMart catalogue"
              message="Browse descriptions freely, then create a free account to download complete PDF catalogues. Your selected brochure is preserved through login and registration."
            />
          </div>
        </section>
      )}

      {/* Catalogues Grid */}
      {!loading && selectedId && (selectedIndex < 0 || data.hideCards) && (
        <p role="status" className="mx-auto max-w-6xl p-4 text-sm">The selected brochure is currently unavailable.</p>
      )}
      {!data.hideCards && (
        <section className="px-4 py-8 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-6xl">
            {loading ? (
              <CataloguesGridSkeleton count={6} />
            ) : visibleCatalogues.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-gray-200 bg-gray-50/50 py-16 text-center px-4">
                <div className="w-12 h-12 rounded-2xl bg-blue-50 text-cm-blue flex items-center justify-center mx-auto mb-3 shadow-sm">
                  <FileText className="w-6 h-6" />
                </div>
                <h3 className="text-base font-bold text-gray-800">No Catalogues Published Yet</h3>
                <p className="text-xs text-gray-500 mt-1 max-w-md mx-auto leading-relaxed">
                  Product catalogues, brochures, and specification sheets configured in the Page Editor will appear here.
                </p>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 gap-x-5 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
                  {visibleCatalogues.map((catalogue, index) => {
                    const cover = getCardCover(index);
                    const selected = selectedId !== null && validBrochureSlug(catalogue.slug) === selectedId;
                    const cardLoginHref = selected && selectedReturnPath
                      ? withRedirect('/login', selectedReturnPath)
                      : '/login?redirect=/catalogues';
                    const cardRegisterHref = selected && selectedReturnPath
                      ? withRedirect('/registration', selectedReturnPath)
                      : '/registration?redirect=/catalogues';

                    return (
                      <div key={catalogue.id || catalogue.title || index} className={`group min-w-0 flex flex-col justify-between rounded-2xl border bg-white p-4 shadow-sm transition hover:shadow-md ${selected ? 'border-blue-600 ring-2 ring-blue-300' : 'border-slate-100'}`}>
                        <div>
                          {selected && <p className="text-sm font-semibold text-blue-700">Selected brochure</p>}
                          <div className="relative h-48 overflow-hidden rounded-xl" style={{ background: cover.background }}>
                            {catalogue.badge && (
                              <span className="absolute left-3 top-3 z-10 rounded-full bg-white/95 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-cm-blue-dark shadow-sm">
                                {catalogue.badge}
                              </span>
                            )}
                            <MediaImage
                              src={catalogue.image}
                              alt={catalogue.title}
                              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                            />
                            <span className="absolute bottom-0 left-0 h-7 w-7 rounded-tr-xl rounded-bl-xl" style={{ background: cover.accent }} />
                          </div>
                          <h3 className="mt-3 text-base font-extrabold leading-snug tracking-tight text-cm-blue-dark line-clamp-2 sm:text-lg">
                            {catalogue.title}
                          </h3>
                          <p className="mt-1.5 line-clamp-3 text-sm leading-relaxed text-gray-500">{catalogue.description}</p>
                        </div>

                        <div className="pt-4">
                          <ProtectedDocumentActions
                            downloadLink={catalogue.downloadLink}
                            loggedIn={loggedIn}
                            loginHref={cardLoginHref}
                            registerHref={cardRegisterHref}
                            onRequest={() => openRequestModal(catalogue)}
                            requestLabel="Request Catalogue"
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
                      onClick={() => setVisibleCount(visibleCatalogues.length + PAGE_SIZE)}
                      className="rounded-full border border-gray-200 bg-white px-6 py-2.5 text-xs font-semibold text-gray-600 transition-colors hover:border-cm-blue hover:text-cm-blue"
                    >
                      Load More
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        </section>
      )}

      {/* Case Studies Showcase */}
      {!loading && !data.hideCaseStudies && caseStudies.length > 0 && (
        <section className="border-t border-gray-100 bg-slate-50/70 px-4 py-12 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-6xl">
            <div className="mb-8">
              <div>
                {caseStudiesEyebrow && (
                  <span className="text-xs font-bold uppercase tracking-wider text-cm-blue">
                    {caseStudiesEyebrow}
                  </span>
                )}
                {caseStudiesTitle && (
                  <h2 className="text-2xl font-bold tracking-tight text-cm-blue-dark sm:text-3xl">
                    {caseStudiesTitle}
                  </h2>
                )}
                {caseStudiesSubtitle && (
                  <p className="mt-1 text-sm text-gray-500">{caseStudiesSubtitle}</p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {caseStudies.map((study, index) => {
                const cover = getCardCover(index);
                return (
                  <Link
                    key={study.id || study.title || index}
                    to={`/case-studies/${study.slug || slugify(study.title)}`}
                    className="group flex flex-col overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-lg"
                  >
                    <div className="relative h-48 overflow-hidden" style={{ background: cover.background }}>
                      <MediaImage
                        src={study.image}
                        alt={study.title}
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                      <span className="absolute bottom-0 left-0 h-6 w-6 rounded-tr-lg rounded-bl-lg" style={{ background: cover.accent }} />
                    </div>
                    <div className="flex flex-1 flex-col p-5">
                      <div className="mb-2 text-[10px] font-bold uppercase tracking-wider text-cm-blue">
                        {study.category || 'Case Study'}
                      </div>
                      <h3 className="text-base font-bold text-gray-900 group-hover:text-cm-blue line-clamp-1">
                        {study.title}
                      </h3>
                      {study.description && (
                        <p className="mt-2 text-xs leading-relaxed text-gray-500 line-clamp-2">{study.description}</p>
                      )}
                      <span className="mt-auto pt-4 text-xs font-semibold text-cm-blue group-hover:underline">
                        Read Case Study &rarr;
                      </span>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* CTA Section */}
      {!data.hideCta && (
        <section className="bg-cm-yellow px-4 py-8 sm:px-6 md:py-10 lg:px-8">
          <div className="mx-auto max-w-4xl text-center">
            <h2 className="mb-4 text-2xl font-bold text-cm-blue-dark md:text-3xl">{ctaTitle}</h2>

            <p className="mx-auto mb-6 max-w-2xl text-base text-gray-700 md:text-lg">
              {ctaSubtitle}
            </p>

            <div className="flex flex-col justify-center gap-4 sm:flex-row">
              {ctaButtonLabel && (
                <button
                  type="button"
                  onClick={() => openRequestModal({ title: 'Custom Institutional Catalogue', slug: 'custom-catalogue' })}
                  className="btn-primary cursor-pointer shadow-sm hover:shadow-md transition text-center"
                >
                  {ctaButtonLabel}
                </button>
              )}

              {ctaSecondaryLabel && (
                <Link to={ctaSecondaryHref} className="rounded-full bg-white px-6 py-3 font-semibold text-cm-blue-dark transition-colors hover:bg-gray-100">
                  {ctaSecondaryLabel}
                </Link>
              )}
            </div>
          </div>
        </section>
      )}

      <DocumentRequestModal
        target={requestTarget}
        onClose={closeRequestModal}
        kind="catalogue"
      />
    </main>
  );
};

export default Catalogues;
