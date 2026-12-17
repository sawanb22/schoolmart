import React, { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate, useSearchParams, Link } from 'react-router-dom';
import { isAxiosError } from 'axios';
import {
  AlertCircle,
  ArrowRight,
  Building2,
  CheckCircle2,
  ExternalLink,
  Heart,
  Search,
  SlidersHorizontal,
  Sparkles,
} from 'lucide-react';
import api from '@/api/client';
import {
  findSolutions,
  loadMoreProducts,
  refineSearch,
  type FinderQuery,
  type FinderReply,
} from '@/api/finder';
import LoginGate from '@/components/common/LoginGate';
import LoginPromptModal from '@/components/login-prompt-modal';
import Seo from '@/components/seo/Seo';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useSearchTaxonomy } from '@/components/sections/search-bar';
import { useWishlist } from '@/contexts/WishlistContext';
import { getUserSession, isUserLoggedIn } from '@/lib/auth-session';
import type {
  CatalogProductRecommendationDto,
  CuratedSolutionDto,
} from '../../../backend/src/services/solutions-finder/types/solutions-search.types';
import {
  FinderConversationPanel,
  type FinderConversationTurn,
} from '@/components/search/FinderConversationPanel';
import {
  FinderProductRecommendations,
  type ProductExpansionStatus,
} from '@/components/search/FinderProductRecommendations';
import {
  FinderAlternativeSolutions,
  FinderCaseStudies,
  FinderComplementaryExtras,
  FinderPlanningOptions,
  FinderRelatedPages,
} from '@/components/search/FinderPlanningResults';
import { finderPagePath, validProductQuantity } from '@/components/search/finder-links';

interface FinderLocationState {
  finderInitialSearch?: {
    query?: string;
    institution?: string;
    category?: string;
    subcategory?: string;
  };
}

interface SearchState {
  status: 'idle' | 'loading' | 'ready' | 'error';
  reply: FinderReply | null;
  error: string | null;
  isRefining: boolean;
}

const STARTER_PROMPTS = [
  '20 chairs for nursery',
  '40-seat AI lab with GPU workstations',
  'Modern ergonomic furniture for 50 lecture halls',
  'Smart classrooms with 86-inch interactive panels',
];

const FOCUS_RING =
  'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cm-blue';

function FinderFilter({
  id,
  value,
  onChange,
  children,
}: {
  id: string;
  value: string;
  onChange: (value: string) => void;
  children: React.ReactNode;
}) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger
        id={id}
        className="min-h-11 w-full rounded-lg border-slate-300 bg-white text-left text-base text-slate-900"
      >
        <SelectValue />
      </SelectTrigger>
      <SelectContent
        position="popper"
        sideOffset={4}
        collisionPadding={12}
        className="w-[var(--radix-select-trigger-width)] max-h-[min(22rem,var(--radix-select-content-available-height))] overflow-hidden rounded-xl border-slate-200 bg-white p-1 text-slate-900 shadow-lg [&_[role=option]]:min-h-11 [&_[role=option]]:cursor-pointer [&_[role=option]]:rounded-md [&_[role=option][data-highlighted]]:bg-slate-100 [&_[role=option][data-state=checked]]:bg-amber-50 [&_[data-slot=select-label]]:mt-1 [&_[data-slot=select-label]]:font-semibold [&_[data-slot=select-label]]:text-slate-600"
      >
        {children}
      </SelectContent>
    </Select>
  );
}

function buildFinderQuery(input: {
  query?: string;
  institution?: string;
  category?: string;
  subcategory?: string;
}): FinderQuery | null {
  const query = (input.query || '').trim().slice(0, 300);
  const institution =
    input.institution && input.institution !== 'all' ? input.institution.trim().slice(0, 100) : '';
  const category =
    input.category && input.category !== 'all' ? input.category.trim().slice(0, 100) : '';
  const subcategory = (input.subcategory || '').trim().slice(0, 120);

  if (!query && !institution && !category && !subcategory) {
    return null;
  }

  return {
    site: 'main',
    query,
    ...(institution ? { institution } : {}),
    ...(category ? { category } : {}),
    ...(subcategory ? { subcategory } : {}),
  };
}

