import { useCallback, useEffect, useId, useMemo, useRef, useState, type FormEvent } from 'react';
import { useInRouterContext, useLocation, useNavigate } from 'react-router-dom';
import { ArrowRight, RotateCcw, Search, Sparkles } from 'lucide-react';
import {
  findSolutions,
  loadMoreProducts,
  refineSearch,
  type FinderQuery,
  type FinderReply,
} from '@/api/finder';
import { Seo } from '@/components/seo/Seo';
import { useWondergartenNavigation } from '@/hooks/useWondergartenNavigation';
import { ProductHeart } from './WondergartenAccount';
import { ActionButton, CtaBanner, WondergartenLink } from './WondergartenActions';
import { readWgSearchRouteStateQuery, clearWgSearchRouteState } from './headerRouteUtils';
import { SectionBand, SectionHeading, WondergartenShell } from './WondergartenLayout';
import { WondergartenErrorState, WondergartenLoadingState } from './WondergartenStates';
import { WondergartenSearchResults } from './WondergartenSearchResults';
import {
  WG_EXAMPLE_REFINEMENTS,
  WG_STARTER_PROMPTS,
  getHttpStatusCode,
  getPublishedQuickLinks,
  isRequestAbortError,
  mergeProductRecommendations,
  resolveLocalWondergartenAction,
} from './finderHelpers';
import './search.css';

export interface WondergartenSearchPageProps {
  publishedPaths?: ReadonlySet<string>;
}

interface SearchConversationState {
  turns: string[];
  activeQuery: FinderQuery | null;
  reply: FinderReply | null;
  loading: boolean;
  error: string | null;
  loadMoreStatus: 'idle' | 'loading' | 'failed' | 'expired';
  isRetryingCatalog: boolean;
}

interface SearchFilters {
  institution?: string;
  category?: string;
  subcategory?: string;
}

interface SearchEntrySnapshot {
  query: string;
  filters: SearchFilters;
  cleanSearch: string;
  nextState: unknown;
  needsLocationUpdate: boolean;
}

function emptySession(): SearchConversationState {
  return {
    turns: [],
    activeQuery: null,
    reply: null,
    loading: false,
    error: null,
    loadMoreStatus: 'idle',
    isRetryingCatalog: false,
  };
}

function normalizeFilterValue(raw: string | null, allowAllSentinel = true): string | undefined {
  const clean = (raw || '').trim().slice(0, 100);
  if (!clean) {
    return undefined;
  }
  if (allowAllSentinel && clean.toLowerCase() === 'all') {
    return undefined;
  }
  return clean;
}

function extractSearchEntry(state: unknown, search: string): SearchEntrySnapshot {
  const params = new URLSearchParams(search);
  const stateQuery = readWgSearchRouteStateQuery(state);
  const legacyQuery = ((params.get('q') || params.get('query') || '')).trim().slice(0, 300);
  const query = stateQuery || legacyQuery;

  const cleanParams = new URLSearchParams(params);
  const hadLegacyQueryParam = cleanParams.has('q') || cleanParams.has('query');
  cleanParams.delete('q');
  cleanParams.delete('query');
  const nextState = clearWgSearchRouteState(state);

  return {
    query,
    filters: {
      institution: normalizeFilterValue(params.get('institution')),
      category: normalizeFilterValue(params.get('category')),
      subcategory: normalizeFilterValue(params.get('subcategory'), false),
    },
    cleanSearch: cleanParams.toString(),
    nextState,
    needsLocationUpdate: hadLegacyQueryParam || nextState !== state,
  };
}

function buildFinderQuery(entry: SearchEntrySnapshot): FinderQuery {
  return {
    site: 'wondergarten',
    query: entry.query,
    ...(entry.filters.institution ? { institution: entry.filters.institution } : {}),
    ...(entry.filters.category ? { category: entry.filters.category } : {}),
    ...(entry.filters.subcategory ? { subcategory: entry.filters.subcategory } : {}),
  };
}

