import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  CheckCircle2,
  Expand,
  MapPin,
  X,
} from 'lucide-react';
import { ActionButton, CtaBanner, WondergartenLink } from './WondergartenActions';
import { SectionBand, SectionHeading, WondergartenShell } from './WondergartenLayout';
import {
  WondergartenEmptyState,
  WondergartenErrorState,
  WondergartenLoadingState,
} from './WondergartenStates';
import { ProjectsMediaBox } from './ProjectsMediaBox';
import {
  PROJECTS_ROUTE_PATH,
  resolvePublishedProjectsHref,
  type ResolvedProjectEntry,
} from './projectsConfig';
import './projects.css';

export interface ProjectCaseStudyViewProps {
  status: 'loading' | 'error' | 'found' | 'unpublished' | 'not-found';
  entry: ResolvedProjectEntry | null;
  relatedProjects: readonly ResolvedProjectEntry[];
  publishedPaths?: ReadonlySet<string>;
  isPreview?: boolean;
  onRetry?: () => void;
  onConsult?: (projectTitle?: string, projectLocation?: string) => void;
}

export function ProjectCaseStudyView({
  status,
  entry,
  relatedProjects,
  publishedPaths,
  isPreview = false,
  onRetry,
  onConsult,
}: ProjectCaseStudyViewProps) {
  const currentSlug = entry?.slug ?? '';
  const lightboxRef = useRef<HTMLDivElement>(null);
  const expandRef = useRef<HTMLButtonElement>(null);
  const [galleryUi, setGalleryUi] = useState({
    slug: currentSlug,
    slideIndex: 0,
    lightboxOpen: false,
  });

  const activeSlide = galleryUi.slug === currentSlug ? galleryUi.slideIndex : 0;
  const lightboxOpen = galleryUi.slug === currentSlug ? galleryUi.lightboxOpen : false;

  const setActiveSlide = (nextIndex: number) =>
    setGalleryUi((prev) => ({
      slug: currentSlug,
      slideIndex: nextIndex,
      lightboxOpen: prev.slug === currentSlug ? prev.lightboxOpen : false,
    }));

  const setLightboxOpen = (open: boolean) =>
    setGalleryUi((prev) => ({
      slug: currentSlug,
      slideIndex: prev.slug === currentSlug ? prev.slideIndex : 0,
      lightboxOpen: open,
    }));

  const heroHeadingId = useId();
  const narrativeHeadingId = useId();
  const galleryHeadingId = useId();
  const relatedHeadingId = useId();

  useEffect(() => {
    if (!lightboxOpen) return;
    const trigger = expandRef.current;
    const handleKey = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setGalleryUi((prev) => ({ ...prev, slug: currentSlug, lightboxOpen: false }));
      } else if (event.key === 'Tab') {
        const buttons = lightboxRef.current?.querySelectorAll<HTMLButtonElement>('button:not(:disabled)');
        if (!buttons?.length) return;
        const first = buttons[0];
        const last = buttons[buttons.length - 1];
        if (event.shiftKey && (document.activeElement === first || !lightboxRef.current?.contains(document.activeElement))) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && (document.activeElement === last || !lightboxRef.current?.contains(document.activeElement))) {
          event.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => {
      window.removeEventListener('keydown', handleKey);
      trigger?.focus();
    };
  }, [lightboxOpen, currentSlug]);

  const homeHref = resolvePublishedProjectsHref('/', publishedPaths, isPreview) || '/';
  const projectsIndexHref = PROJECTS_ROUTE_PATH;

  if (status === 'loading') {
    return (
      <WondergartenShell as="article">
        <SectionBand surface="canvas" spacing="hero">
          <h1 className="wg-proj-title">Loading Project Case Study</h1>
          <WondergartenLoadingState
            count={3}
            variant="cards"
            statusLabel="Loading published project case study"
            className="mt-6"
          />
        </SectionBand>
      </WondergartenShell>
    );
  }

  if (status === 'error') {
    return (
      <WondergartenShell as="article">
        <SectionBand surface="canvas" spacing="hero">
          <h1 className="wg-proj-title">Project Case Study</h1>
          <div className="mt-6">
            <WondergartenErrorState
              title="Unable to load project case study right now"
              message="Please try again or return to the published projects gallery."
              onRetry={onRetry}
              fallbackAction={{ label: 'Browse Projects', href: projectsIndexHref }}
            />
          </div>
        </SectionBand>
      </WondergartenShell>
    );
  }

  if (status === 'unpublished' || status === 'not-found' || !entry) {
    const unavailableTitle =
      status === 'unpublished'
        ? 'Project Case Study Not Published'
        : 'Completed Project Not Found';
    const unavailableCopy =
      status === 'unpublished'
        ? 'This project case study is currently unpublished or awaiting public approval. Explore published projects or request references directly.'
        : 'We could not find a published case study at this address. It may have been moved or unpublished.';

    return (
      <WondergartenShell as="article">
        <SectionBand surface="canvas" spacing="hero" ariaLabelledBy={heroHeadingId}>
          <div className="wg-proj-topbar">
            <nav aria-label="Breadcrumb" className="wg-proj-breadcrumb">
              <WondergartenLink href={homeHref} className="wg-proj-breadcrumb-link">
                Home
              </WondergartenLink>
              <span aria-hidden="true" className="wg-proj-breadcrumb-sep">
                /
              </span>
              <WondergartenLink href={projectsIndexHref} className="wg-proj-breadcrumb-link">
                Projects
              </WondergartenLink>
              <span aria-hidden="true" className="wg-proj-breadcrumb-sep">
                /
              </span>
              <span className="wg-proj-breadcrumb-current" aria-current="page">
                Unavailable
              </span>
            </nav>
          </div>

          <h1 id={heroHeadingId} className="wg-proj-title">
            {unavailableTitle}
          </h1>

          <div className="mt-6">
            <WondergartenEmptyState
              icon="architecture"
              title={unavailableTitle}
              description={unavailableCopy}
              primaryAction={{ label: 'Browse Published Projects', href: projectsIndexHref }}
              secondaryAction={
                onConsult
                  ? { label: 'Book a Campus Consultation', onClick: () => onConsult() }
                  : undefined
              }
            />
          </div>
        </SectionBand>
      </WondergartenShell>
    );
  }

  const gallery = entry.gallery;
  const safeSlideIndex =
    gallery.length > 0 ? Math.min(activeSlide, gallery.length - 1) : 0;
  const currentSlide = gallery[safeSlideIndex] ?? null;

  const customCtaLabel = entry.cta?.visible !== false ? entry.cta?.label?.trim() : '';
  const consultLabel = customCtaLabel || 'Plan a Similar Campus';
  const customHref = entry.cta?.href && entry.cta.href !== '/request-quote'
    ? resolvePublishedProjectsHref(entry.cta.href, publishedPaths, isPreview)
    : undefined;
  const consultAction = {
    visible: entry.cta?.visible !== false && customHref !== '',
    disabled: isPreview || (!customHref && !onConsult),
    href: customHref,
    onClick: customHref ? undefined : () => onConsult?.(entry.title, entry.location),
  };

  const handleThumbKeyDown = (
    event: KeyboardEvent<HTMLButtonElement>,
    index: number
  ) => {
    if (gallery.length <= 1) return;
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      setActiveSlide((index + 1) % gallery.length);
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      setActiveSlide((index - 1 + gallery.length) % gallery.length);
    } else if (event.key === 'Home') {
      event.preventDefault();
      setActiveSlide(0);
    } else if (event.key === 'End') {
      event.preventDefault();
      setActiveSlide(gallery.length - 1);
    }
  };

  const hasNarrativeContent = Boolean(entry.brief || entry.concept || entry.scopeOfWork.length > 0);

  return (
    <WondergartenShell as="article" skipTargetId="case-study-narrative">
      {isPreview && !entry.published ? (
        <div className="wg-container pt-4">
          <div className="wg-proj-preview-banner" role="status">
            Draft preview — this project case study ({entry.title}) is currently unpublished on the public site.
          </div>
        </div>
      ) : null}

      <section className="wg-proj-hero wg-section wg-section--hero" aria-labelledby={heroHeadingId}>
        <div className="wg-container">
          <div className="wg-proj-topbar">
            <nav aria-label="Breadcrumb" className="wg-proj-breadcrumb">
              <WondergartenLink href={homeHref} className="wg-proj-breadcrumb-link">
                Home
              </WondergartenLink>
              <span aria-hidden="true" className="wg-proj-breadcrumb-sep">
                /
              </span>
              <WondergartenLink href={projectsIndexHref} className="wg-proj-breadcrumb-link">
                Projects
              </WondergartenLink>
              <span aria-hidden="true" className="wg-proj-breadcrumb-sep">
                /
              </span>
              <span className="wg-proj-breadcrumb-current" aria-current="page">
                {entry.title}
              </span>
            </nav>
          </div>

          <div className="wg-proj-hero-grid wg-proj-hero-grid--with-media">
            <div className="min-w-0">
              {(entry.category || (isPreview && !entry.published)) ? (
                <div className="flex flex-wrap items-center gap-2">
                  {entry.category ? (
                    <span className="wg-proj-eyebrow-pill">{entry.category}</span>
                  ) : null}
                  {isPreview && !entry.published ? (
                    <span className="wg-proj-draft-pill">Draft</span>
                  ) : null}
                </div>
              ) : null}

              <h1 id={heroHeadingId} className="wg-proj-title">
                {entry.title}
              </h1>

              {(entry.schoolName || entry.location || entry.scopeOfWork.length > 0) ? (
                <div className="wg-proj-facts" aria-label="Approved project summary facts">
                  {entry.schoolName ? (
                    <div className="wg-proj-fact-pill">
                      <Building2 size={16} aria-hidden="true" />
                      <div>
                        <span className="wg-proj-fact-label">School</span>
                        <span className="wg-proj-fact-value">{entry.schoolName}</span>
                      </div>
                    </div>
                  ) : null}
                  {entry.location ? (
                    <div className="wg-proj-fact-pill">
                      <MapPin size={16} aria-hidden="true" />
                      <div>
                        <span className="wg-proj-fact-label">Location</span>
                        <span className="wg-proj-fact-value">{entry.location}</span>
                      </div>
                    </div>
                  ) : null}
                  {entry.scopeOfWork.length > 0 ? (
                    <div className="wg-proj-fact-pill">
                      <CheckCircle2 size={16} aria-hidden="true" />
                      <div>
                        <span className="wg-proj-fact-label">Scope</span>
                        <span className="wg-proj-fact-value">
                          {entry.scopeOfWork.length}{' '}
                          {entry.scopeOfWork.length === 1 ? 'deliverable' : 'deliverables'}
                        </span>
                      </div>
                    </div>
                  ) : null}
                </div>
              ) : null}

              <div className="wg-proj-hero-actions">
                <ActionButton
                  variant="yellow"
                  size="lg"
                  {...consultAction}
                  icon={<ArrowRight size={16} />}
                  iconPosition="end"
                >
                  {consultLabel}
                </ActionButton>
                <ActionButton
                  variant="outline"
                  href={projectsIndexHref}
                  icon={<ArrowLeft size={15} />}
                  iconPosition="start"
                >
                  All Projects
                </ActionButton>
              </div>
            </div>

            <div className="wg-proj-hero-frame min-w-0">
              <ProjectsMediaBox
                src={entry.heroImage.src}
                alt={entry.heroImage.alt || entry.title}
                aspect="hero"
                priority
                missingTitle="Hero photo pending"
                missingDescription="Photography for this campus will appear here once approved and uploaded."
              />
            </div>
          </div>
        </div>
      </section>

      <SectionBand
        id="case-study-narrative"
        surface="warm"
        ariaLabelledBy={narrativeHeadingId}
        className="scroll-mt-24"
      >
        <SectionHeading
          id={narrativeHeadingId}
          as="h2"
          eyebrow="Case Study Details"
          title="Project Brief, Concept & Scope."
          accentWord="Scope"
        />

        {hasNarrativeContent ? (
          <>
            <div
              className={`wg-proj-narrative-grid mt-6 ${
                entry.brief && entry.concept ? 'wg-proj-narrative-grid--two' : ''
              }`}
            >
              {entry.brief ? (
                <section className="wg-proj-narrative-card" aria-label="Client brief">
                  <span className="wg-proj-narrative-accent wg-proj-narrative-accent--sun" aria-hidden="true" />
                  <h3 className="wg-proj-narrative-title">Client Brief</h3>
                  <p className="wg-proj-narrative-copy">{entry.brief}</p>
                </section>
              ) : null}

              {entry.concept ? (
                <section className="wg-proj-narrative-card" aria-label="Design concept">
                  <span className="wg-proj-narrative-accent wg-proj-narrative-accent--mint" aria-hidden="true" />
                  <h3 className="wg-proj-narrative-title">Design Concept</h3>
                  <p className="wg-proj-narrative-copy">{entry.concept}</p>
                </section>
              ) : null}
            </div>

            {entry.scopeOfWork.length > 0 ? (
              <section className="wg-proj-scope-card" aria-label="Scope of work">
                <h3 className="wg-proj-narrative-title">Scope of Work</h3>
                <ul className="wg-proj-scope-list">
                  {entry.scopeOfWork.map((item, idx) => (
                    <li key={`scope-${idx}`} className="wg-proj-scope-item">
                      <CheckCircle2 size={16} aria-hidden="true" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </section>
            ) : null}
          </>
        ) : (
          <div className="mt-6">
            <WondergartenEmptyState
              icon="curriculum"
              title="Detailed brief and scope notes pending"
              description="Approved spatial narrative, design concept, and scope deliverables have not been added for this project yet."
              primaryAction={
                onConsult
                  ? { label: 'Request Project Briefing', onClick: () => onConsult(entry.title, entry.location) }
                  : undefined
              }
            />
          </div>
        )}
      </SectionBand>

      <SectionBand id="case-study-gallery" surface="canvas" ariaLabelledBy={galleryHeadingId}>
        <SectionHeading
          id={galleryHeadingId}
          as="h2"
          eyebrow="Visual Documentation"
          title="Completed Campus Gallery."
          accentWord="Gallery"
        />

        {gallery.length === 0 ? (
          <div className="mt-6">
            <WondergartenEmptyState
              icon="creative"
              title="Project photography pending"
              description="Approved completed campus images for this case study have not been published yet."
              primaryAction={
                onConsult
                  ? { label: 'Request Reference Deck', onClick: () => onConsult(entry.title, entry.location) }
                  : undefined
              }
            />
          </div>
        ) : (
          <div
            className="wg-proj-gallery-shell"
            role="region"
            aria-roledescription="carousel"
            aria-label={`${entry.title} photo gallery`}
          >
            <ProjectsMediaBox
              src={currentSlide?.src}
              alt={currentSlide?.alt || `${entry.title} gallery view ${safeSlideIndex + 1}`}
              aspect="stage"
              missingTitle="Photo unavailable"
              missingDescription="This gallery image could not be loaded."
            />

            <div className="wg-proj-gallery-bar">
              <div className="wg-proj-gallery-meta" aria-live="polite">
                {currentSlide?.zoneTag ? (
                  <span className="wg-tone-badge wg-tone-badge--sky">{currentSlide.zoneTag}</span>
                ) : null}
                <p className="wg-proj-gallery-caption">
                  {currentSlide?.caption || currentSlide?.alt || `${entry.title} view ${safeSlideIndex + 1}`}
                </p>
              </div>

              <div className="wg-proj-gallery-controls">
                <span className="wg-proj-gallery-counter">
                  {safeSlideIndex + 1} / {gallery.length}
                </span>
                <button
                  type="button"
                  className="wg-proj-gallery-btn"
                  aria-label="Previous project photo"
                  disabled={gallery.length <= 1}
                  onClick={() =>
                    setActiveSlide((safeSlideIndex - 1 + gallery.length) % gallery.length)
                  }
                >
                  <ArrowLeft size={16} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  className="wg-proj-gallery-btn"
                  aria-label="Next project photo"
                  disabled={gallery.length <= 1}
                  onClick={() => setActiveSlide((safeSlideIndex + 1) % gallery.length)}
                >
                  <ArrowRight size={16} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  className="wg-proj-gallery-btn"
                  ref={expandRef}
                  aria-label="Expand project photo"
                  onClick={() => setLightboxOpen(true)}
                >
                  <Expand size={15} aria-hidden="true" />
                </button>
              </div>
            </div>

            {gallery.length > 1 ? (
              <div className="wg-proj-gallery-thumbs" role="group" aria-label="Project gallery thumbnails">
                {gallery.map((slide, idx) => {
                  const isActive = idx === safeSlideIndex;
                  return (
                    <button
                      key={slide.id}
                      type="button"
                      aria-pressed={isActive}
                      aria-label={`View photo ${idx + 1}: ${slide.zoneTag || slide.caption || slide.alt}`}
                      onClick={() => setActiveSlide(idx)}
                      onKeyDown={(event) => handleThumbKeyDown(event, idx)}
                      className={`wg-proj-thumb-btn ${isActive ? 'wg-proj-thumb-btn--active' : ''}`.trim()}
                    >
                      <ProjectsMediaBox
                        src={slide.src}
                        alt={slide.alt || `Photo ${idx + 1}`}
                        aspect="thumb"
                        compact
                        missingTitle={`Photo ${idx + 1}`}
                        missingDescription=""
                      />
                      <span className="wg-proj-thumb-label">
                        {slide.zoneTag || slide.caption || `View ${idx + 1}`}
                      </span>
                    </button>
                  );
                })}
              </div>
            ) : null}
          </div>
        )}
      </SectionBand>

      {relatedProjects.length > 0 ? (
        <SectionBand surface="warm" ariaLabelledBy={relatedHeadingId}>
          <SectionHeading
            id={relatedHeadingId}
            as="h2"
            eyebrow="More Approved Campuses"
            title="Explore Companion Case Studies."
            accentWord="Case Studies"
          />
          <div className="wg-proj-grid">
            {relatedProjects.map((sibling) => (
              <article key={sibling.slug} className="wg-proj-card">
                <div className="wg-proj-card-media-wrap">
                  <ProjectsMediaBox
                    src={sibling.heroImage.src}
                    alt={sibling.heroImage.alt || sibling.title}
                    aspect="card"
                    missingTitle="Project photo unavailable"
                    missingDescription=""
                  />
                </div>
                <div className="wg-proj-card-body">
                  {sibling.category ? (
                    <div className="wg-proj-card-badges">
                      <span className="wg-tone-badge wg-tone-badge--sky">{sibling.category}</span>
                    </div>
                  ) : null}
                  <h3 className="wg-proj-card-title">{sibling.title}</h3>
                  {sibling.location ? (
                    <div className="wg-proj-card-meta-list">
                      <span className="wg-proj-card-meta-item">
                        <MapPin size={13} aria-hidden="true" />
                        <span>{sibling.location}</span>
                      </span>
                    </div>
                  ) : null}
                  <div className="wg-proj-card-footer">
                    <ActionButton
                      variant="navy"
                      size="sm"
                      href={sibling.detailHref}
                      icon={<ArrowRight size={15} />}
                      iconPosition="end"
                    >
                      View Case Study
                    </ActionButton>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </SectionBand>
      ) : null}

      <SectionBand surface="canvas" spacing="compact">
        <CtaBanner
          variant="navy-hill"
          title={`Inspired by ${entry.title}?`}
          subtitle="Send this project reference to Schoolmart's early-years planning team to scope a layout, furniture schedule, and turnkey timeline for your school."
          primaryAction={{
            label: consultLabel,
            ...consultAction,
            size: 'lg',
          }}
          secondaryAction={{
            label: 'Back to Projects',
            href: projectsIndexHref,
          }}
        />
      </SectionBand>

      {lightboxOpen && currentSlide ? (
        <div
          ref={lightboxRef}
          className="wg-proj-lightbox"
          role="dialog"
          aria-modal="true"
          aria-label={`${entry.title} full size gallery photo`}
          onClick={() => setLightboxOpen(false)}
        >
          <div className="wg-proj-lightbox-inner" onClick={(event) => event.stopPropagation()}>
            <div className="wg-proj-lightbox-top">
              <p className="wg-proj-gallery-caption">
                {currentSlide.caption || currentSlide.alt || `${entry.title} photo ${safeSlideIndex + 1}`}
              </p>
              <div className="wg-proj-gallery-controls">
                <span className="wg-proj-gallery-counter">
                  {safeSlideIndex + 1} / {gallery.length}
                </span>
                {gallery.length > 1 ? (
                  <>
                    <button
                      type="button"
                      className="wg-proj-gallery-btn"
                      aria-label="Previous lightbox photo"
                      onClick={() =>
                        setActiveSlide((safeSlideIndex - 1 + gallery.length) % gallery.length)
                      }
                    >
                      <ArrowLeft size={16} aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      className="wg-proj-gallery-btn"
                      aria-label="Next lightbox photo"
                      onClick={() => setActiveSlide((safeSlideIndex + 1) % gallery.length)}
                    >
                      <ArrowRight size={16} aria-hidden="true" />
                    </button>
                  </>
                ) : null}
                <button
                  type="button"
                  className="wg-proj-gallery-btn"
                  aria-label="Close lightbox"
                  autoFocus
                  onClick={() => setLightboxOpen(false)}
                >
                  <X size={16} aria-hidden="true" />
                </button>
              </div>
            </div>

            <ProjectsMediaBox
              src={currentSlide.src}
              alt={currentSlide.alt || `${entry.title} photo ${safeSlideIndex + 1}`}
              aspect="stage"
              missingTitle="Photo unavailable"
              missingDescription="This image could not be loaded."
            />
          </div>
        </div>
      ) : null}
    </WondergartenShell>
  );
}