export default function FindSolutions() {
  const location = useLocation();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { higherEdInstitutions, otherInstitutions, categoriesList } = useSearchTaxonomy();
  const {
    productIds: wishlistProductIds,
    count: wishlistCount,
    addProduct: addWishlistProduct,
    removeProduct: removeWishlistProduct,
  } = useWishlist();

  const urlQueryParam = searchParams.get('q') || searchParams.get('query') || '';
  const urlInstitutionParam = searchParams.get('institution') || 'all';
  const urlCategoryParam = searchParams.get('category') || 'all';
  const urlSubcategoryParam = searchParams.get('subcategory') || '';

  const locationState = (location.state as FinderLocationState | null)?.finderInitialSearch;

  const initialQueryValue = locationState?.query ?? urlQueryParam;
  const initialInstitutionValue = locationState?.institution ?? urlInstitutionParam;
  const initialCategoryValue = locationState?.category ?? urlCategoryParam;
  const initialSubcategoryValue = locationState?.subcategory ?? urlSubcategoryParam;

  const normalizeInstitutionParam = useCallback(
    (raw: string) => {
      const clean = (raw || '').trim();
      if (!clean || clean.toLowerCase() === 'all') return 'all';
      const match = [...higherEdInstitutions, ...otherInstitutions].find(
        (i) => i.id.toLowerCase() === clean.toLowerCase() || i.label.toLowerCase() === clean.toLowerCase(),
      );
      return match ? match.id : clean;
    },
    [higherEdInstitutions, otherInstitutions],
  );

  // In-memory search & conversation state (never written to URLs or console logs)
  const [activeQuery, setActiveQuery] = useState<FinderQuery | null>(() =>
    buildFinderQuery({
      query: initialQueryValue,
      institution: initialInstitutionValue,
      category: initialCategoryValue,
      subcategory: initialSubcategoryValue,
    }),
  );
  const [turns, setTurns] = useState<FinderConversationTurn[]>(() =>
    initialQueryValue.trim()
      ? [{ id: 'turn-init', query: initialQueryValue.trim() }]
      : [],
  );
  const [searchState, setSearchState] = useState<SearchState>(() => ({
    status: activeQuery ? 'loading' : 'idle',
    reply: null,
    error: null,
    isRefining: false,
  }));

  // Top bar & filter controls
  const [topQuery, setTopQuery] = useState<string>(initialQueryValue);
  const [topValidationError, setTopValidationError] = useState<string>('');
  const [refineInstitution, setRefineInstitution] = useState<string>(initialInstitutionValue);
  const [refineCategory, setRefineCategory] = useState<string>(
    initialSubcategoryValue && initialCategoryValue !== 'all'
      ? `${initialCategoryValue}::${initialSubcategoryValue}`
      : initialCategoryValue,
  );
  const [filtersOpen, setFiltersOpen] = useState<boolean>(false);

  // Conversational follow-up input
  const [followUpText, setFollowUpText] = useState<string>('');
  const [refineError, setRefineError] = useState<string | null>(null);

  // Catalog pagination & retry state
  const [expansionStatus, setExpansionStatus] = useState<ProductExpansionStatus>('idle');
  const [isRetryingCatalog, setIsRetryingCatalog] = useState<boolean>(false);

  // Wishlist state
  const [savingProductIds, setSavingProductIds] = useState<Set<number>>(new Set());
  const [wishlistNotice, setWishlistNotice] = useState<string>('');
  const [showLoginPrompt, setShowLoginPrompt] = useState<boolean>(false);

  // Selected quote items & quantities
  const [selectedScopeCards, setSelectedScopeCards] = useState<Pick<CuratedSolutionDto, 'cardSlug' | 'title'>[]>([]);
  const [enquiryProducts, setEnquiryProducts] = useState<
    { id: number; name: string; slug: string; defaultQty: number }[]
  >([]);
  const [productQuantities, setProductQuantities] = useState<Record<number, string>>({});
  const userEditedQuantitiesRef = useRef<Set<number>>(new Set());

  // Quote/Consultation form fields
  const sessionUser = getUserSession();
  const [formName, setFormName] = useState<string>(sessionUser?.name || '');
  const [formInstitution, setFormInstitution] = useState<string>(sessionUser?.institution || '');
  const [formDesignation, setFormDesignation] = useState<string>('');
  const [formEmail, setFormEmail] = useState<string>(sessionUser?.email || '');
  const [formPhone, setFormPhone] = useState<string>(sessionUser?.phone || '');
  const [formLocation, setFormLocation] = useState<string>('');
  const [formProjectType, setFormProjectType] = useState<string>('New Campus');
  const [formBudget, setFormBudget] = useState<string>('');
  const [formTimeline, setFormTimeline] = useState<string>('');
  const [formMessage, setFormMessage] = useState<string>('');
  const [formSubmitting, setFormSubmitting] = useState<boolean>(false);
  const [formSubmittedCode, setFormSubmittedCode] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  // Cancellation & focus refs
  const searchAbortRef = useRef<AbortController | null>(null);
  const expansionAbortRef = useRef<AbortController | null>(null);
  const catalogRetryAbortRef = useRef<AbortController | null>(null);
  const searchSeqRef = useRef<number>(0);
  const isRefiningRef = useRef<boolean>(false);
  const hasReplyRef = useRef<boolean>(false);
  const replyTraceIdRef = useRef<string | null>(null);
  const topInputRef = useRef<HTMLInputElement>(null);
  const filterToggleRef = useRef<HTMLButtonElement>(null);
  const formNameRef = useRef<HTMLInputElement>(null);
  const topErrorId = useId();

  const normalizedRefineInstitution = normalizeInstitutionParam(refineInstitution);
  const [refineCategoryId, refineSubcategory = ''] = refineCategory.split('::');

  const abortAllRequests = useCallback(() => {
    searchAbortRef.current?.abort();
    searchAbortRef.current = null;
    expansionAbortRef.current?.abort();
    expansionAbortRef.current = null;
    catalogRetryAbortRef.current?.abort();
    catalogRetryAbortRef.current = null;
  }, []);

  useEffect(() => {
    return () => {
      abortAllRequests();
    };
  }, [abortAllRequests]);

  const executeFinderRequest = useCallback(
    (
      queryPayload: FinderQuery,
      options: { isFollowUp: boolean; appendTurnLabel?: string },
    ): AbortController => {
      abortAllRequests();
      const seq = ++searchSeqRef.current;
      const controller = new AbortController();
      searchAbortRef.current = controller;

      const retainReply = options.isFollowUp && hasReplyRef.current;
      isRefiningRef.current = retainReply;
      hasReplyRef.current = retainReply;
      if (!retainReply) replyTraceIdRef.current = null;

      setExpansionStatus('idle');
      setIsRetryingCatalog(false);
      setFormSubmittedCode(null);
      setRefineError(null);
      setSearchState((prev) => ({
        status: retainReply ? 'ready' : 'loading',
        reply: options.isFollowUp ? prev.reply : null,
        error: null,
        isRefining: retainReply,
      }));

      void (async () => {
        try {
          const reply = await findSolutions(queryPayload, controller.signal);
          if (controller.signal.aborted || seq !== searchSeqRef.current) return;

          // Supersede old requestedQuantity cleanly across product inputs and basket defaults
          const nextDefaultQty = reply.productRecommendations?.requestedQuantity ?? null;
          const incomingMatchIds = new Set(
            (reply.productRecommendations?.matches || []).map((item) => item.id),
          );
          userEditedQuantitiesRef.current = new Set();

          setProductQuantities((prev) => {
            const next: Record<number, string> = { ...prev };
            for (const id of incomingMatchIds) {
              if (nextDefaultQty != null && nextDefaultQty > 0) {
                next[id] = String(nextDefaultQty);
              } else {
                delete next[id];
              }
            }
            return next;
          });

          if (options.isFollowUp && nextDefaultQty != null && nextDefaultQty > 0) {
            setEnquiryProducts((prev) =>
              prev.map((item) =>
                incomingMatchIds.has(item.id)
                  ? { ...item, defaultQty: nextDefaultQty }
                  : item,
              ),
            );
          }

          if (options.appendTurnLabel) {
            setTurns((prev) => [
              ...(options.isFollowUp ? prev : []),
              {
                id: `turn-${seq}`,
                query: options.appendTurnLabel as string,
                requestedQuantity: nextDefaultQty,
              },
            ]);
          } else if (!options.isFollowUp && queryPayload.query) {
            setTurns([
              {
                id: `turn-${seq}`,
                query: queryPayload.query,
                requestedQuantity: nextDefaultQty,
              },
            ]);
          } else if (!options.isFollowUp) {
            setTurns([]);
          }

          isRefiningRef.current = false;
          hasReplyRef.current = true;
          replyTraceIdRef.current = reply.traceId;
          setActiveQuery(queryPayload);
          setSearchState({
            status: 'ready',
            reply,
            error: null,
            isRefining: false,
          });
        } catch (err) {
          if (controller.signal.aborted || seq !== searchSeqRef.current) return;
          isRefiningRef.current = false;
          if (!retainReply) {
            hasReplyRef.current = false;
            replyTraceIdRef.current = null;
          }
          const serverMessage =
            isAxiosError(err) && typeof err.response?.data?.error === 'string'
              ? err.response.data.error
              : null;
          const fallbackMessage =
            serverMessage || 'Unable to load search results right now. Please try again.';

          setActiveQuery(queryPayload);
          setSearchState((prev) => ({
            status: retainReply ? 'ready' : 'error',
            reply: retainReply ? prev.reply : null,
            error: retainReply ? null : fallbackMessage,
            isRefining: false,
          }));
          if (options.isFollowUp) {
            setRefineError(fallbackMessage);
          }
        } finally {
          if (searchAbortRef.current === controller) {
            searchAbortRef.current = null;
          }
        }
      })();

      return controller;
    },
    [abortAllRequests],
  );

  // Sync incoming navigation entry searches (state or legacy URL entry params)
  const urlSearchString = searchParams.toString();
  const entrySignature = useMemo(
    () =>
      JSON.stringify([
        location.key,
        locationState?.query || '',
        locationState?.institution || '',
        locationState?.category || '',
        locationState?.subcategory || '',
        urlQueryParam,
        urlInstitutionParam,
        urlCategoryParam,
        urlSubcategoryParam,
      ]),
    [
      location.key,
      locationState,
      urlQueryParam,
      urlInstitutionParam,
      urlCategoryParam,
      urlSubcategoryParam,
    ],
  );

  const suppressEntryUrlRef = useRef<string | null>(null);

  useEffect(() => {
    if (
      suppressEntryUrlRef.current !== null &&
      suppressEntryUrlRef.current === urlSearchString &&
      !locationState
    ) {
      suppressEntryUrlRef.current = null;
      return;
    }
    suppressEntryUrlRef.current = null;

    const queryText = locationState?.query ?? urlQueryParam;
    const inst = locationState?.institution ?? urlInstitutionParam;
    const cat = locationState?.category ?? urlCategoryParam;
    const subcat = locationState?.subcategory ?? urlSubcategoryParam;

    setTopQuery(queryText);
    setRefineInstitution(inst || 'all');
    setRefineCategory(subcat && cat && cat !== 'all' ? `${cat}::${subcat}` : cat || 'all');
    setFollowUpText('');
    setRefineError(null);

    const initialPayload = buildFinderQuery({
      query: queryText,
      institution: inst,
      category: cat,
      subcategory: subcat,
    });

    if (!initialPayload) {
      abortAllRequests();
      isRefiningRef.current = false;
      hasReplyRef.current = false;
      replyTraceIdRef.current = null;
      setActiveQuery(null);
      setTurns([]);
      setSearchState({
        status: 'idle',
        reply: null,
        error: null,
        isRefining: false,
      });
      return;
    }

    const entryController = executeFinderRequest(initialPayload, {
      isFollowUp: false,
      appendTurnLabel: queryText.trim() || undefined,
    });

    return () => {
      if (searchAbortRef.current === entryController) {
        entryController.abort();
        searchAbortRef.current = null;
      }
    };
  }, [
    entrySignature,
    locationState,
    urlQueryParam,
    urlInstitutionParam,
    urlCategoryParam,
    urlSubcategoryParam,
    urlSearchString,
    abortAllRequests,
    executeFinderRequest,
  ]);

  // Trigger a fresh search in memory (preserving taxonomy filters in URL if requested, keeping messages OUT of URLs)
  const startFreshSearch = (
    rawQuery: string,
    overrideFilters?: { institution?: string; category?: string; subcategory?: string },
  ) => {
    if (isRefiningRef.current) return;
    const query = rawQuery.trim().slice(0, 300);
    const inst =
      overrideFilters?.institution !== undefined
        ? overrideFilters.institution
        : normalizedRefineInstitution;
    const cat = overrideFilters?.category !== undefined ? overrideFilters.category : refineCategoryId;
    const subcat =
      overrideFilters?.subcategory !== undefined ? overrideFilters.subcategory : refineSubcategory;

    const nextPayload = buildFinderQuery({
      query,
      institution: inst,
      category: cat,
      subcategory: subcat,
    });

    if (!nextPayload) {
      setTopValidationError('Please describe what you need or select a filter.');
      topInputRef.current?.focus();
      return;
    }

    setTopValidationError('');
    setFiltersOpen(false);
    setFollowUpText('');

    // Keep only non-sensitive taxonomy filters in URL; strip any legacy ?q= / ?query= param
    const nextParams = new URLSearchParams();
    if (inst && inst !== 'all') nextParams.set('institution', inst);
    if (cat && cat !== 'all') nextParams.set('category', cat);
    if (subcat) nextParams.set('subcategory', subcat);
    const currentUrlClean = `${searchParams.toString()}`;
    const nextUrlClean = `${nextParams.toString()}`;
    if (currentUrlClean !== nextUrlClean) {
      suppressEntryUrlRef.current = nextUrlClean;
      setSearchParams(nextParams, { replace: true });
    }

    void executeFinderRequest(nextPayload, {
      isFollowUp: false,
      appendTurnLabel: query || undefined,
    });
  };

  const handleTopSearchSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    startFreshSearch(topQuery);
  };

  const handleStartOver = () => {
    abortAllRequests();
    ++searchSeqRef.current;
    isRefiningRef.current = false;
    hasReplyRef.current = false;
    replyTraceIdRef.current = null;
    setActiveQuery(null);
    setTurns([]);
    setTopQuery('');
    setTopValidationError('');
    setFollowUpText('');
    setRefineError(null);
    setRefineInstitution('all');
    setRefineCategory('all');
    setFiltersOpen(false);
    setSearchState({
      status: 'idle',
      reply: null,
      error: null,
      isRefining: false,
    });
    setExpansionStatus('idle');
    setIsRetryingCatalog(false);
    navigate('/find-solutions', { replace: true, state: null });
    topInputRef.current?.focus();
  };

  const runFollowUpRefinement = (rawMessage: string) => {
    if (isRefiningRef.current) return;
    const currentBase: FinderQuery = activeQuery || {
      site: 'main',
      query: '',
      ...(normalizedRefineInstitution !== 'all' ? { institution: normalizedRefineInstitution } : {}),
      ...(refineCategoryId !== 'all' ? { category: refineCategoryId } : {}),
      ...(refineSubcategory ? { subcategory: refineSubcategory } : {}),
    };

    try {
      const refined = refineSearch(currentBase, rawMessage);
      setFollowUpText('');
      setRefineError(null);
      void executeFinderRequest(refined, {
        isFollowUp: true,
        appendTurnLabel: refined.query,
      });
    } catch (err) {
      setRefineError(err instanceof Error ? err.message : 'Please describe the change you want.');
    }
  };

  const handleFollowUpSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    runFollowUpRefinement(followUpText);
  };

  const handleRetrySearch = () => {
    if (!activeQuery || isRefiningRef.current) return;
    void executeFinderRequest(activeQuery, {
      isFollowUp: false,
      appendTurnLabel: activeQuery.query || undefined,
    });
  };

  const handleRetryCatalog = async () => {
    if (isRefiningRef.current) return;
    if (!activeQuery || searchState.reply?.productRecommendations?.status !== 'unavailable') return;
    if (catalogRetryAbortRef.current) return;

    const targetSeq = searchSeqRef.current;
    const targetTraceId = replyTraceIdRef.current;
    if (!targetTraceId) return;
    const controller = new AbortController();
    catalogRetryAbortRef.current = controller;
    setIsRetryingCatalog(true);

    try {
      const refreshed = await findSolutions(activeQuery, controller.signal);
      if (
        controller.signal.aborted ||
        targetSeq !== searchSeqRef.current ||
        replyTraceIdRef.current !== targetTraceId
      ) {
        return;
      }
      const refreshedProducts = refreshed.productRecommendations;
      if (!refreshedProducts || refreshedProducts.status === 'unavailable') return;

      setSearchState((prev) => {
        if (!prev.reply || prev.reply.traceId !== targetTraceId) return prev;
        const placement = prev.reply.productRecommendations.placement;
        const samePlacement = refreshedProducts.placement === placement;
        return {
          ...prev,
          reply: {
            ...prev.reply,
            planningSolutions:
              (samePlacement ? refreshed.planningSolutions : undefined) ??
              prev.reply.planningSolutions,
            verticalPages:
              (samePlacement ? refreshed.verticalPages : undefined) ?? prev.reply.verticalPages,
            productRecommendations: { ...refreshedProducts, placement },
          },
        };
      });
    } catch {
      // Keep unavailable panel & retry affordance intact.
    } finally {
      if (catalogRetryAbortRef.current === controller) {
        catalogRetryAbortRef.current = null;
        setIsRetryingCatalog(false);
      }
    }
  };

  const handleLoadMoreProducts = async () => {
    if (isRefiningRef.current) return;
    const currentProducts = searchState.reply?.productRecommendations;
    const token = currentProducts?.continuationToken;
    if (!token || !currentProducts?.hasMore || expansionAbortRef.current) return;

    const targetSeq = searchSeqRef.current;
    const targetTraceId = replyTraceIdRef.current;
    if (!targetTraceId) return;
    const controller = new AbortController();
    expansionAbortRef.current = controller;
    setExpansionStatus('loading');

    try {
      const offset = currentProducts.matches.length;
      const page = await loadMoreProducts('main', token, offset, controller.signal);
      if (
        controller.signal.aborted ||
        targetSeq !== searchSeqRef.current ||
        replyTraceIdRef.current !== targetTraceId
      ) {
        return;
      }

      setSearchState((prev) => {
        const currentReply = prev.reply;
        if (!currentReply || currentReply.traceId !== targetTraceId) return prev;
        const existingProducts = currentReply.productRecommendations;
        if (existingProducts.continuationToken !== token) return prev;
        const seenIds = new Set(existingProducts.matches.map((item) => item.id));
        const addedMatches = (page.matches || []).filter((item) => !seenIds.has(item.id));
        addedMatches.forEach((item) => seenIds.add(item.id));

        return {
          ...prev,
          reply: {
            ...currentReply,
            productRecommendations: {
              ...existingProducts,
              matches: [...existingProducts.matches, ...addedMatches],
              related: existingProducts.related.filter((item) => !seenIds.has(item.id)),
              totalMatches: page.totalMatches ?? existingProducts.totalMatches,
              hasMore: Boolean(page.hasMore),
              continuationToken: page.continuationToken ?? existingProducts.continuationToken,
            },
          },
        };
      });
      setExpansionStatus('idle');
    } catch (err) {
      if (
        controller.signal.aborted ||
        targetSeq !== searchSeqRef.current ||
        replyTraceIdRef.current !== targetTraceId
      ) {
        return;
      }
      const status = isAxiosError(err) ? err.response?.status : undefined;
      setExpansionStatus(status === 410 ? 'expired' : 'failed');
    } finally {
      if (expansionAbortRef.current === controller) {
        expansionAbortRef.current = null;
      }
    }
  };

  const handleToggleSaveProduct = async (product: CatalogProductRecommendationDto, quantity: number) => {
    if (!isUserLoggedIn()) {
      setShowLoginPrompt(true);
      return;
    }

    setSavingProductIds((prev) => new Set(prev).add(product.id));
    try {
      if (wishlistProductIds.has(product.id)) {
        const res = await removeWishlistProduct(product.id);
        setWishlistNotice(
          res.success
            ? `Removed ${product.name} from your wishlist.`
            : res.error || 'Could not update your wishlist right now.',
        );
      } else {
        const res = await addWishlistProduct(product.id, quantity);
        if (res.unauthenticated) {
          setShowLoginPrompt(true);
        } else if (res.success) {
          setWishlistNotice(`Saved ${product.name} to your wishlist.`);
        } else {
          setWishlistNotice(res.error || 'Could not save this product right now.');
        }
      }
    } finally {
      setSavingProductIds((prev) => {
        const next = new Set(prev);
        next.delete(product.id);
        return next;
      });
    }
  };

  const reply = searchState.reply;
  const productRecommendations = reply?.productRecommendations;
  const isPrimaryProductSearch = productRecommendations?.placement === 'primary';
  const catalogUnavailable = productRecommendations?.status === 'unavailable';
  const directMatches = productRecommendations?.matches ?? [];
  const hasDirectMatches = directMatches.length > 0;
  const relatedProducts = productRecommendations?.related ?? [];
  const curatedSolutions = useMemo(() => reply?.curatedSolutions ?? [], [reply]);
  const planningSolutions = useMemo(() => reply?.planningSolutions ?? [], [reply]);
  const complementaryInfra = useMemo(() => reply?.complementaryInfra ?? [], [reply]);

  const dedupedVerticalPages = useMemo(() => {
    if (!reply) return [];
    const seenPaths = new Set(
      [...curatedSolutions, ...planningSolutions, ...complementaryInfra].map((item) =>
        finderPagePath(item.targetUrl),
      ),
    );
    return (reply.verticalPages ?? []).filter((page) => {
      const normalized = finderPagePath(page.targetUrl);
      if (seenPaths.has(normalized)) return false;
      seenPaths.add(normalized);
      return true;
    });
  }, [reply, curatedSolutions, planningSolutions, complementaryInfra]);

  const selectedProductIds = useMemo(
    () => new Set(enquiryProducts.map((item) => item.id)),
    [enquiryProducts],
  );
  const selectedScopeSlugs = useMemo(
    () => new Set(selectedScopeCards.map((item) => item.cardSlug)),
    [selectedScopeCards],
  );

  const selectedProducts = enquiryProducts.map((product) => ({
    ...product,
    quantity: validProductQuantity(productQuantities[product.id], product.defaultQty),
  }));

  const handleToggleProductSelection = (
    product: CatalogProductRecommendationDto,
    quantity: number,
  ) => {
    if (formSubmitting) return;
    setProductQuantities((prev) => ({
      ...prev,
      [product.id]: String(validProductQuantity(prev[product.id], quantity)),
    }));
    setEnquiryProducts((prev) =>
      prev.some((item) => item.id === product.id)
        ? prev.filter((item) => item.id !== product.id)
        : [...prev, { id: product.id, name: product.name, slug: product.slug, defaultQty: quantity }],
    );
    setFormSubmittedCode(null);
  };

  const handleToggleScopeSelection = (card: Pick<CuratedSolutionDto, 'cardSlug' | 'title'>) => {
    if (formSubmitting) return;
    setSelectedScopeCards((prev) =>
      prev.some((item) => item.cardSlug === card.cardSlug)
        ? prev.filter((item) => item.cardSlug !== card.cardSlug)
        : [...prev, { cardSlug: card.cardSlug, title: card.title }],
    );
    setFormSubmittedCode(null);
  };

  const handleConsultationSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!formName.trim() || !formEmail.trim() || !formPhone.trim()) {
      setFormError('Please fill in your full name, official email, and mobile number.');
      formNameRef.current?.focus();
      return;
    }

    setFormSubmitting(true);
    setFormError(null);

    try {
      const selectedScopeDetails = selectedScopeCards.map((item) => item.title);
      const messageSections = [
        selectedProducts.length > 0
          ? `Selected products:\n- ${selectedProducts
              .map(({ id, name, quantity }) => `${quantity} x ${name} (Product ID: ${id})`)
              .join('\n- ')}`
          : '',
        selectedScopeDetails.length > 0
          ? `Selected Infrastructure Scope:\n- ${selectedScopeDetails.join('\n- ')}`
          : '',
        formMessage.trim(),
      ].filter(Boolean);

      const payload = {
        name: formName.trim(),
        email: formEmail.trim(),
        phone: formPhone.trim(),
        institutionName:
          formInstitution.trim() ||
          reply?.requirementSummary.institutionLabel ||
          'Educational Institution',
        designation: formDesignation.trim() || 'Institution Representative',
        location: formLocation.trim() || 'Not Specified',
        projectType: formProjectType,
        budget: formBudget || 'Under finalization',
        timeline: formTimeline || 'Next academic session',
        message: messageSections.join('\n\n') || 'Turnkey Campus Consultation',
        metadata: {
          site: 'main',
          traceId: reply?.traceId || `trace-${Date.now()}`,
          selectedSolutions: selectedScopeCards.map((item) => item.cardSlug),
          selectedProducts: selectedProducts.map(({ id, quantity }) => ({ productId: id, quantity })),
          source: 'solutions-finder-consultation',
        },
      };

      await api.post('/inquiries', payload);
      setEnquiryProducts([]);
      setSelectedScopeCards([]);
      setProductQuantities({});
      setFormMessage('');
      setFormBudget('');
      setFormTimeline('');

      const traceSuffix = (reply?.traceId || 'SM8F2A').slice(-6).toUpperCase();
      setFormSubmittedCode(`CM-TRACE-${traceSuffix}`);
    } catch (err) {
      const serverMsg =
        isAxiosError(err) && typeof err.response?.data?.error === 'string'
          ? err.response.data.error
          : null;
      setFormError(
        serverMsg || 'Failed to submit requirement. Please try again or contact us directly.',
      );
    } finally {
      setFormSubmitting(false);
    }
  };

  const pageTitle = reply?.requirementSummary.headline
    ? `${reply.requirementSummary.headline} | Find Solutions`
    : 'Find Institutional Solutions & Products';

  const productSection = productRecommendations &&
    (catalogUnavailable ||
      isPrimaryProductSearch ||
      Boolean(reply?.clarification?.trim()) ||
      hasDirectMatches ||
      relatedProducts.length > 0) && (
      <FinderProductRecommendations
        recommendations={productRecommendations}
        clarification={reply?.clarification}
        isRefining={searchState.isRefining}
        quantities={productQuantities}
        selectedIds={selectedProductIds}
        onQuantityChange={(productId, quantity) => {
          if (formSubmitting) return;
          userEditedQuantitiesRef.current.add(productId);
          setProductQuantities((prev) => ({ ...prev, [productId]: quantity }));
        }}
        onToggleSelect={handleToggleProductSelection}
        savedIds={wishlistProductIds}
        savingIds={savingProductIds}
        onToggleSave={handleToggleSaveProduct}
        isRetryingCatalog={isRetryingCatalog}
        onRetryCatalog={handleRetryCatalog}
        expansionStatus={expansionStatus}
        onLoadMore={handleLoadMoreProducts}
        onRestartSearch={handleRetrySearch}
        actionLabel="Add to quote"
        addedActionLabel="Added to quote"
        enquiryHref="#consultation-form"
        enquiryLabel="Continue to quote request"
      />
    );

  return (
    <div className="bg-slate-50 pb-16 font-sans text-slate-800">
      <Seo
        title={pageTitle}
        description="Search SchoolMart educational products, laboratory setups, furniture, and turnkey campus infrastructure."
        path="/find-solutions"
        noindex
      />

      <div className="mx-auto max-w-7xl space-y-6 px-4 pt-5 sm:space-y-8 sm:px-6 lg:px-8">
        {/* Top Search Header */}
        <section aria-label="Search SchoolMart solutions" className="w-full">
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="bg-cm-blue bg-gradient-to-r from-cm-blue-dark to-cm-blue px-4 py-5 sm:px-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h1 className="min-w-0 break-words font-poppins text-xl font-bold leading-snug tracking-[-0.02em] text-white sm:text-2xl lg:text-[26px]">
                  {reply && !isPrimaryProductSearch && reply.requirementSummary.headline
                    ? reply.requirementSummary.headline
                    : isPrimaryProductSearch
                      ? 'Product & solution search'
                      : 'Find Campus Solutions & Products'}
                </h1>

                <div className="flex items-center gap-2">
                  {wishlistCount > 0 && (
                    <Link
                      to="/my-account?tab=wishlist"
                      className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-white/35 bg-white/10 px-3 text-xs font-semibold text-white transition-colors hover:bg-white/20 sm:text-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cm-yellow"
                    >
                      <Heart aria-hidden="true" className="h-4 w-4 text-cm-yellow" />
                      <span>Saved ({wishlistCount})</span>
                    </Link>
                  )}

                  <button
                    ref={filterToggleRef}
                    type="button"
                    onClick={() => setFiltersOpen((prev) => !prev)}
                    aria-expanded={filtersOpen}
                    aria-controls="finder-filters"
                    className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-lg border border-white/40 px-3.5 text-sm font-semibold text-white transition-colors hover:bg-white/15 aria-expanded:bg-white/15 cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cm-yellow"
                  >
                    <SlidersHorizontal aria-hidden="true" className="h-4 w-4" />
                    <span>Filters</span>
                  </button>
                </div>
              </div>

              <form role="search" aria-label="Start a new search" onSubmit={handleTopSearchSubmit} className="mt-4 space-y-3">
                  <div className="flex items-center gap-2 rounded-xl bg-white p-1.5 shadow-sm sm:gap-3">
                    <Search aria-hidden="true" className="ml-2 h-5 w-5 shrink-0 text-cm-blue" />
                    <label htmlFor="finder-query" className="sr-only">
                      Describe what you need
                    </label>
                    <input
                      ref={topInputRef}
                      id="finder-query"
                      name="q"
                      type="search"
                      value={topQuery}
                      onChange={(event) => {
                        setTopQuery(event.currentTarget.value);
                        if (topValidationError) setTopValidationError('');
                      }}
                      placeholder="Describe what you need (e.g. 20 chairs for nursery, 40-seat AI lab)"
                      aria-invalid={Boolean(topValidationError) || undefined}
                      aria-describedby={topValidationError ? topErrorId : undefined}
                      className={`min-h-11 min-w-0 flex-1 rounded-md bg-white px-1 text-base text-slate-900 placeholder:text-slate-500 ${FOCUS_RING}`}
                    />
                    <button
                      type="submit"
                      disabled={searchState.isRefining}
                      className={`min-h-11 shrink-0 rounded-lg bg-cm-yellow px-4 text-sm font-bold text-slate-900 transition-colors hover:bg-[#F2C200] disabled:opacity-60 cursor-pointer sm:px-6 ${FOCUS_RING}`}
                    >
                      Search
                    </button>
                  </div>

                  {topValidationError && (
                    <p
                      id={topErrorId}
                      role="alert"
                      className="rounded-lg bg-rose-700/95 px-3 py-1.5 text-xs font-semibold text-white"
                    >
                      {topValidationError}
                    </p>
                  )}

                  {filtersOpen && (
                    <div
                      id="finder-filters"
                      onKeyDown={(event) => {
                        if (event.key === 'Escape') {
                          event.preventDefault();
                          setFiltersOpen(false);
                          filterToggleRef.current?.focus();
                        }
                      }}
                      className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
                    >
                      <div className="grid items-end gap-3 md:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)_auto]">
                        <div className="min-w-0">
                          <label
                            htmlFor="finder-institution"
                            className="mb-1.5 block text-sm font-semibold text-slate-700"
                          >
                            Institution Type
                          </label>
                          <FinderFilter
                            id="finder-institution"
                            value={normalizedRefineInstitution}
                            onChange={setRefineInstitution}
                          >
                            <SelectItem value="all">All Institutions</SelectItem>
                            {normalizedRefineInstitution !== 'all' &&
                              ![...higherEdInstitutions, ...otherInstitutions].some(
                                (item) => item.id === normalizedRefineInstitution,
                              ) && (
                                <SelectItem value={normalizedRefineInstitution}>
                                  {normalizedRefineInstitution}
                                </SelectItem>
                              )}
                            <SelectGroup>
                              <SelectLabel>Higher Education</SelectLabel>
                              {higherEdInstitutions.map((inst) => (
                                <SelectItem key={inst.id} value={inst.id}>
                                  {inst.label}
                                </SelectItem>
                              ))}
                            </SelectGroup>
                            {otherInstitutions.length > 0 && (
                              <SelectGroup>
                                <SelectLabel>Other Institutions</SelectLabel>
                                {otherInstitutions.map((inst) => (
                                  <SelectItem key={inst.id} value={inst.id}>
                                    {inst.label}
                                  </SelectItem>
                                ))}
                              </SelectGroup>
                            )}
                          </FinderFilter>
                        </div>

                        <div className="min-w-0">
                          <label
                            htmlFor="finder-category"
                            className="mb-1.5 block text-sm font-semibold text-slate-700"
                          >
                            Requirement Category &amp; Subcategory
                          </label>
                          <FinderFilter
                            id="finder-category"
                            value={refineCategory}
                            onChange={setRefineCategory}
                          >
                            <SelectItem value="all">All Categories &amp; Facilities</SelectItem>
                            {refineCategory !== 'all' &&
                              !categoriesList.some(
                                (cat) =>
                                  cat.id === refineCategoryId &&
                                  (!refineSubcategory ||
                                    cat.subcategories.includes(refineSubcategory)),
                              ) && (
                                <SelectItem value={refineCategory}>
                                  {refineSubcategory || refineCategoryId}
                                </SelectItem>
                              )}
                            {categoriesList.map((cat) => (
                              <SelectGroup key={cat.id}>
                                <SelectLabel>{cat.label}</SelectLabel>
                                <SelectItem value={cat.id}>
                                  All {cat.shortLabel || cat.label}
                                </SelectItem>
                                {cat.subcategories.map((sub) => (
                                  <SelectItem key={`${cat.id}::${sub}`} value={`${cat.id}::${sub}`}>
                                    {sub}
                                  </SelectItem>
                                ))}
                              </SelectGroup>
                            ))}
                          </FinderFilter>
                        </div>

                        <div className="flex flex-wrap gap-2">
                          <button
                            type="submit"
                            disabled={searchState.isRefining}
                            className={`min-h-11 rounded-lg bg-cm-blue px-5 text-sm font-semibold text-white transition-colors hover:bg-cm-blue-dark disabled:opacity-60 cursor-pointer ${FOCUS_RING}`}
                          >
                            Apply filters
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setRefineInstitution('all');
                              setRefineCategory('all');
                            }}
                            className={`min-h-11 rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer ${FOCUS_RING}`}
                          >
                            Reset filters
                          </button>
                        </div>
                      </div>
                    </div>
                  )}
                </form>
            </div>
          </div>
        </section>

        {/* Wishlist Save Status Announcement */}
        {wishlistNotice && (
          <div
            role="status"
            className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-blue-200 bg-blue-50 px-4 py-3 text-sm font-medium text-slate-900"
          >
            <span>{wishlistNotice}</span>
            <Link
              to="/my-account?tab=wishlist"
              className={`font-semibold text-cm-blue underline underline-offset-2 ${FOCUS_RING}`}
            >
              View saved wishlist
            </Link>
          </div>
        )}

        {/* EMPTY STATE */}
        {searchState.status === 'idle' && (
          <section
            aria-labelledby="empty-finder-title"
            className="rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-xs sm:p-10 space-y-5"
          >
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50 text-cm-blue">
              <Sparkles aria-hidden="true" className="h-6 w-6" />
            </div>
            <div className="mx-auto max-w-2xl space-y-2">
              <h2 id="empty-finder-title" className="font-poppins text-xl font-bold text-slate-900 sm:text-2xl">
                Start a product or campus setup search
              </h2>
              <p className="text-sm leading-relaxed text-slate-600">
                Describe quantities, classroom needs, or campus facilities in plain language, then refine interactively step by step. Your messages stay in session memory only.
              </p>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-600">
                Try an example search
              </p>
              <ul className="flex flex-wrap justify-center gap-2.5">
                {STARTER_PROMPTS.map((prompt) => (
                  <li key={prompt}>
                    <button
                      type="button"
                      disabled={searchState.isRefining}
                      onClick={() => {
                        setTopQuery(prompt);
                        startFreshSearch(prompt);
                      }}
                      className={`min-h-11 rounded-full border border-slate-300 bg-slate-50 px-4 py-2 text-xs font-semibold text-slate-800 transition-colors hover:border-cm-blue hover:bg-blue-50/70 hover:text-cm-blue disabled:opacity-60 cursor-pointer sm:text-sm ${FOCUS_RING}`}
                    >
                      {prompt}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          </section>
        )}

        {/* WAITING / LOADING STATE */}
        {searchState.status === 'loading' && (
          <div className="space-y-4">
            <div
              role="status"
              className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-medium text-slate-700"
            >
              Searching SchoolMart products and planning solutions…
            </div>
            <div aria-hidden="true" className="grid grid-cols-1 gap-6 motion-safe:animate-pulse md:grid-cols-3">
              {[1, 2, 3].map((item) => (
                <div key={item} className="h-72 rounded-xl border border-slate-200 bg-white" />
              ))}
            </div>
          </div>
        )}

        {/* ERROR & RETRY STATE */}
        {searchState.status === 'error' && searchState.error && (
          <section
            role="alert"
            className="space-y-4 rounded-2xl border border-red-200 bg-red-50 p-6 text-center sm:p-8"
          >
            <AlertCircle aria-hidden="true" className="mx-auto h-10 w-10 text-red-700" />
            <h2 className="font-poppins text-lg font-bold text-red-950 sm:text-xl">
              {searchState.error}
            </h2>
            <div className="flex flex-wrap justify-center gap-3">
              <button
                type="button"
                disabled={searchState.isRefining}
                onClick={handleRetrySearch}
                className={`min-h-11 rounded-lg bg-red-700 px-5 text-sm font-semibold text-white transition-colors hover:bg-red-800 disabled:opacity-60 cursor-pointer ${FOCUS_RING}`}
              >
                Retry search
              </button>
              <button
                type="button"
                onClick={handleStartOver}
                className={`min-h-11 rounded-lg border border-red-300 bg-white px-5 text-sm font-semibold text-red-900 transition-colors hover:bg-red-100 cursor-pointer ${FOCUS_RING}`}
              >
                Start over
              </button>
            </div>
          </section>
        )}

        {/* READY RESULTS */}
        {searchState.status === 'ready' && reply && (
          <>
            <FinderConversationPanel
              reply={reply}
              turns={turns}
              followUpText={followUpText}
              onFollowUpChange={(value) => {
                setFollowUpText(value);
                if (refineError) setRefineError(null);
              }}
              onFollowUpSubmit={handleFollowUpSubmit}
              onPickFollowUp={runFollowUpRefinement}
              onStartOver={handleStartOver}
              isRefining={searchState.isRefining}
              refineError={refineError}
            />

            {reply.unmatchedFallback && !isPrimaryProductSearch && (
              <div className="rounded-xl border border-slate-200 bg-white p-5 text-sm text-slate-700">
                <p>
                  {activeQuery?.category
                    ? `No direct package matched inside ${reply.requirementSummary.categoryLabel}.`
                    : 'No exact turnkey package matched your description.'}
                  {hasDirectMatches && ' Matching catalog products are shown below.'}
                </p>
                {activeQuery?.category && (
                  <button
                    type="button"
                    disabled={searchState.isRefining}
                    onClick={() => {
                      setRefineCategory('all');
                      startFreshSearch(activeQuery.query, {
                        institution: activeQuery.institution || 'all',
                        category: 'all',
                        subcategory: '',
                      });
                    }}
                    className={`mt-2 min-h-11 font-semibold text-slate-900 underline underline-offset-4 disabled:opacity-60 cursor-pointer ${FOCUS_RING}`}
                  >
                    Search across all categories
                  </button>
                )}
              </div>
            )}

            {isPrimaryProductSearch && productSection}

            {isPrimaryProductSearch && (
              <FinderPlanningOptions
                options={planningSolutions}
                selectedSlugs={selectedScopeSlugs}
                onToggleScope={handleToggleScopeSelection}
              />
            )}

            <FinderAlternativeSolutions
              solutions={curatedSolutions}
              categoryLabel={reply.requirementSummary.categoryLabel || 'Campus Solutions'}
              selectedSlugs={selectedScopeSlugs}
              onToggleScope={handleToggleScopeSelection}
              title={
                isPrimaryProductSearch
                  ? 'Alternative turnkey solutions'
                  : 'Recommended turnkey solutions'
              }
              subtitle={
                isPrimaryProductSearch
                  ? 'Complete room and setup packages if you prefer a bundled solution over individual products.'
                  : 'Explore the most relevant institutional packages aligned with your requirement.'
              }
              onRequestQuoteScroll={() =>
                document.getElementById('consultation-form')?.scrollIntoView({ behavior: 'smooth' })
              }
            />

            {!isPrimaryProductSearch && productSection}

            {!isPrimaryProductSearch && planningSolutions.length > 0 && (
              <FinderPlanningOptions
                options={planningSolutions}
                selectedSlugs={selectedScopeSlugs}
                onToggleScope={handleToggleScopeSelection}
              />
            )}

            <FinderRelatedPages pages={dedupedVerticalPages} />

            <FinderComplementaryExtras items={complementaryInfra} />

            <FinderCaseStudies caseStudies={reply.caseStudies ?? []} />
          </>
        )}

        {/* QUOTE & CONSULTATION REQUEST */}
        <section
          id="consultation-form"
          aria-labelledby="consultation-heading"
          className="scroll-mt-24 space-y-6 rounded-2xl border border-slate-300 bg-white p-5 shadow-sm sm:p-8"
        >
          <div className="flex flex-col justify-between gap-3 border-b border-slate-200 pb-4 sm:flex-row sm:items-end">
            <div>
              <h2 id="consultation-heading" className="font-poppins text-xl font-bold text-slate-900 sm:text-2xl">
                Your quote &amp; consultation request
              </h2>
              <p className="mt-1 max-w-3xl text-xs leading-relaxed text-slate-600 sm:text-sm">
                Add products and planning options across refinements, then send one institutional request.
              </p>
            </div>

            {wishlistCount > 0 && (
              <Link
                to="/request-quote?fromWishlist=true"
                className={`inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-lg border border-slate-300 bg-slate-50 px-3.5 text-xs font-semibold text-slate-800 hover:bg-slate-100 sm:text-sm ${FOCUS_RING}`}
              >
                <span>Quote saved wishlist items ({wishlistCount})</span>
                <ArrowRight aria-hidden="true" className="h-4 w-4" />
              </Link>
            )}
          </div>

          {(selectedProducts.length > 0 || selectedScopeCards.length > 0) && (
            <div className="grid gap-4 md:grid-cols-2">
              {selectedProducts.length > 0 && (
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                  <h3 className="text-sm font-semibold text-slate-900">
                    Products in your quote ({selectedProducts.length})
                  </h3>
                  <ul className="mt-2 divide-y divide-slate-200">
                    {selectedProducts.map((product) => (
                      <li
                        key={product.id}
                        className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm text-slate-700 sm:flex-nowrap"
                      >
                        <span className="min-w-0 flex-1 break-words font-medium text-slate-900">
                          {product.name}
                        </span>
                        <input
                          type="number"
                          min={1}
                          step={1}
                          aria-label={`Quote quantity for ${product.name}`}
                          value={productQuantities[product.id] ?? product.quantity}
                          onChange={(event) => {
                            const value = event.currentTarget.value;
                            userEditedQuantitiesRef.current.add(product.id);
                            setProductQuantities((prev) => ({ ...prev, [product.id]: value }));
                          }}
                          onBlur={() =>
                            setProductQuantities((prev) => ({
                              ...prev,
                              [product.id]: String(
                                validProductQuantity(prev[product.id], product.defaultQty),
                              ),
                            }))
                          }
                          className={`min-h-11 w-20 shrink-0 rounded-lg border border-slate-300 bg-white px-2.5 tabular-nums ${FOCUS_RING}`}
                        />
                        <button
                          type="button"
                          aria-label={`Remove ${product.name} from quote`}
                          onClick={() =>
                            setEnquiryProducts((prev) => prev.filter((item) => item.id !== product.id))
                          }
                          className={`min-h-11 shrink-0 rounded-lg px-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-200 hover:text-slate-950 cursor-pointer ${FOCUS_RING}`}
                        >
                          Remove
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {selectedScopeCards.length > 0 && (
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                  <h3 className="text-sm font-semibold text-slate-900">
                    Selected planning &amp; scope ({selectedScopeCards.length})
                  </h3>
                  <ul className="mt-2 divide-y divide-slate-200">
                    {selectedScopeCards.map(({ cardSlug, title }) => (
                      <li
                        key={cardSlug}
                        className="flex items-center justify-between gap-3 py-2 text-sm text-slate-700"
                      >
                        <span className="min-w-0 break-words font-medium text-slate-900">{title}</span>
                        <button
                          type="button"
                          aria-label={`Remove ${title} from quote scope`}
                          onClick={() => handleToggleScopeSelection({ cardSlug, title })}
                          className={`min-h-11 shrink-0 rounded-lg px-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-200 hover:text-slate-950 cursor-pointer ${FOCUS_RING}`}
                        >
                          Remove
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}

          {formSubmittedCode ? (
            <div
              role="status"
              className="space-y-3 rounded-xl border border-emerald-200 bg-emerald-50 p-6 text-center sm:p-8"
            >
              <CheckCircle2 aria-hidden="true" className="mx-auto h-12 w-12 text-emerald-700" />
              <h3 className="font-poppins text-xl font-bold text-emerald-950">
                Quote &amp; Requirement Submitted
              </h3>
              <p className="mx-auto max-w-lg text-sm leading-relaxed text-emerald-900">
                Our educational infrastructure specialists have received your requirement and will reach out within 24 business hours.
              </p>
              <div className="pt-1">
                <span className="inline-block rounded-md border border-emerald-300 bg-white px-3.5 py-1.5 font-mono text-xs font-bold text-emerald-900 shadow-2xs">
                  REFERENCE CODE: {formSubmittedCode}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setFormSubmittedCode(null)}
                className={`min-h-11 rounded-lg px-4 text-sm font-semibold text-emerald-950 underline underline-offset-4 cursor-pointer ${FOCUS_RING}`}
              >
                Start another quote request
              </button>
            </div>
          ) : (
            <LoginGate
              title="Please log in to submit your quote request"
              message="Create a free account or log in to share your selected items and campus requirement with our team."
            >
              <form onSubmit={handleConsultationSubmit} noValidate>
                <fieldset disabled={formSubmitting} className="min-w-0 space-y-5">
                  <legend className="sr-only">Institutional quote contact details</legend>

                  {formError && (
                    <div
                      role="alert"
                      className="rounded-lg border border-red-200 bg-red-50 p-3.5 text-xs font-semibold text-red-800 sm:text-sm"
                    >
                      {formError}
                    </div>
                  )}

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label htmlFor="quote-name" className="mb-1 block text-xs font-semibold text-slate-700">
                        Name <span aria-hidden="true">*</span>
                      </label>
                      <input
                        ref={formNameRef}
                        id="quote-name"
                        name="name"
                        type="text"
                        required
                        autoComplete="name"
                        value={formName}
                        onChange={(e) => setFormName(e.target.value)}
                        placeholder="e.g. Dr. Rajesh Sharma"
                        className={`min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 ${FOCUS_RING}`}
                      />
                    </div>

                    <div>
                      <label htmlFor="quote-institution" className="mb-1 block text-xs font-semibold text-slate-700">
                        Institution Name <span aria-hidden="true">*</span>
                      </label>
                      <input
                        id="quote-institution"
                        name="institutionName"
                        type="text"
                        required
                        autoComplete="organization"
                        value={formInstitution}
                        onChange={(e) => setFormInstitution(e.target.value)}
                        placeholder="e.g. Apex Institute of Technology"
                        className={`min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 ${FOCUS_RING}`}
                      />
                    </div>

                    <div>
                      <label htmlFor="quote-designation" className="mb-1 block text-xs font-semibold text-slate-700">
                        Designation
                      </label>
                      <input
                        id="quote-designation"
                        name="designation"
                        type="text"
                        value={formDesignation}
                        onChange={(e) => setFormDesignation(e.target.value)}
                        placeholder="e.g. Principal / Trustee / Director"
                        className={`min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 ${FOCUS_RING}`}
                      />
                    </div>

                    <div>
                      <label htmlFor="quote-email" className="mb-1 block text-xs font-semibold text-slate-700">
                        Email <span aria-hidden="true">*</span>
                      </label>
                      <input
                        id="quote-email"
                        name="email"
                        type="email"
                        required
                        autoComplete="email"
                        value={formEmail}
                        onChange={(e) => setFormEmail(e.target.value)}
                        placeholder="principal@institution.edu.in"
                        className={`min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 ${FOCUS_RING}`}
                      />
                    </div>

                    <div>
                      <label htmlFor="quote-phone" className="mb-1 block text-xs font-semibold text-slate-700">
                        Mobile Number <span aria-hidden="true">*</span>
                      </label>
                      <input
                        id="quote-phone"
                        name="phone"
                        type="tel"
                        required
                        autoComplete="tel"
                        value={formPhone}
                        onChange={(e) => setFormPhone(e.target.value)}
                        placeholder="+91 98765 43210"
                        className={`min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 ${FOCUS_RING}`}
                      />
                    </div>

                    <div>
                      <label htmlFor="quote-location" className="mb-1 block text-xs font-semibold text-slate-700">
                        Institution Location (City / State)
                      </label>
                      <input
                        id="quote-location"
                        name="location"
                        type="text"
                        value={formLocation}
                        onChange={(e) => setFormLocation(e.target.value)}
                        placeholder="e.g. Pune, Maharashtra"
                        className={`min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 ${FOCUS_RING}`}
                      />
                    </div>

                    <div>
                      <label htmlFor="quote-project-type" className="mb-1 block text-xs font-semibold text-slate-700">
                        Project Type
                      </label>
                      <select
                        id="quote-project-type"
                        name="projectType"
                        value={formProjectType}
                        onChange={(e) => setFormProjectType(e.target.value)}
                        className={`min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 ${FOCUS_RING}`}
                      >
                        <option value="New Campus">New Campus</option>
                        <option value="Existing Campus">Existing Campus</option>
                        <option value="Expansion">Expansion</option>
                        <option value="Upgrade">Upgrade / Modernisation</option>
                      </select>
                    </div>

                    <div>
                      <label htmlFor="quote-budget" className="mb-1 block text-xs font-semibold text-slate-700">
                        Approximate Budget (Optional)
                      </label>
                      <input
                        id="quote-budget"
                        name="budget"
                        type="text"
                        value={formBudget}
                        onChange={(e) => setFormBudget(e.target.value)}
                        placeholder="e.g. ₹25 Lakhs / Under finalization"
                        className={`min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 ${FOCUS_RING}`}
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label htmlFor="quote-timeline" className="mb-1 block text-xs font-semibold text-slate-700">
                        Project Timeline (Optional)
                      </label>
                      <input
                        id="quote-timeline"
                        name="timeline"
                        type="text"
                        value={formTimeline}
                        onChange={(e) => setFormTimeline(e.target.value)}
                        placeholder="e.g. Within 3 months / Next academic session"
                        className={`min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 ${FOCUS_RING}`}
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label htmlFor="quote-notes" className="mb-1 block text-xs font-semibold text-slate-700">
                        Additional Requirements
                      </label>
                      <textarea
                        id="quote-notes"
                        name="message"
                        rows={3}
                        value={formMessage}
                        onChange={(e) => setFormMessage(e.target.value)}
                        placeholder={
                          isPrimaryProductSearch
                            ? 'Add product specifications, delivery schedule, or finish preferences…'
                            : 'Outline room dimensions, capacity, or technical standards…'
                        }
                        className={`w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 ${FOCUS_RING}`}
                      />
                    </div>
                  </div>

                  <div className="flex flex-col items-center justify-between gap-3 border-t border-slate-100 pt-3 sm:flex-row">
                    <p className="text-xs text-slate-600">
                      Transmits directly to SchoolMart educational infrastructure specialists.
                    </p>

                    <button
                      type="submit"
                      disabled={formSubmitting}
                      className={`min-h-11 w-full rounded-lg bg-cm-blue px-8 py-2.5 text-sm font-bold text-white shadow-sm transition-colors hover:bg-cm-blue-dark disabled:opacity-50 cursor-pointer sm:w-auto ${FOCUS_RING}`}
                    >
                      {formSubmitting ? 'Submitting quote request…' : 'Submit quote request'}
                    </button>
                  </div>
                </fieldset>
              </form>
            </LoginGate>
          )}
        </section>

        {/* BESPOKE TENDER FALLBACK */}
        {reply?.unmatchedFallback &&
          !isPrimaryProductSearch &&
          !activeQuery?.category &&
          !hasDirectMatches &&
          !catalogUnavailable && (
            <section className="space-y-5 rounded-2xl border border-slate-800 bg-slate-900 p-6 text-white sm:p-8">
              <div className="flex items-start gap-3">
                <Building2 aria-hidden="true" className="mt-1 h-6 w-6 shrink-0 text-amber-400" />
                <div className="space-y-2">
                  <h2 className="font-poppins text-lg font-bold text-white sm:text-xl">
                    Custom Architectural &amp; Execution Scope
                  </h2>
                  <p className="max-w-3xl text-xs leading-relaxed text-slate-300 sm:text-sm">
                    Need tailored specifications beyond standard catalog items? Our engineering desk supports custom campus layouts, turnkey tenders, and compliance projects.
                  </p>
                </div>
              </div>

              <div className="flex flex-col items-center justify-between gap-4 border-t border-slate-800 pt-3 sm:flex-row">
                <p className="text-xs text-slate-300">
                  Have an existing tender document or floor plan? Connect with our team directly.
                </p>
                <Link
                  to="/contact-us?subject=Bespoke+Campus+Requirement"
                  className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-lg bg-amber-500 px-5 py-2.5 text-xs font-semibold text-slate-950 transition-colors hover:bg-amber-400 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300"
                >
                  <span>Contact bespoke desk</span>
                  <ExternalLink aria-hidden="true" className="h-3.5 w-3.5" />
                </Link>
              </div>
            </section>
          )}
      </div>

      <LoginPromptModal
        open={showLoginPrompt}
        onClose={() => setShowLoginPrompt(false)}
      />
    </div>
  );
}