function WondergartenSearchPageImpl({
  publishedPaths: publishedPathsOverride,
  routeKey,
  routeSearch,
  routeState,
  replaceLocation,
}: WondergartenSearchPageProps & {
  routeKey: string;
  routeSearch: string;
  routeState: unknown;
  replaceLocation: (nextSearch: string, nextState: unknown) => void;
}) {
  const { publishedPaths: navPublishedPaths, isLoading: navLoading } = useWondergartenNavigation();
  const publishedPaths = publishedPathsOverride ?? (navLoading ? undefined : navPublishedPaths);

  const mainHeadingId = useId();
  const mainSearchInputId = useId();
  const refineInputId = useId();
  const quickLinksHeadingId = useId();

  const mainInputRef = useRef<HTMLInputElement>(null);
  const searchAbortRef = useRef<AbortController | null>(null);
  const loadMoreAbortRef = useRef<AbortController | null>(null);
  const catalogRetryAbortRef = useRef<AbortController | null>(null);
  const requestIdRef = useRef(0);
  const handledRouteKeyRef = useRef<string | null>(null);
  const mountedRef = useRef(false);

  const initialEntryRef = useRef<SearchEntrySnapshot | null>(null);
  if (initialEntryRef.current === null) {
    initialEntryRef.current = extractSearchEntry(routeState, routeSearch);
  }
  const initialEntry = initialEntryRef.current;

  const [freshInput, setFreshInput] = useState(initialEntry.query);
  const [refinementInput, setRefinementInput] = useState('');
  const [session, setSession] = useState<SearchConversationState>(() => {
    if (!initialEntry.query) {
      return emptySession();
    }
    return {
      turns: [initialEntry.query],
      activeQuery: buildFinderQuery(initialEntry),
      reply: null,
      loading: true,
      error: null,
      loadMoreStatus: 'idle',
      isRetryingCatalog: false,
    };
  });

  const abortAllRequests = useCallback(() => {
    searchAbortRef.current?.abort();
    searchAbortRef.current = null;
    loadMoreAbortRef.current?.abort();
    loadMoreAbortRef.current = null;
    catalogRetryAbortRef.current?.abort();
    catalogRetryAbortRef.current = null;
  }, []);

  const executeSearch = useCallback(
    async (nextQuery: FinderQuery, turns: string[], preserveReply: boolean) => {
      abortAllRequests();
      const controller = new AbortController();
      searchAbortRef.current = controller;
      const myRequestId = ++requestIdRef.current;

      setSession((prev) => ({
        turns,
        activeQuery: nextQuery,
        reply: preserveReply ? prev.reply : null,
        loading: true,
        error: null,
        loadMoreStatus: 'idle',
        isRetryingCatalog: false,
      }));

      try {
        const reply = await findSolutions(nextQuery, controller.signal);
        if (controller.signal.aborted || myRequestId !== requestIdRef.current) {
          return;
        }
        setSession({
          turns,
          activeQuery: nextQuery,
          reply,
          loading: false,
          error: null,
          loadMoreStatus: 'idle',
          isRetryingCatalog: false,
        });
      } catch (err) {
        if (controller.signal.aborted || isRequestAbortError(err) || myRequestId !== requestIdRef.current) {
          return;
        }
        setSession((prev) => ({
          turns,
          activeQuery: nextQuery,
          reply: preserveReply ? prev.reply : null,
          loading: false,
          error: 'Unable to complete your search right now. Please try again.',
          loadMoreStatus: 'idle',
          isRetryingCatalog: false,
        }));
      }
    },
    [abortAllRequests]
  );

  useEffect(() => {
    if (handledRouteKeyRef.current === routeKey) {
      return;
    }
    handledRouteKeyRef.current = routeKey;
    const entry = extractSearchEntry(routeState, routeSearch);
    if (entry.needsLocationUpdate) {
      replaceLocation(entry.cleanSearch, entry.nextState);
    }
    if (!entry.query) {
      return;
    }
    const nextQuery = buildFinderQuery(entry);
    setFreshInput(entry.query);
    setRefinementInput('');
    void executeSearch(nextQuery, [entry.query], false);
  }, [executeSearch, replaceLocation, routeKey, routeSearch, routeState]);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      queueMicrotask(() => {
        if (!mountedRef.current) {
          abortAllRequests();
        }
      });
    };
  }, [abortAllRequests]);

  const startFreshSearch = (rawText: string) => {
    const clean = rawText.trim().slice(0, 300);
    if (!clean) {
      mainInputRef.current?.focus();
      return;
    }
    setFreshInput(clean);
    setRefinementInput('');
    void executeSearch({ site: 'wondergarten', query: clean }, [clean], false);
  };

  const handleFreshSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    startFreshSearch(freshInput);
  };

  const runRefinement = (rawMessage: string) => {
    const clean = rawMessage.trim().slice(0, 300);
    if (!clean || session.loading) {
      return;
    }
    if (!session.activeQuery) {
      startFreshSearch(clean);
      return;
    }
    let nextQuery: FinderQuery;
    try {
      nextQuery = refineSearch(session.activeQuery, clean);
    } catch {
      return;
    }
    setRefinementInput('');
    const nextTurns = [...session.turns, nextQuery.query];
    void executeSearch(nextQuery, nextTurns, true);
  };

  const handleRefinementSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    runRefinement(refinementInput);
  };

  const handleStartOver = () => {
    abortAllRequests();
    requestIdRef.current += 1;
    setFreshInput('');
    setRefinementInput('');
    setSession(emptySession());
    mainInputRef.current?.focus();
  };

  const handleRetrySearch = () => {
    if (session.loading || !session.activeQuery) {
      return;
    }
    void executeSearch(
      session.activeQuery,
      session.turns.length > 0 ? session.turns : [session.activeQuery.query],
      Boolean(session.reply)
    );
  };

  const handleRetryCatalog = async () => {
    const targetReply = session.reply;
    const retryQuery = session.activeQuery;
    if (
      !retryQuery ||
      !targetReply ||
      targetReply.productRecommendations.status !== 'unavailable' ||
      session.loading ||
      session.isRetryingCatalog
    ) {
      return;
    }
    catalogRetryAbortRef.current?.abort();
    const controller = new AbortController();
    catalogRetryAbortRef.current = controller;
    const targetRequestId = requestIdRef.current;

    setSession((prev) =>
      prev.reply === targetReply ? { ...prev, isRetryingCatalog: true } : prev
    );
    try {
      const refreshed = await findSolutions(retryQuery, controller.signal);
      if (controller.signal.aborted || targetRequestId !== requestIdRef.current) {
        return;
      }
      setSession((prev) => {
        if (prev.reply !== targetReply) {
          return prev;
        }
        return {
          ...prev,
          isRetryingCatalog: false,
          reply: refreshed.productRecommendations.status === 'ready' ? refreshed : prev.reply,
        };
      });
    } catch (err) {
      if (controller.signal.aborted || isRequestAbortError(err) || targetRequestId !== requestIdRef.current) {
        return;
      }
      setSession((prev) =>
        prev.reply === targetReply ? { ...prev, isRetryingCatalog: false } : prev
      );
    } finally {
      if (catalogRetryAbortRef.current === controller) {
        catalogRetryAbortRef.current = null;
      }
    }
  };

  const handleLoadMoreProducts = async () => {
    const targetReply = session.reply;
    const rec = targetReply?.productRecommendations;
    if (
      !targetReply ||
      !rec ||
      rec.status === 'unavailable' ||
      !rec.hasMore ||
      !rec.continuationToken ||
      session.loading ||
      session.isRetryingCatalog ||
      session.loadMoreStatus === 'loading'
    ) {
      return;
    }

    loadMoreAbortRef.current?.abort();
    const controller = new AbortController();
    loadMoreAbortRef.current = controller;
    const token = rec.continuationToken;
    const offset = rec.matches.length;
    const targetRequestId = requestIdRef.current;

    setSession((prev) =>
      prev.reply === targetReply ? { ...prev, loadMoreStatus: 'loading' } : prev
    );
    try {
      const batch = await loadMoreProducts('wondergarten', token, offset, controller.signal);
      if (controller.signal.aborted || targetRequestId !== requestIdRef.current) {
        return;
      }
      setSession((prev) => {
        if (prev.reply !== targetReply) {
          return prev;
        }
        return {
          ...prev,
          loadMoreStatus: 'idle',
          reply: {
            ...prev.reply,
            productRecommendations: mergeProductRecommendations(
              prev.reply.productRecommendations,
              batch
            ),
          },
        };
      });
    } catch (err) {
      if (controller.signal.aborted || isRequestAbortError(err) || targetRequestId !== requestIdRef.current) {
        return;
      }
      const status = getHttpStatusCode(err);
      setSession((prev) => {
        if (prev.reply !== targetReply) {
          return prev;
        }
        return {
          ...prev,
          loadMoreStatus: status === 410 ? 'expired' : 'failed',
        };
      });
    } finally {
      if (loadMoreAbortRef.current === controller) {
        loadMoreAbortRef.current = null;
      }
    }
  };

  const quickLinks = useMemo(() => getPublishedQuickLinks(publishedPaths), [publishedPaths]);
  const plannerAction = useMemo(
    () => resolveLocalWondergartenAction('planner', publishedPaths),
    [publishedPaths]
  );
  const contactAction = useMemo(
    () => resolveLocalWondergartenAction('contact', publishedPaths),
    [publishedPaths]
  );

  const hasConversation =
    session.turns.length > 0 || session.loading || Boolean(session.reply || session.error);
  const pageTitle = session.activeQuery?.query
    ? `Search: ${session.activeQuery.query} | Wondergarten`
    : 'Search Wondergarten';

  return (
    <WondergartenShell as="div" className="wg-search-page">
      <Seo
        site="wondergarten"
        title={pageTitle}
        description="Search Wondergarten early-years spaces, birchwood furniture, sensory zones, and turnkey planning solutions."
        path="/find-solutions"
        noindex
      />

      <SectionBand surface="warm" spacing="compact" decorativeShape="sky-cloud">
        <div className="wg-search-hero">
          <div className="wg-search-hero-head">
            <SectionHeading
              as="h1"
              id={mainHeadingId}
              eyebrow="Wondergarten Finder"
              showEyebrowLine
              title="Find Spaces & Furniture."
              accentWord="Furniture"
              subtitle="Describe the rooms, furniture quantities, or early-years age groups you are planning, then refine conversationally."
            />
          </div>

          <search aria-label="Search Wondergarten solutions">
            <form className="wg-search-box" onSubmit={handleFreshSubmit}>
              <div>
                <label htmlFor={mainSearchInputId} className="wg-search-field-label">
                  Describe what your kindergarten needs
                </label>
                <div className="wg-search-input-bar">
                  <div className="wg-search-input-control">
                    <Search size={18} className="wg-search-leading-icon" aria-hidden="true" />
                    <input
                      ref={mainInputRef}
                      id={mainSearchInputId}
                      type="search"
                      name="q"
                      maxLength={300}
                      enterKeyHint="search"
                      autoComplete="off"
                      autoCorrect="off"
                      autoCapitalize="none"
                      spellCheck={false}
                      value={freshInput}
                      onChange={(event) => setFreshInput(event.target.value)}
                      placeholder="Try: 20 chairs for nursery, or sensory play corner"
                      className="wg-search-main-input"
                    />
                  </div>
                  <ActionButton type="submit" variant="yellow" className="wg-search-submit-btn">
                    Search
                  </ActionButton>
                  {hasConversation && (
                    <ActionButton
                      variant="outline"
                      onClick={handleStartOver}
                      icon={<RotateCcw size={16} />}
                    >
                      Start over
                    </ActionButton>
                  )}
                </div>
              </div>

              {!hasConversation && (
                <div className="wg-search-prompt-row">
                  <span className="wg-search-prompt-label">Try an example:</span>
                  {WG_STARTER_PROMPTS.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      className="wg-search-chip"
                      onClick={() => startFreshSearch(prompt)}
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              )}
            </form>
          </search>
        </div>
      </SectionBand>

      {hasConversation && (
        <SectionBand surface="canvas" spacing="compact">
          <div className="wg-search-results-stack">
            {session.turns.length > 0 && (
              <div className="wg-search-thread-card" aria-label="Search conversation">
                <div className="wg-search-thread-top">
                  <ol className="wg-search-turns" aria-label="Search steps">
                    {session.turns.map((turn, index) => {
                      const isCurrent = index === session.turns.length - 1;
                      return (
                        <li
                          key={`${index}-${turn}`}
                          className={
                            isCurrent
                              ? 'wg-search-turn-pill wg-search-turn-pill--current'
                              : 'wg-search-turn-pill'
                          }
                        >
                          <span>{index === 0 ? `Request: ${turn}` : `Refined: ${turn}`}</span>
                        </li>
                      );
                    })}
                  </ol>

                  {session.loading && session.reply && (
                    <p role="status" className="wg-search-updating-status">
                      Updating recommendations…
                    </p>
                  )}
                </div>

                {session.activeQuery && (
                  <form className="wg-search-refine-form" onSubmit={handleRefinementSubmit}>
                    <label htmlFor={refineInputId} className="wg-search-field-label">
                      Refine your current results
                    </label>
                    <div className="wg-search-refine-row">
                      <input
                        id={refineInputId}
                        type="search"
                        name="refinement"
                        maxLength={300}
                        enterKeyHint="search"
                        autoComplete="off"
                        autoCorrect="off"
                        autoCapitalize="none"
                        spellCheck={false}
                        value={refinementInput}
                        onChange={(event) => setRefinementInput(event.target.value)}
                        placeholder={`e.g. ${WG_EXAMPLE_REFINEMENTS[0].toLowerCase()}`}
                        className="wg-search-refine-input"
                      />
                      <ActionButton type="submit" variant="navy" disabled={session.loading}>
                        Update search
                      </ActionButton>
                    </div>
                  </form>
                )}
              </div>
            )}

            {session.loading && !session.reply && (
              <WondergartenLoadingState
                count={4}
                statusLabel="Searching Wondergarten solutions and furniture…"
              />
            )}

            {session.error && !session.loading && (
              <WondergartenErrorState
                title="Unable to complete your search right now."
                message={session.error}
                onRetry={handleRetrySearch}
                retryLabel="Retry Search"
                fallbackAction={contactAction}
              />
            )}

            {session.reply && (
              <WondergartenSearchResults
                reply={session.reply}
                publishedPaths={publishedPaths}
                isRefining={session.loading}
                isRetryingCatalog={session.isRetryingCatalog}
                loadMoreStatus={session.loadMoreStatus}
                onSelectFollowUp={runRefinement}
                onRetryCatalog={handleRetryCatalog}
                onLoadMoreProducts={handleLoadMoreProducts}
                onRefreshExpiredSearch={handleRetrySearch}
                contactFallbackAction={contactAction}
                renderProductWishlist={(product) => (
                  <ProductHeart id={product.id} name={product.name} />
                )}
                summaryActions={
                  <>
                    <ActionButton variant="yellow" href={plannerAction.href} openInNewTab={false}>
                      {plannerAction.label}
                    </ActionButton>
                    <ActionButton variant="outline" href={contactAction.href} openInNewTab={false}>
                      {contactAction.label}
                    </ActionButton>
                  </>
                }
              />
            )}
          </div>
        </SectionBand>
      )}

      {quickLinks.length > 0 && (
        <SectionBand surface={hasConversation ? 'warm' : 'canvas'} spacing="compact">
          <div className="wg-search-section">
            <div className="wg-search-section-header">
              <h2 id={quickLinksHeadingId} className="wg-search-section-title">
                Quick links across Wondergarten
              </h2>
            </div>
            <ul className="wg-search-links-grid" aria-labelledby={quickLinksHeadingId}>
              {quickLinks.map((item) => (
                <li key={item.href}>
                  <WondergartenLink href={item.href} openInNewTab={false} className="wg-search-quick-card">
                    <span>
                      <span className="wg-search-quick-title">{item.label}</span>
                      <span className="wg-search-quick-desc">{item.description}</span>
                    </span>
                    <ArrowRight size={16} aria-hidden="true" />
                  </WondergartenLink>
                </li>
              ))}
            </ul>
          </div>
        </SectionBand>
      )}

      <SectionBand surface="canvas" spacing="compact">
        <CtaBanner
          eyebrow="Turnkey Support"
          eyebrowIcon={<Sparkles size={15} />}
          title="Need help mapping furniture to your floor plan?"
          subtitle="Move straight into our Kindergarten Planner or speak directly with our early-years specialists."
          primaryAction={{
            label: plannerAction.label,
            href: plannerAction.href,
            openInNewTab: false,
          }}
          secondaryAction={{
            label: contactAction.label,
            href: contactAction.href,
            openInNewTab: false,
          }}
        />
      </SectionBand>
    </WondergartenShell>
  );
}

