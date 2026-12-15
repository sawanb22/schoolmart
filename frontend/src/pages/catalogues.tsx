import { useState, type MouseEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { FileText, Send, X, CheckCircle } from 'lucide-react';
import api from '@/api/client';
import LoginGate, { useRequireLogin } from '@/components/common/LoginGate';
import { useHubLegacy } from '@/hooks/useHubLegacy';
import { protectedFileUrl } from '@/lib/protected-file-url';
import { MediaImage } from '@/components/ui/media-image';
import { getCardCover } from '@/lib/card-covers';
import { getUserSession } from '@/lib/auth-session';
import { CataloguesGridSkeleton } from '@/components/ui/page-skeleton';
import { validBrochureSlug } from '@/lib/brochure-handoff';
import { withRedirect } from '@/lib/safe-redirect';

const hasValidPdf = (url?: string): boolean => {
  if (!url) return false;
  const trimmed = url.trim();
  if (
    !trimmed ||
    trimmed === '#' ||
    trimmed === '/' ||
    trimmed.toLowerCase() === 'null' ||
    trimmed.toLowerCase() === 'undefined' ||
    trimmed.toLowerCase() === 'n/a' ||
    trimmed.toLowerCase() === 'none' ||
    trimmed.toLowerCase().startsWith('javascript:')
  ) {
    return false;
  }
  return true;
};

const slugify = (text: string) =>
  text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'case-study';

const PAGE_SIZE = 6;

const Catalogues = () => {
  const { data, loading } = useHubLegacy('catalogues');
  const { loggedIn } = useRequireLogin();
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
  const [requestTarget, setRequestTarget] = useState<any | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    institution: '',
    message: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [formError, setFormError] = useState('');

  const openRequestModal = (catalogue: any) => {
    const user = getUserSession();
    setRequestTarget(catalogue);
    setFormData({
      name: user?.name || '',
      email: user?.email || '',
      phone: user?.phone || '',
      institution: user?.institution || '',
      message: `Please share the catalogue for "${catalogue.title}".`,
    });
    setSubmitted(false);
    setFormError('');
  };

  const closeRequestModal = () => {
    setRequestTarget(null);
    setSubmitted(false);
    setFormError('');
  };

  const handleRequestSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!requestTarget) return;
    setSubmitting(true);
    setFormError('');
    try {
      await api.post('/contact', {
        name: formData.name,
        email: formData.email,
        phone: formData.phone,
        institution: formData.institution,
        subject: `Catalogue Request: ${requestTarget.title}`,
        message: formData.message,
      });
      setSubmitted(true);
    } catch (err: any) {
      setFormError(err.response?.data?.error || 'Failed to submit your request. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDownloadClick = (e: MouseEvent, catalogue: any) => {
    const downloadUrl = catalogue.downloadLink;
    if (!hasValidPdf(downloadUrl)) {
      e.preventDefault();
      openRequestModal(catalogue);
      return;
    }
  };

  // Pure database-driven binding to useHubLegacy('catalogues')
  const catalogues = loading
    ? []
    : Array.isArray(data.cards)
      ? data.cards.map((c: any) => ({
          ...c,
          title: (c.title || '').replace(/CAMPUSMART/g, 'SCHOOLMART').replace(/CampusMart/g, 'SchoolMart'),
          description: (c.description || '').replace(/CampusMart/g, 'SchoolMart'),
          image: c.image || '',
          downloadLink: c.downloadLink ?? c.fileUrl ?? '',
        }))
      : [];

  const caseStudies = loading
    ? []
    : Array.isArray(data.caseStudies)
      ? data.caseStudies
          .filter((cs: any) => cs && cs.active !== false)
          .map((cs: any) => ({
            ...cs,
            slug: cs.slug || slugify(cs.title),
          }))
      : [];

  const selectedIndex = selectedId ? catalogues.findIndex((item: any) => validBrochureSlug(item.slug) === selectedId) : -1;
  const visibleCatalogues = catalogues.slice(0, Math.max(visibleCount, selectedIndex + 1));
  const hasMore = visibleCatalogues.length < catalogues.length;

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
                  {visibleCatalogues.map((catalogue: any, index: number) => {
                    const cover = getCardCover(index);
                    const hasPdf = hasValidPdf(catalogue.downloadLink);
                    const selected = selectedId !== null && validBrochureSlug(catalogue.slug) === selectedId;

                    return (
                      <div key={catalogue.id || catalogue.title || index} className={`group min-w-0 flex flex-col justify-between rounded-2xl border bg-white p-4 shadow-sm transition hover:shadow-md ${selected ? 'border-blue-600 ring-2 ring-blue-300' : 'border-slate-100'}`}>
                        <div>
                          {selected && <p className="text-sm font-semibold text-blue-700">Selected brochure</p>}
                          <div className="relative h-48 overflow-hidden rounded-xl" style={{ background: cover.background }}>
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
                          <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-gray-500">{catalogue.description}</p>
                        </div>

                        <div className="pt-4">
                          {hasPdf && !loggedIn ? (
                            <Link
                              to={selected ? withRedirect('/login', '/catalogues?brochure=' + encodeURIComponent(selectedId)) : '/login?redirect=/catalogues'}
                              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-cm-blue px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-cm-blue-dark shadow-sm"
                            >
                              <FileText className="h-4 w-4" />
                              Log in to download
                            </Link>
                          ) : hasPdf ? (
                            <a
                              href={protectedFileUrl(catalogue.downloadLink)}
                              target="_blank"
                              rel="noopener noreferrer"
                              onClick={(e) => handleDownloadClick(e, catalogue)}
                              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-cm-blue px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-cm-blue-dark shadow-sm"
                            >
                              <FileText className="h-4 w-4" />
                              Download PDF
                            </a>
                          ) : (
                            <button
                              type="button"
                              onClick={() => openRequestModal(catalogue)}
                              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-cm-yellow px-4 py-2.5 text-sm font-bold text-cm-blue-dark transition-colors hover:bg-yellow-400 shadow-sm"
                            >
                              <Send className="h-4 w-4" />
                              Request Catalogue
                            </button>
                          )}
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
              {caseStudies.map((study: any, index: number) => {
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

      {/* Request Catalogue Modal */}
      {requestTarget && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm" role="dialog" aria-modal="true">
          <div className="w-full max-w-lg rounded-2xl bg-white shadow-2xl">
            <div className="flex items-start justify-between border-b border-slate-100 p-6">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-cm-blue">Request Custom Solution</span>
                <h2 className="text-lg font-bold text-slate-950">Request Catalogue</h2>
                <p className="mt-1 text-sm text-slate-500 font-medium">{requestTarget.title}</p>
              </div>
              <button
                type="button"
                onClick={closeRequestModal}
                aria-label="Close"
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-6">
              {submitted ? (
                <div className="rounded-xl border border-green-200 bg-green-50 p-5 text-center">
                  <CheckCircle className="mx-auto h-8 w-8 text-green-600 mb-2" />
                  <h3 className="text-sm font-bold text-green-900">Thank you for your request!</h3>
                  <p className="text-xs text-green-700 mt-1">
                    Our team has received your enquiry for <strong>{requestTarget.title}</strong> and will email the catalogue to you shortly.
                  </p>
                  <button
                    type="button"
                    onClick={closeRequestModal}
                    className="mt-4 inline-flex items-center justify-center rounded-lg bg-green-600 px-4 py-2 text-xs font-semibold text-white hover:bg-green-700"
                  >
                    Close
                  </button>
                </div>
              ) : (
                <LoginGate title="Please log in to continue" message="Create a free account or log in to request this catalogue.">
                <form onSubmit={handleRequestSubmit} className="space-y-4">
                  {formError && (
                    <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-600">
                      {formError}
                    </div>
                  )}
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Full Name *</label>
                      <input
                        className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-cm-blue focus:outline-none focus:ring-1 focus:ring-cm-blue"
                        required
                        value={formData.name}
                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                        placeholder="Enter your name"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Email *</label>
                      <input
                        type="email"
                        className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-cm-blue focus:outline-none focus:ring-1 focus:ring-cm-blue"
                        required
                        value={formData.email}
                        onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                        placeholder="your.email@example.com"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Phone *</label>
                      <input
                        type="tel"
                        pattern="(?:\+?91[\s\-]?)?0?[0-9\s\-]{10,14}"
                        className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-cm-blue focus:outline-none focus:ring-1 focus:ring-cm-blue"
                        required
                        value={formData.phone}
                        onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                        placeholder="+91 98765 43210"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Institution / Organisation</label>
                      <input
                        className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-cm-blue focus:outline-none focus:ring-1 focus:ring-cm-blue"
                        value={formData.institution}
                        onChange={(e) => setFormData({ ...formData, institution: e.target.value })}
                        placeholder="School / College / Organization"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Requirements / Message *</label>
                    <textarea
                      className="w-full min-h-[90px] rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-cm-blue focus:outline-none focus:ring-1 focus:ring-cm-blue resize-none"
                      required
                      value={formData.message}
                      onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-cm-blue px-4 py-3 font-semibold text-white hover:bg-cm-blue-dark disabled:opacity-60 transition shadow-sm text-sm"
                  >
                    <Send className="h-4 w-4" />
                    {submitting ? 'Submitting Request...' : 'Send Catalogue Request'}
                  </button>
                </form>
                </LoginGate>
              )}
            </div>
          </div>
        </div>
      )}
    </main>
  );
};

export default Catalogues;
