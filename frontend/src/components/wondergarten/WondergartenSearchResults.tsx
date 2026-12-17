import { useId, type ReactNode } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Check,
  Compass,
  HelpCircle,
  RefreshCw,
  Sparkles,
} from 'lucide-react';
import type {
  CatalogProductRecommendationDto,
  ComplementarySolutionDto,
  CuratedSolutionDto,
  FinderReply,
  ProposalCaseStudyDto,
  VerticalPageDto,
} from '../../../../backend/src/services/solutions-finder/types/solutions-search.types';
import { ActionButton, WondergartenLink } from './WondergartenActions';
import { WondergartenMedia } from './WondergartenMedia';
import {
  dedupeVerticalPages,
  formatInrPrice,
  resolveFinderCaseStudyHref,
  resolveFinderProductHref,
  sanitizeFinderHref,
} from './finderHelpers';

export interface SearchResultLinkProps {
  href: string;
  className?: string;
  ariaLabel?: string;
  children: ReactNode;
}

export interface WondergartenSearchResultsProps {
  reply: FinderReply;
  publishedPaths?: ReadonlySet<string>;
  isRefining?: boolean;
  isRetryingCatalog?: boolean;
  loadMoreStatus?: 'idle' | 'loading' | 'failed' | 'expired';
  onSelectFollowUp: (prompt: string) => void;
  onRetryCatalog?: () => void;
  onLoadMoreProducts?: () => void;
  onRefreshExpiredSearch?: () => void;
  renderProductWishlist?: (product: CatalogProductRecommendationDto) => ReactNode;
  renderLink?: (props: SearchResultLinkProps) => ReactNode;
  summaryActions?: ReactNode;
  contactFallbackAction?: { label: string; href: string };
}

const numberFormatter = new Intl.NumberFormat('en-IN');

function DefaultSearchLink({ href, className, ariaLabel, children }: SearchResultLinkProps) {
  return (
    <WondergartenLink href={href} openInNewTab={false} className={className} aria-label={ariaLabel}>
      {children}
    </WondergartenLink>
  );
}

interface ProductGridSectionProps {
  headingId: string;
  title: string;
  subtitle?: string;
  statusText?: string;
  products: readonly CatalogProductRecommendationDto[];
  isOptional?: boolean;
  renderLink: (props: SearchResultLinkProps) => ReactNode;
  renderProductWishlist?: (product: CatalogProductRecommendationDto) => ReactNode;
  footerSlot?: ReactNode;
}

function ProductGridSection({
  headingId,
  title,
  subtitle,
  statusText,
  products,
  isOptional = false,
  renderLink,
  renderProductWishlist,
  footerSlot,
}: ProductGridSectionProps) {
  return (
    <section
      aria-labelledby={headingId}
      className={isOptional ? 'wg-search-section wg-search-section--extras' : 'wg-search-section'}
    >
      <div className="wg-search-section-header">
        <div>
          <h2 id={headingId} className="wg-search-section-title">
            {title}
          </h2>
          {subtitle && <p className="wg-search-section-sub">{subtitle}</p>}
        </div>
        {statusText && (
          <p role="status" className="wg-search-section-count">
            {statusText}
          </p>
        )}
      </div>

      {products.length > 0 && (
        <ul className="wg-search-product-grid">
          {products.map((product) => {
            const productHref = resolveFinderProductHref(product.slug);
            const priceLabel = formatInrPrice(product.price);

            return (
              <li key={product.id} className="wg-search-product-item">
                <article className="wg-search-product-card">
                  <div className="wg-search-product-media">
                    {renderProductWishlist?.(product)}
                    <WondergartenMedia
                      src={product.imageUrl || undefined}
                      alt={product.name}
                      frame="plain"
                      aspect="card"
                    />
                  </div>

                  <div className="wg-search-product-body">
                    <h3 className="wg-search-product-title">
                      {productHref
                        ? renderLink({
                            href: productHref,
                            className: 'wg-search-product-title-link',
                            children: product.name,
                          })
                        : product.name}
                    </h3>

                    {product.reason?.trim() && (
                      <p className="wg-search-product-reason">{product.reason.trim()}</p>
                    )}

                    <div className="wg-search-product-footer">
                      {priceLabel ? (
                        <span className="wg-search-product-price">{priceLabel}</span>
                      ) : (
                        <span className="wg-search-product-quote">Quote on request</span>
                      )}

                      {productHref &&
                        renderLink({
                          href: productHref,
                          className: 'wg-search-detail-link',
                          ariaLabel: `View details for ${product.name}`,
                          children: (
                            <>
                              <span>View details</span>
                              <ArrowRight size={14} aria-hidden="true" />
                            </>
                          ),
                        })}
                    </div>
                  </div>
                </article>
              </li>
            );
          })}
        </ul>
      )}

      {footerSlot}
    </section>
  );
}