function WondergartenSearchPageWithRouter(props: WondergartenSearchPageProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const replaceLocation = useCallback(
    (nextSearch: string, nextState: unknown) => {
      navigate(
        {
          pathname: location.pathname,
          search: nextSearch ? `?${nextSearch}` : '',
          hash: location.hash,
        },
        { replace: true, state: nextState }
      );
    },
    [location.hash, location.pathname, navigate]
  );

  return (
    <WondergartenSearchPageImpl
      {...props}
      routeKey={location.key}
      routeSearch={location.search}
      routeState={location.state}
      replaceLocation={replaceLocation}
    />
  );
}

function replaceRouterlessLocation(nextSearch: string, nextState: unknown) {
  if (typeof window === 'undefined' || !window.history?.replaceState) {
    return;
  }
  const url = `${window.location.pathname}${nextSearch ? `?${nextSearch}` : ''}${window.location.hash}`;
  window.history.replaceState(nextState, '', url);
}

export function WondergartenSearchPage(props: WondergartenSearchPageProps) {
  const inRouter = useInRouterContext();
  if (inRouter) {
    return <WondergartenSearchPageWithRouter {...props} />;
  }

  const fallbackSearch =
    typeof window !== 'undefined' && window.location ? window.location.search : '';
  const fallbackState =
    typeof window !== 'undefined' && window.history ? window.history.state : null;

  return (
    <WondergartenSearchPageImpl
      {...props}
      routeKey="routerless"
      routeSearch={fallbackSearch}
      routeState={fallbackState}
      replaceLocation={replaceRouterlessLocation}
    />
  );
}

export default WondergartenSearchPage;
