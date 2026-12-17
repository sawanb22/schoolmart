import { useCallback, useEffect, useId, useMemo, useRef, useState, type FormEvent } from 'react';
import { useInRouterContext, useSearchParams } from 'react-router-dom';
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
  urlKey: string;
  turns: string[];
  activeQuery: FinderQuery | null;
  reply: FinderReply | null;
  loading: boolean;
  error: string | null;
  loadMoreStatus: 'idle' | 'loading' | 'failed' | 'expired';
  isRetryingCatalog: boolean;
}

const EMPTY_URL_KEY = JSON.stringify(['', '', '', '']);

function emptySession(urlKey: string): SearchConversationState {
  return {
    urlKey,
    turns: [],
    activeQuery: null,
    reply: null,
    loading: false,
    error: null,
    loadMoreStatus: 'idle',
    isRetryingCatalog: false,
  };
}

function parseUrlParamsKey(params: URLSearchParams): {
  key: string;
  query: string;
  institution?: string;
  category?: string;
  subcategory?: string;
} {
  const query = (params.get('q') || params.get('query') || '').trim().slice(0, 300);
  const instRaw = (params.get('institution') || '').trim();
  const catRaw = (params.get('category') || '').trim();
  const subRaw = (params.get('subcategory') || '').trim();

  const institution = instRaw && instRaw.toLowerCase() !== 'all' ? instRaw.slice(0, 100) : undefined;
  const category = catRaw && catRaw.toLowerCase() !== 'all' ? catRaw.slice(0, 100) : undefined;
  const subcategory = subRaw ? subRaw.slice(0, 100) : undefined;

  return {
    key: JSON.stringify([query, institution ?? '', category ?? '', subcategory ?? '']),
    query,
    institution,
    category,
    subcategory,
  };
}

