import { ArrowRight, BookOpen, Building2, Check, Layers, Send, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';
import { MediaImage } from '@/components/ui/media-image';
import type {
  ComplementarySolutionDto,
  CuratedSolutionDto,
  ProposalCaseStudyDto,
  VerticalPageDto,
} from '../../../../backend/src/services/solutions-finder/types/solutions-search.types';
import { isExternalFinderHref, safeCaseStudyPath, safeFinderHref } from './finder-links';

const FOCUS_RING =
  'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900';

function SafeActionLink({
  href,
  label,
  className,
}: {
  href?: string;
  label: string;
  className: string;
}) {
  if (!href) return null;
  if (isExternalFinderHref(href)) {
    return (
      <a href={href} rel="noopener noreferrer" className={className}>
        <span>{label}</span>
        <ArrowRight aria-hidden="true" className="h-4 w-4 shrink-0" />
      </a>
    );
  }
  return (
    <Link to={href} className={className}>
      <span>{label}</span>
      <ArrowRight aria-hidden="true" className="h-4 w-4 shrink-0" />
    </Link>
  );
}

export interface FinderAlternativeSolutionsProps {
  solutions: CuratedSolutionDto[];
  categoryLabel: string;
  selectedSlugs: ReadonlySet<string>;
  onToggleScope: (solution: CuratedSolutionDto) => void;
  title?: string;
  subtitle?: string;
  onRequestQuoteScroll?: () => void;
}

export function FinderAlternativeSolutions({
  solutions,
  categoryLabel,
  selectedSlugs,
  onToggleScope,
  title = 'Recommended turnkey alternatives',
  subtitle = 'Structured institutional packages aligned with your brief.',
  onRequestQuoteScroll,
}: FinderAlternativeSolutionsProps) {
  if (solutions.length === 0) return null;

  return (
    <section aria-labelledby="solutions-alternatives-title" className="space-y-4">
      <div className="flex flex-col justify-between gap-2 border-b border-slate-200 pb-3 sm:flex-row sm:items-end">
        <div>
          <h2 id="solutions-alternatives-title" className="font-poppins text-xl font-bold text-slate-900 sm:text-2xl">
            {title}
          </h2>
          <p className="mt-0.5 text-xs text-slate-600 sm:text-sm">{subtitle}</p>
        </div>
        <span className="text-xs font-medium text-slate-600">
          {solutions.length} {solutions.length === 1 ? 'package' : 'packages'}
        </span>
      </div>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
        {solutions.map((card) => {
          const isSelected = selectedSlugs.has(card.cardSlug);
          const safeTarget = safeFinderHref(card.targetUrl);

          return (
            <article
              key={card.cardSlug}
              className="flex flex-col justify-between overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs transition-shadow hover:shadow-md"
            >
              <div>
                <div className="relative aspect-[16/10] overflow-hidden border-b border-slate-100 bg-slate-100">
                  {card.imageUrl ? (
                    <MediaImage
                      src={card.imageUrl}
                      alt={card.title}
                      className="h-full w-full object-cover"
                      fallbackNode={
                        <div className="flex h-full w-full items-center justify-center bg-slate-100 text-slate-400">
                          <Building2 aria-hidden="true" className="h-10 w-10" />
                        </div>
                      }
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center bg-slate-100 text-slate-400">
                      <Building2 aria-hidden="true" className="h-10 w-10" />
                    </div>
                  )}

                  <div className="absolute left-3 top-3">
                    <span className="rounded-md bg-slate-900 px-2.5 py-1 font-mono text-[10px] font-bold uppercase tracking-wider text-white shadow-xs">
                      {card.badge || categoryLabel}
                    </span>
                  </div>
                </div>

                <div className="space-y-3 p-5">
                  <div>
                    <h3 className="font-poppins text-base font-bold leading-snug text-slate-900 sm:text-lg">
                      {card.title}
                    </h3>
                    {card.summary && (
                      <p className="mt-1.5 line-clamp-3 text-xs leading-relaxed text-slate-600 sm:text-sm">
                        {card.summary}
                      </p>
                    )}
                  </div>

                  {card.inclusions && card.inclusions.length > 0 && (
                    <div className="space-y-1.5 border-t border-slate-100 pt-2.5">
                      <span className="block font-mono text-[10px] font-bold uppercase tracking-wider text-slate-600">
                        Key inclusions
                      </span>
                      <ul className="space-y-1">
                        {card.inclusions.slice(0, 3).map((inc, index) => (
                          <li key={index} className="flex items-start gap-2 text-xs text-slate-700">
                            <Check aria-hidden="true" className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-700" />
                            <span className="break-words leading-snug">{inc}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {card.whyRelevant && (
                    <div className="rounded-lg border border-slate-200/80 bg-slate-50 p-3">
                      <span className="flex items-center gap-1 font-mono text-[10px] font-bold uppercase tracking-wider text-amber-800">
                        <Sparkles aria-hidden="true" className="h-3 w-3 shrink-0 text-amber-600" />
                        Why this fits
                      </span>
                      <p className="mt-1 text-xs leading-normal text-slate-700">{card.whyRelevant}</p>
                    </div>
                  )}
                </div>
              </div>

              <div className="flex flex-col items-stretch gap-2 p-5 pt-0 sm:flex-row sm:items-center">
                <SafeActionLink
                  href={safeTarget}
                  label="Explore solution"
                  className={`inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-lg border border-slate-300 px-3 py-2 text-center text-xs font-bold text-slate-800 transition-colors hover:border-slate-800 hover:text-slate-900 ${FOCUS_RING}`}
                />

                <button
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => {
                    onToggleScope(card);
                    if (!isSelected) onRequestQuoteScroll?.();
                  }}
                  className={`inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-center text-xs font-bold transition-colors cursor-pointer ${FOCUS_RING} ${
                    isSelected
                      ? 'border border-emerald-800 bg-emerald-700 text-white hover:bg-emerald-800'
                      : 'bg-slate-900 text-white hover:bg-slate-800'
                  }`}
                >
                  {isSelected ? (
                    <Check aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
                  ) : (
                    <Send aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
                  )}
                  <span>{isSelected ? 'Added to scope' : 'Add to quote scope'}</span>
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}

export interface FinderPlanningOptionsProps {
  options: CuratedSolutionDto[];
  selectedSlugs: ReadonlySet<string>;
  onToggleScope: (option: CuratedSolutionDto) => void;
}

export function FinderPlanningOptions({
  options,
  selectedSlugs,
  onToggleScope,
}: FinderPlanningOptionsProps) {
  if (options.length === 0) return null;

  return (
    <section aria-labelledby="planning-options-title" className="space-y-4 border-t border-slate-200 pt-6">
      <div>
        <h2 id="planning-options-title" className="font-poppins text-xl font-bold text-slate-900 sm:text-2xl">
          Relevant planning options
        </h2>
        <p className="mt-0.5 text-xs text-slate-600 sm:text-sm">
          Turnkey room design and institutional setup services for your specification.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {options.map((option) => {
          const isSelected = selectedSlugs.has(option.cardSlug);
          const safeTarget = safeFinderHref(option.targetUrl);

          return (
            <article
              key={option.cardSlug}
              className="flex min-w-0 flex-col rounded-xl border border-slate-200 bg-white p-5 shadow-xs"
            >
              <div className="flex items-start gap-4">
                {option.imageUrl && (
                  <div className="h-16 w-16 shrink-0 overflow-hidden rounded-lg bg-slate-100">
                    <MediaImage src={option.imageUrl} alt="" className="h-full w-full object-cover" />
                  </div>
                )}
                <div className="min-w-0">
                  <h3 className="break-words font-poppins text-base font-semibold text-slate-900">
                    {option.title}
                  </h3>
                  {option.summary && (
                    <p className="mt-1 break-words text-sm leading-relaxed text-slate-600">{option.summary}</p>
                  )}
                </div>
              </div>

              <div className="mt-auto flex flex-wrap items-center gap-x-4 gap-y-2 pt-4">
                <button
                  type="button"
                  aria-label={`${isSelected ? 'Remove' : 'Add'} ${option.title} ${isSelected ? 'from' : 'to'} quote scope`}
                  aria-pressed={isSelected}
                  onClick={() => onToggleScope(option)}
                  className={`inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg border px-3.5 py-2 text-sm font-semibold transition-colors cursor-pointer ${FOCUS_RING} ${
                    isSelected
                      ? 'border-emerald-800 bg-emerald-700 text-white hover:bg-emerald-800'
                      : 'border-slate-300 bg-white text-slate-800 hover:bg-slate-100'
                  }`}
                >
                  {isSelected && <Check aria-hidden="true" className="h-4 w-4 shrink-0" />}
                  <span>{isSelected ? 'Added to quote' : 'Add to quote'}</span>
                </button>

                <SafeActionLink
                  href={safeTarget}
                  label="Open planning page"
                  className={`inline-flex min-h-11 items-center gap-1.5 rounded text-sm font-semibold text-slate-800 underline decoration-slate-300 underline-offset-2 hover:text-slate-950 ${FOCUS_RING}`}
                />
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}

export function FinderRelatedPages({ pages }: { pages: VerticalPageDto[] }) {
  const safePages = pages
    .map((page) => ({ ...page, safeUrl: safeFinderHref(page.targetUrl) }))
    .filter((page): page is VerticalPageDto & { safeUrl: string } => Boolean(page.safeUrl));

  if (safePages.length === 0) return null;

  return (
    <section aria-labelledby="related-pages-title" className="space-y-3 border-t border-slate-200 pt-6">
      <h2 id="related-pages-title" className="font-poppins text-lg font-bold tracking-tight text-slate-900">
        Relevant planning guides &amp; hubs
      </h2>
      <ul className="flex flex-wrap gap-2.5">
        {safePages.map((page) => {
          const external = isExternalFinderHref(page.safeUrl);
          const content = (
            <>
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-amber-50 text-slate-700">
                <BookOpen aria-hidden="true" className="h-4 w-4" />
              </span>
              <span className="min-w-0 flex-1 break-words text-sm font-semibold leading-snug text-slate-800 group-hover:text-slate-950">
                {page.title}
              </span>
              <ArrowRight aria-hidden="true" className="h-4 w-4 shrink-0 text-slate-500 group-hover:text-slate-900" />
            </>
          );

          return (
            <li key={page.safeUrl} className="w-full min-w-0 sm:w-64">
              {external ? (
                <a
                  href={page.safeUrl}
                  rel="noopener noreferrer"
                  className={`group flex h-full min-h-14 items-center gap-3 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 transition-colors hover:border-slate-400 hover:bg-slate-50 ${FOCUS_RING}`}
                >
                  {content}
                </a>
              ) : (
                <Link
                  to={page.safeUrl}
                  className={`group flex h-full min-h-14 items-center gap-3 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 transition-colors hover:border-slate-400 hover:bg-slate-50 ${FOCUS_RING}`}
                >
                  {content}
                </Link>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export function FinderComplementaryExtras({ items }: { items: ComplementarySolutionDto[] }) {
  if (items.length === 0) return null;

  return (
    <section aria-labelledby="optional-extras-title" className="space-y-4 border-t border-slate-200 pt-6">
      <div className="flex flex-col justify-between gap-2 border-b border-slate-100 pb-3 sm:flex-row sm:items-end">
        <div>
          <h2 id="optional-extras-title" className="font-poppins text-xl font-bold text-slate-900 sm:text-2xl">
            Optional extras &amp; adjacent infrastructure
          </h2>
          <p className="mt-0.5 text-xs text-slate-600 sm:text-sm">
            Additional campus facilities you can explore alongside your main search.
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600">
          <Layers aria-hidden="true" className="h-3.5 w-3.5" />
          Optional campus additions
        </span>
      </div>

      <div className="grid w-full grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
        {items.map((comp) => {
          const safeTarget = safeFinderHref(comp.targetUrl);
          return (
            <article
              key={comp.cardSlug}
              className="group flex flex-col justify-between overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs transition-shadow hover:shadow-md"
            >
              <div>
                <div className="relative h-44 overflow-hidden bg-slate-100">
                  <MediaImage
                    src={comp.imageUrl || undefined}
                    alt={comp.title}
                    className="absolute inset-0 h-full w-full object-cover"
                    fallbackNode={
                      <div className="flex h-full w-full items-center justify-center bg-slate-100 text-slate-400">
                        <Building2 aria-hidden="true" className="h-10 w-10" />
                      </div>
                    }
                  />
                  <div className="absolute left-3 top-3 z-10">
                    <span className="rounded-md bg-slate-900/90 px-2.5 py-1 font-mono text-[10px] font-bold uppercase tracking-wider text-white shadow-xs">
                      {comp.badge || 'Optional extra'}
                    </span>
                  </div>
                </div>

                <div className="space-y-1.5 p-5">
                  <h3 className="font-poppins text-base font-bold leading-snug text-slate-900 sm:text-lg">
                    {comp.title}
                  </h3>
                  {comp.description && (
                    <p className="line-clamp-3 text-xs leading-relaxed text-slate-600 sm:text-sm">
                      {comp.description}
                    </p>
                  )}
                </div>
              </div>

              {safeTarget && (
                <div className="border-t border-slate-100 bg-slate-50/70 px-5 py-3">
                  <SafeActionLink
                    href={safeTarget}
                    label="Explore hub"
                    className={`inline-flex min-h-11 items-center gap-1.5 text-xs font-bold text-slate-800 hover:text-slate-950 ${FOCUS_RING}`}
                  />
                </div>
              )}
            </article>
          );
        })}
      </div>
    </section>
  );
}

export function FinderCaseStudies({
  caseStudies,
  resolveHref = (cs) => safeCaseStudyPath(cs.slug),
}: {
  caseStudies: ProposalCaseStudyDto[];
  resolveHref?: (cs: ProposalCaseStudyDto) => string | undefined;
}) {
  if (caseStudies.length === 0) return null;

  return (
    <section aria-labelledby="case-studies-title" className="space-y-4 border-t border-slate-200 pt-6">
      <div>
        <h2 id="case-studies-title" className="font-poppins text-xl font-bold text-slate-900 sm:text-2xl">
          Relevant projects &amp; references
        </h2>
        <p className="mt-0.5 text-xs text-slate-600 sm:text-sm">
          Delivered campus references and architectural concepts.
        </p>
      </div>

      <div className="grid w-full grid-cols-1 gap-5 md:grid-cols-3">
        {caseStudies.map((cs, index) => {
          const isCompleted = cs.badge === 'COMPLETED PROJECT' || index === 0;
          const href = resolveHref(cs);

          return (
            <article
              key={cs.slug}
              className="flex flex-col justify-between space-y-3 overflow-hidden rounded-xl border border-slate-200 bg-white p-5 shadow-xs transition-shadow hover:shadow-md"
            >
              {cs.imageUrl && (
                <div className="aspect-[16/10] overflow-hidden rounded-lg bg-slate-100">
                  <MediaImage src={cs.imageUrl} alt={cs.title} className="h-full w-full object-cover" />
                </div>
              )}
              <div className="space-y-2">
                <span
                  className={`inline-block rounded px-2.5 py-1 font-mono text-[10px] font-bold uppercase tracking-wider ${
                    isCompleted
                      ? 'border border-emerald-200 bg-emerald-50 text-emerald-800'
                      : 'border border-indigo-200 bg-indigo-50 text-indigo-800'
                  }`}
                >
                  {isCompleted ? 'COMPLETED PROJECT' : 'CONCEPTUAL DESIGN'}
                </span>
                <h3 className="font-poppins text-base font-bold leading-snug text-slate-900">{cs.title}</h3>
                {cs.description && (
                  <p className="line-clamp-2 text-xs leading-relaxed text-slate-600">{cs.description}</p>
                )}
              </div>

              {href && (
                <div className="border-t border-slate-100 pt-2">
                  <SafeActionLink
                    href={href}
                    label={isCompleted ? 'View case study' : 'View design concept'}
                    className={`inline-flex min-h-11 items-center gap-1.5 text-xs font-bold text-slate-800 hover:text-slate-950 ${FOCUS_RING}`}
                  />
                </div>
              )}
            </article>
          );
        })}
      </div>
    </section>
  );
}