interface SolutionsSectionProps {
  headingId: string;
  title: string;
  subtitle?: string;
  solutions: readonly CuratedSolutionDto[];
  publishedPaths?: ReadonlySet<string>;
  renderLink: (props: SearchResultLinkProps) => ReactNode;
}

function SolutionsSection({
  headingId,
  title,
  subtitle,
  solutions,
  publishedPaths,
  renderLink,
}: SolutionsSectionProps) {
  if (solutions.length === 0) {
    return null;
  }

  return (
    <section aria-labelledby={headingId} className="wg-search-section">
      <div className="wg-search-section-header">
        <div>
          <h2 id={headingId} className="wg-search-section-title">
            {title}
          </h2>
          {subtitle && <p className="wg-search-section-sub">{subtitle}</p>}
        </div>
        <p className="wg-search-section-count">
          {solutions.length} {solutions.length === 1 ? 'option' : 'options'}
        </p>
      </div>

      <ul className="wg-search-cards-grid">
        {solutions.map((solution) => {
          const href = sanitizeFinderHref(solution.targetUrl, publishedPaths);
          return (
            <li key={solution.cardSlug} className="wg-search-solution-card">
              {solution.imageUrl && (
                <WondergartenMedia
                  src={solution.imageUrl}
                  alt={solution.title}
                  frame="plain"
                  aspect="landscape"
                />
              )}
              <div className="wg-search-solution-body">
                {solution.badge && (
                  <span className="wg-tone-badge wg-tone-badge--sky">{solution.badge}</span>
                )}
                <h3 className="wg-search-product-title">{solution.title}</h3>
                {solution.summary && <p className="wg-search-section-sub">{solution.summary}</p>}
                {solution.whyRelevant && (
                  <p className="wg-search-product-reason">{solution.whyRelevant}</p>
                )}
                {solution.inclusions.length > 0 && (
                  <ul className="wg-search-inclusions" aria-label={`Inclusions for ${solution.title}`}>
                    {solution.inclusions.slice(0, 3).map((item) => (
                      <li key={item}>
                        <Check size={14} aria-hidden="true" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                )}
                {href && (
                  <div className="wg-search-product-footer">
                    {renderLink({
                      href,
                      className: 'wg-search-detail-link',
                      ariaLabel: `Explore ${solution.title}`,
                      children: (
                        <>
                          <span>Explore concept</span>
                          <ArrowRight size={14} aria-hidden="true" />
                        </>
                      ),
                    })}
                  </div>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export function WondergartenSearchResults({
  reply,
  publishedPaths,
  isRefining = false,
  isRetryingCatalog = false,
  loadMoreStatus = 'idle',
  onSelectFollowUp,
  onRetryCatalog,
  onLoadMoreProducts,
  onRefreshExpiredSearch,
  renderProductWishlist,
  renderLink = DefaultSearchLink,
  summaryActions,
  contactFallbackAction,
}: WondergartenSearchResultsProps) {
  const summaryHeadingId = useId();
  const directMatchesHeadingId = useId();
  const optionalExtrasHeadingId = useId();
  const solutionsHeadingId = useId();
  const alternativesHeadingId = useId();
  const planningHeadingId = useId();
  const caseStudiesHeadingId = useId();
  const refinementsHeadingId = useId();

  const { requirementSummary, productRecommendations } = reply;
  const clarification = reply.clarification?.trim() ?? '';
  const catalogUnavailable = productRecommendations.status === 'unavailable';
  const isPrimaryProducts = productRecommendations.placement === 'primary';
  const matches = productRecommendations.matches;
  const related = productRecommendations.related;
  const totalMatches = Math.max(matches.length, productRecommendations.totalMatches);
  const canLoadMore =
    !catalogUnavailable &&
    Boolean(productRecommendations.hasMore && productRecommendations.continuationToken);

  const curatedSolutions = reply.curatedSolutions ?? [];
  const planningSolutions = reply.planningSolutions ?? [];
  const complementaryInfra: readonly ComplementarySolutionDto[] = reply.complementaryInfra ?? [];
  const caseStudies: readonly ProposalCaseStudyDto[] = reply.caseStudies ?? [];
  const followUps = (reply.followUps ?? []).map((item) => item.trim()).filter(Boolean);

  const planningAndVerticals: VerticalPageDto[] = [
    ...planningSolutions
      .map((item) => {
        const cleanHref = sanitizeFinderHref(item.targetUrl, publishedPaths);
        return cleanHref
          ? {
              title: item.title,
              targetUrl: cleanHref,
              summary: item.summary || item.whyRelevant,
              imageUrl: item.imageUrl,
            }
          : null;
      })
      .filter((item): item is NonNullable<typeof item> => item !== null),
    ...dedupeVerticalPages(
      reply.verticalPages,
      [
        ...curatedSolutions.map((item) => item.targetUrl),
        ...planningSolutions.map((item) => item.targetUrl),
        ...complementaryInfra.map((item) => item.targetUrl),
      ],
      publishedPaths
    ),
  ];

  const validComplementary = complementaryInfra.filter((item) =>
    Boolean(sanitizeFinderHref(item.targetUrl, publishedPaths))
  );
  const validCaseStudies = caseStudies.filter((item) =>
    Boolean(resolveFinderCaseStudyHref(item.slug, publishedPaths))
  );

  const summaryTags = [...new Set([...(requirementSummary.userTags ?? []), ...(requirementSummary.scopeTags ?? [])])]
    .map((tag) => tag.trim())
    .filter(Boolean);

  const directStatusLabel = catalogUnavailable
    ? isRetryingCatalog
      ? 'Checking catalogue…'
      : 'Catalogue unavailable'
    : matches.length < totalMatches
      ? `Showing ${numberFormatter.format(matches.length)} of ${numberFormatter.format(totalMatches)} matches`
      : `${numberFormatter.format(totalMatches)} ${totalMatches === 1 ? 'match' : 'matches'}`;

  const directMatchesBlock = (
    <>
      {catalogUnavailable ? (
        <section aria-labelledby={directMatchesHeadingId} className="wg-search-section">
          <div className="wg-search-section-header">
            <h2 id={directMatchesHeadingId} className="wg-search-section-title">
              Direct product matches
            </h2>
            <p role="status" className="wg-search-section-count">
              {directStatusLabel}
            </p>
          </div>
          <div className="wg-search-notice wg-search-notice--warning" role="status">
            <p className="wg-search-notice-title">
              <AlertTriangle size={18} aria-hidden="true" />
              <span>Catalogue lookup is temporarily unavailable</span>
            </p>
            <p className="wg-search-notice-copy">
              We cannot verify live product records right now. Planning resources remain available
              below, or you can retry the catalogue check or contact our specialists directly.
            </p>
            <div className="wg-search-summary-actions">
              {onRetryCatalog && (
                <ActionButton
                  variant="navy"
                  size="sm"
                  onClick={onRetryCatalog}
                  disabled={isRetryingCatalog || isRefining}
                  icon={<RefreshCw size={15} />}
                >
                  {isRetryingCatalog ? 'Retrying…' : 'Retry product search'}
                </ActionButton>
              )}
              {contactFallbackAction && (
                <ActionButton
                  variant="yellow"
                  size="sm"
                  href={contactFallbackAction.href}
                  openInNewTab={false}
                >
                  {contactFallbackAction.label}
                </ActionButton>
              )}
            </div>
          </div>
        </section>
      ) : matches.length > 0 ? (
        <ProductGridSection
          headingId={directMatchesHeadingId}
          title={isPrimaryProducts ? 'Direct matches' : 'Matching furniture & equipment'}
          statusText={directStatusLabel}
          products={matches}
          renderLink={renderLink}
          renderProductWishlist={renderProductWishlist}
          footerSlot={
            canLoadMore && (
              <div className="wg-search-load-more">
                {loadMoreStatus === 'failed' && (
                  <p role="alert" className="wg-search-alert-inline">
                    More matches could not be loaded. Please try again.
                  </p>
                )}
                {loadMoreStatus === 'expired' ? (
                  <div className="wg-search-load-more">
                    <p role="alert" className="wg-search-alert-inline">
                      These search results expired. Refresh to continue browsing.
                    </p>
                    {onRefreshExpiredSearch && (
                      <ActionButton
                        variant="outline"
                        size="sm"
                        onClick={onRefreshExpiredSearch}
                        disabled={isRefining}
                      >
                        Run search again
                      </ActionButton>
                    )}
                  </div>
                ) : (
                  onLoadMoreProducts && (
                    <ActionButton
                      variant="outline"
                      onClick={onLoadMoreProducts}
                      disabled={loadMoreStatus === 'loading' || isRefining}
                    >
                      {loadMoreStatus === 'loading'
                        ? 'Loading more matches…'
                        : `Load more matches (${numberFormatter.format(matches.length)} of ${numberFormatter.format(totalMatches)})`}
                    </ActionButton>
                  )
                )}
              </div>
            )
          }
        />
      ) : clarification ? null : (
        <section aria-labelledby={directMatchesHeadingId} className="wg-search-section">
          <div className="wg-search-section-header">
            <h2 id={directMatchesHeadingId} className="wg-search-section-title">
              Direct matches
            </h2>
            <p role="status" className="wg-search-section-count">
              0 direct matches
            </p>
          </div>
          <div className="wg-state-box">
            <p className="wg-state-title">No direct catalogue items matched this description.</p>
            <p className="wg-state-copy">
              {related.length > 0 || planningAndVerticals.length > 0 || curatedSolutions.length > 0
                ? 'Explore related extras and planning concepts below, refine your message, or connect with our specialists.'
                : 'Try broadening your requirements, adjusting age group or quantity, or starting a fresh search.'}
            </p>
          </div>
        </section>
      )}

      {!catalogUnavailable && related.length > 0 && (
        <ProductGridSection
          headingId={optionalExtrasHeadingId}
          title="Optional extras & complementary items"
          subtitle="Additional items that pair well with your search, listed separately from direct matches."
          statusText={`${numberFormatter.format(related.length)} ${related.length === 1 ? 'extra' : 'extras'}`}
          products={related}
          isOptional
          renderLink={renderLink}
          renderProductWishlist={renderProductWishlist}
        />
      )}
    </>
  );

  const conceptsBlock = (
    <SolutionsSection
      headingId={solutionsHeadingId}
      title={
        matches.length === 0
          ? 'Alternatives to explore'
          : isPrimaryProducts
            ? 'Alternative space & setup concepts'
            : 'Recommended space concepts'
      }
      subtitle={
        matches.length === 0
          ? 'Shown separately from optional extras, with reasons why each alternative may fit.'
          : reply.crossCategoryMatch
            ? 'Shown across closely related Wondergarten planning areas based on your description.'
            : undefined
      }
      solutions={curatedSolutions}
      publishedPaths={publishedPaths}
      renderLink={renderLink}
    />
  );

  return (
    <div className="wg-search-results-stack">
      <section aria-labelledby={summaryHeadingId} className="wg-search-summary-card">
        <div className="wg-search-summary-head">
          <div className="wg-search-summary-copy">
            {(requirementSummary.categoryLabel || requirementSummary.institutionLabel) && (
              <p className="wg-eyebrow">
                <Sparkles size={14} aria-hidden="true" />
                <span>
                  {[requirementSummary.institutionLabel, requirementSummary.categoryLabel]
                    .filter(Boolean)
                    .join(' · ')}
                </span>
              </p>
            )}
            <h2 id={summaryHeadingId} className="wg-search-summary-title">
              {requirementSummary.headline?.trim() || 'Wondergarten Recommendations'}
            </h2>
            <p className="wg-search-summary-narrative">
              {requirementSummary.narrative?.trim() || requirementSummary.intentSummary}
            </p>
          </div>

          {summaryActions && <div className="wg-search-summary-actions">{summaryActions}</div>}
        </div>

        {(productRecommendations.requestedQuantity != null ||
          productRecommendations.requestedCapacity != null ||
          requirementSummary.subcategoryLabel ||
          summaryTags.length > 0) && (
          <>
            <dl className="wg-search-meta-list">
              {productRecommendations.requestedQuantity != null && (
                <div className="wg-search-meta-item">
                  <dt>Active quantity:</dt>
                  <dd>{numberFormatter.format(productRecommendations.requestedQuantity)}</dd>
                </div>
              )}
              {productRecommendations.requestedCapacity != null && (
                <div className="wg-search-meta-item">
                  <dt>Capacity:</dt>
                  <dd>{numberFormatter.format(productRecommendations.requestedCapacity)} learners</dd>
                </div>
              )}
              {requirementSummary.subcategoryLabel && (
                <div className="wg-search-meta-item">
                  <dt>Focus:</dt>
                  <dd>{requirementSummary.subcategoryLabel}</dd>
                </div>
              )}
            </dl>
            {summaryTags.length > 0 && (
              <ul className="wg-search-tag-list" aria-label="Matched requirements">
                {summaryTags.map((tag) => (
                  <li key={tag} className="wg-search-tag-pill">
                    {tag}
                  </li>
                ))}
              </ul>
            )}
          </>
        )}

        {reply.crossCategoryMatch && (
          <div className="wg-search-notice" role="status">
            <p className="wg-search-notice-copy">
              We broadened this search across related Wondergarten spaces so you see relevant early-years options.
            </p>
          </div>
        )}
      </section>

      {clarification && (
        <section className="wg-search-notice" aria-label="Clarifying question">
          <p className="wg-search-notice-title">
            <HelpCircle size={18} aria-hidden="true" />
            <span>Quick question to narrow this down</span>
          </p>
          <p className="wg-search-notice-copy">{clarification}</p>
        </section>
      )}

      {followUps.length > 0 && (
        <section aria-labelledby={refinementsHeadingId} className="wg-search-prompt-row">
          <span id={refinementsHeadingId} className="wg-search-prompt-label">
            Suggested refinements:
          </span>
          {followUps.map((prompt) => (
            <button
              key={prompt}
              type="button"
              className="wg-search-chip"
              onClick={() => onSelectFollowUp(prompt)}
            >
              {prompt}
            </button>
          ))}
        </section>
      )}

      {isPrimaryProducts ? (
        <>
          {directMatchesBlock}
          {conceptsBlock}
        </>
      ) : (
        <>
          {conceptsBlock}
          {directMatchesBlock}
        </>
      )}

      {planningAndVerticals.length > 0 && (
        <section aria-labelledby={planningHeadingId} className="wg-search-section">
          <div className="wg-search-section-header">
            <h2 id={planningHeadingId} className="wg-search-section-title">
              Relevant planning guides & pages
            </h2>
          </div>
          <ul className="wg-search-links-grid">
            {planningAndVerticals.map((page) => (
              <li key={page.targetUrl}>
                {renderLink({
                  href: page.targetUrl,
                  className: 'wg-search-quick-card',
                  children: (
                    <>
                      <span>
                        <span className="wg-search-quick-title">{page.title}</span>
                        {page.summary && (
                          <span className="wg-search-quick-desc">{page.summary}</span>
                        )}
                      </span>
                      <ArrowRight size={16} aria-hidden="true" />
                    </>
                  ),
                })}
              </li>
            ))}
          </ul>
        </section>
      )}

      {validComplementary.length > 0 && (
        <section aria-labelledby={alternativesHeadingId} className="wg-search-section">
          <div className="wg-search-section-header">
            <div>
              <h2 id={alternativesHeadingId} className="wg-search-section-title">
                Complementary areas & alternatives
              </h2>
              <p className="wg-search-section-sub">
                Adjacent early-years zones that support a cohesive campus setup.
              </p>
            </div>
          </div>
          <ul className="wg-search-links-grid">
            {validComplementary.map((item) => {
              const href = sanitizeFinderHref(item.targetUrl, publishedPaths);
              if (!href) return null;
              return (
                <li key={item.cardSlug}>
                  {renderLink({
                    href,
                    className: 'wg-search-quick-card',
                    children: (
                      <>
                        <span>
                          <span className="wg-search-quick-title">{item.title}</span>
                          {item.description && (
                            <span className="wg-search-quick-desc">{item.description}</span>
                          )}
                        </span>
                        <Compass size={16} aria-hidden="true" />
                      </>
                    ),
                  })}
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {validCaseStudies.length > 0 && (
        <section aria-labelledby={caseStudiesHeadingId} className="wg-search-section">
          <div className="wg-search-section-header">
            <h2 id={caseStudiesHeadingId} className="wg-search-section-title">
              Relevant preschool projects
            </h2>
          </div>
          <ul className="wg-search-links-grid">
            {validCaseStudies.map((cs) => {
              const href = resolveFinderCaseStudyHref(cs.slug, publishedPaths);
              if (!href) return null;
              return (
                <li key={cs.slug}>
                  {renderLink({
                    href,
                    className: 'wg-search-quick-card',
                    children: (
                      <>
                        <span>
                          <span className="wg-search-quick-title">{cs.title}</span>
                          {cs.description && (
                            <span className="wg-search-quick-desc">{cs.description}</span>
                          )}
                        </span>
                        <ArrowRight size={16} aria-hidden="true" />
                      </>
                    ),
                  })}
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </div>
  );
}

export default WondergartenSearchResults;