function WondergartenSearchPageImpl({
  publishedPaths: publishedPathsOverride,
  urlParams,
  clearUrlParams,
}: WondergartenSearchPageProps & {
  urlParams: URLSearchParams;
  clearUrlParams: () => void;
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

  const parsedUrl = useMemo(() => parseUrlParamsKey(urlParams), [urlParams]);
  const hasUrlSearch = Boolean(parsedUrl.query || parsedUrl.category || parsedUrl.institution);

  const [freshDraft, setFreshDraft] = useState<{ urlKey: string; value: string }>(() => ({
    urlKey: parsedUrl.key,
    value: parsedUrl.query,
  }));
  const [refineDraft, setRefineDraft] = useState<{ urlKey: string; value: string }>(() => ({
    urlKey: parsedUrl.key,
    value: '',
  }));
  const [session, setSession] = useState<SearchConversationState>(() => emptySession(parsedUrl.key));

  const freshInput = freshDraft.urlKey === parsedUrl.key ? freshDraft.value : parsedUrl.query;
  const refinementInput = refineDraft.urlKey === parsedUrl.key ? refineDraft.value : '';

  const currentSession: SearchConversationState =
    session.urlKey === parsedUrl.key
      ? session
      : {
          ...emptySession(parsedUrl.key),
          ...(hasUrlSearch
            ? {
                turns: [parsedUrl.query || parsedUrl.subcategory || parsedUrl.category || 'kindergarten setup'],
                loading: true,
              }
            : {}),
        };

  const abortAllRequests = useCallback(() => {
    searchAbortRef.current?.abort();
    searchAbortRef.current = null;
    loadMoreAbortRef.current?.abort();
    loadMoreAbortRef.current = null;
    catalogRetryAbortRef.current?.abort();
    catalogRetryAbortRef.current = null;
  }, []);

  const executeSearch = useCallback(
    async (urlKey: string, nextQuery: FinderQuery, turns: string[], preserveReply: boolean) => {
      abortAllRequests();
      const controller = new AbortController();
      searchAbortRef.current = controller;
      const myRequestId = ++requestIdRef.current;

      setSession((prev) => ({
        urlKey,
        turns,
        activeQuery: nextQuery,
        reply: preserveReply && prev.urlKey === urlKey ? prev.reply : null,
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
          urlKey,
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
          urlKey,
          turns,
          activeQuery: nextQuery,
          reply: preserveReply && prev.urlKey === urlKey ? prev.reply : null,
          loading: false,
          error: 'Unable to complete your search right now. Please try again.',
          loadMoreStatus: 'idle',
          isRetryingCatalog: false,
        }));
      }
    },
    [abortAllRequests]
  );

  // Sync URL-initiated queries (initial visit or browser Back/Forward) without calling setState synchronously.
  useEffect(() => {
    if (!hasUrlSearch) {
      return () => {
        abortAllRequests();
      };
    }

    const queryText = parsedUrl.query || parsedUrl.subcategory || parsedUrl.category || 'kindergarten setup';
    const initialFinderQuery: FinderQuery = {
      site: 'wondergarten',
      query: queryText,
      ...(parsedUrl.institution ? { institution: parsedUrl.institution } : {}),
      ...(parsedUrl.category ? { category: parsedUrl.category } : {}),
      ...(parsedUrl.subcategory ? { subcategory: parsedUrl.subcategory } : {}),
    };

    const targetUrlKey = parsedUrl.key;
    abortAllRequests();
    const controller = new AbortController();
    searchAbortRef.current = controller;
    const myRequestId = ++requestIdRef.current;

    void findSolutions(initialFinderQuery, controller.signal)
      .then((reply) => {
        if (controller.signal.aborted || myRequestId !== requestIdRef.current) {
          return;
        }
        setSession({
          urlKey: targetUrlKey,
          turns: [queryText],
          activeQuery: initialFinderQuery,
          reply,
          loading: false,
          error: null,
          loadMoreStatus: 'idle',
          isRetryingCatalog: false,
        });
      })
      .catch((err) => {
        if (controller.signal.aborted || isRequestAbortError(err) || myRequestId !== requestIdRef.current) {
          return;
        }
        setSession({
          urlKey: targetUrlKey,
          turns: [queryText],
          activeQuery: initialFinderQuery,
          reply: null,
          loading: false,
          error: 'Unable to complete your search right now. Please try again.',
          loadMoreStatus: 'idle',
          isRetryingCatalog: false,
        });
      });

    return () => {
      controller.abort();
      if (searchAbortRef.current === controller) {
        searchAbortRef.current = null;
      }
      loadMoreAbortRef.current?.abort();
      catalogRetryAbortRef.current?.abort();
    };
  }, [abortAllRequests, hasUrlSearch, parsedUrl]);

  const startFreshSearch = (rawText: string) => {
    const clean = rawText.trim().slice(0, 300);
    if (!clean) {
      mainInputRef.current?.focus();
      return;
    }

    // Keep user search messages strictly in memory when initiating searches in-page.
    if (parsedUrl.key !== EMPTY_URL_KEY) {
      clearUrlParams();
    }
    setFreshDraft({ urlKey: EMPTY_URL_KEY, value: clean });
    setRefineDraft({ urlKey: EMPTY_URL_KEY, value: '' });

    void executeSearch(EMPTY_URL_KEY, { site: 'wondergarten', query: clean }, [clean], false);
  };

  const handleFreshSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    startFreshSearch(freshInput);
  };

  const runRefinement = (rawMessage: string) => {
    const clean = rawMessage.trim().slice(0, 300);
    if (!clean) {
      return;
    }
    if (!currentSession.activeQuery) {
      startFreshSearch(clean);
      return;
    }
    let nextQuery: FinderQuery;
    try {
      nextQuery = refineSearch(currentSession.activeQuery, clean);
    } catch {
      return;
    }
    setRefineDraft({ urlKey: currentSession.urlKey, value: '' });
    const nextTurns = [...currentSession.turns, nextQuery.query];
    void executeSearch(currentSession.urlKey, nextQuery, nextTurns, true);
  };

  const handleRefinementSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    runRefinement(refinementInput);
  };

  const handleStartOver = () => {
    abortAllRequests();
    requestIdRef.current += 1;
    clearUrlParams();
    setFreshDraft({ urlKey: EMPTY_URL_KEY, value: '' });
    setRefineDraft({ urlKey: EMPTY_URL_KEY, value: '' });
    setSession(emptySession(EMPTY_URL_KEY));
    mainInputRef.current?.focus();
  };

  const handleRetrySearch = () => {
    const fallbackQueryText = parsedUrl.query || parsedUrl.subcategory || parsedUrl.category;
    const targetQuery: FinderQuery | null =
      currentSession.activeQuery ??
      (fallbackQueryText
        ? {
            site: 'wondergarten',
            query: fallbackQueryText,
            ...(parsedUrl.institution ? { institution: parsedUrl.institution } : {}),
            ...(parsedUrl.category ? { category: parsedUrl.category } : {}),
            ...(parsedUrl.subcategory ? { subcategory: parsedUrl.subcategory } : {}),
          }
        : null);
    if (!targetQuery) {
      return;
    }
    void executeSearch(
      currentSession.urlKey,
      targetQuery,
      currentSession.turns.length > 0 ? currentSession.turns : [targetQuery.query],
      Boolean(currentSession.reply)
    );
  };

  const handleRetryCatalog = async () => {
    if (
      !currentSession.activeQuery ||
      currentSession.reply?.productRecommendations.status !== 'unavailable'
    ) {
      return;
    }
    catalogRetryAbortRef.current?.abort();
    const controller = new AbortController();
    catalogRetryAbortRef.current = controller;
    const retryQuery = currentSession.activeQuery;
    const targetRequestId = requestIdRef.current;

    setSession((prev) => ({ ...prev, isRetryingCatalog: true }));
    try {
      const refreshed = await findSolutions(retryQuery, controller.signal);
      if (controller.signal.aborted || targetRequestId !== requestIdRef.current) {
        return;
      }
      setSession((prev) => {
        if (!prev.reply || prev.activeQuery !== retryQuery) {
          return prev;
        }
        return {
          ...prev,
          isRetryingCatalog: false,
          reply: refreshed.productRecommendations.status === 'ready' ? refreshed : prev.reply,
        };
      });
    } catch (err) {
      if (controller.signal.aborted || isRequestAbortError(err)) {
        return;
      }
      setSession((prev) => ({ ...prev, isRetryingCatalog: false }));
    }
  };

  const handleLoadMoreProducts = async () => {
    const rec = currentSession.reply?.productRecommendations;
    if (
      !rec ||
      rec.status === 'unavailable' ||
      !rec.hasMore ||
      !rec.continuationToken ||
      currentSession.loadMoreStatus === 'loading'
    ) {
      return;
    }

    loadMoreAbortRef.current?.abort();
    const controller = new AbortController();
    loadMoreAbortRef.current = controller;
    const token = rec.continuationToken;
    const offset = rec.matches.length;
    const targetRequestId = requestIdRef.current;

    setSession((prev) => ({ ...prev, loadMoreStatus: 'loading' }));
    try {
      const batch = await loadMoreProducts('wondergarten', token, offset, controller.signal);
      if (controller.signal.aborted || targetRequestId !== requestIdRef.current) {
        return;
      }
      setSession((prev) => {
        if (!prev.reply) {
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
      setSession((prev) => ({
        ...prev,
        loadMoreStatus: status === 410 ? 'expired' : 'failed',
      }));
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
    currentSession.turns.length > 0 ||
    currentSession.loading ||
    Boolean(currentSession.reply || currentSession.error);
  const pageTitle = currentSession.activeQuery?.query
    ? `Search: ${currentSession.activeQuery.query} | Wondergarten`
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
                      onChange={(event) =>
                        setFreshDraft({ urlKey: parsedUrl.key, value: event.target.value })
                      }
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
            {currentSession.turns.length > 0 && (
              <div className="wg-search-thread-card" aria-label="Search conversation">
                <div className="wg-search-thread-top">
                  <ol className="wg-search-turns" aria-label="Search steps">
                    {currentSession.turns.map((turn, index) => {
                      const isCurrent = index === currentSession.turns.length - 1;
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

                  {currentSession.loading && currentSession.reply && (
                    <p role="status" className="wg-search-updating-status">
                      Updating recommendations…
                    </p>
                  )}
                </div>

                {currentSession.activeQuery && (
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
                        onChange={(event) =>
                          setRefineDraft({
                            urlKey: currentSession.urlKey,
                            value: event.target.value,
                          })
                        }
                        placeholder={`e.g. ${WG_EXAMPLE_REFINEMENTS[0].toLowerCase()}`}
                        className="wg-search-refine-input"
                      />
                      <ActionButton type="submit" variant="navy" disabled={currentSession.loading}>
                        Update search
                      </ActionButton>
                    </div>
                  </form>
                )}
              </div>
            )}

            {currentSession.loading && !currentSession.reply && (
              <WondergartenLoadingState
                count={4}
                statusLabel="Searching Wondergarten solutions and furniture…"
              />
            )}

            {currentSession.error && !currentSession.loading && (
              <WondergartenErrorState
                title="Unable to complete your search right now."
                message={currentSession.error}
                onRetry={handleRetrySearch}
                retryLabel="Retry Search"
                fallbackAction={contactAction}
              />
            )}

            {currentSession.reply && (
              <WondergartenSearchResults
                reply={currentSession.reply}
                publishedPaths={publishedPaths}
                isRetryingCatalog={currentSession.isRetryingCatalog}
                loadMoreStatus={currentSession.loadMoreStatus}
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
  const [searchParams, setSearchParams] = useSearchParams();
  const hasParams = searchParams.toString().length > 0;
  const clearUrlParams = useCallback(() => {
    if (hasParams) {
      setSearchParams({}, { replace: false });
    }
  }, [hasParams, setSearchParams]);

  return (
    <WondergartenSearchPageImpl
      {...props}
      urlParams={searchParams}
      clearUrlParams={clearUrlParams}
    />
  );
}

export function WondergartenSearchPage(props: WondergartenSearchPageProps) {
  const inRouter = useInRouterContext();
  if (inRouter) {
    return <WondergartenSearchPageWithRouter {...props} />;
  }

  const fallbackParams = new URLSearchParams(
    typeof window !== 'undefined' ? window.location.search : ''
  );
  return (
    <WondergartenSearchPageImpl
      {...props}
      urlParams={fallbackParams}
      clearUrlParams={() => {}}
    />
  );
}

export default WondergartenSearchPage;
