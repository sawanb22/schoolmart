import React, { useId, useRef } from 'react';
import { HelpCircle, Loader2, MessageSquareText, RotateCcw, SendHorizontal, Sparkles } from 'lucide-react';
import type { FinderReply } from '@/api/finder';

export interface FinderConversationTurn {
  id: string;
  query: string;
  requestedQuantity?: number | null;
}

export interface FinderConversationPanelProps {
  reply: FinderReply;
  turns: readonly FinderConversationTurn[];
  followUpText: string;
  onFollowUpChange: (value: string) => void;
  onFollowUpSubmit: (event: React.FormEvent<HTMLFormElement>) => void;
  onPickFollowUp: (suggestion: string) => void;
  onStartOver: () => void;
  isRefining: boolean;
  refineError?: string | null;
}

const FOCUS_RING =
  'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900';

export function FinderConversationPanel({
  reply,
  turns,
  followUpText,
  onFollowUpChange,
  onFollowUpSubmit,
  onPickFollowUp,
  onStartOver,
  isRefining,
  refineError,
}: FinderConversationPanelProps) {
  const inputId = useId();
  const errorId = useId();
  const clarificationId = useId();
  const inputRef = useRef<HTMLInputElement>(null);

  const summary = reply.requirementSummary;
  const followUps = Array.isArray(reply.followUps) ? reply.followUps.filter((item) => item && item.trim()) : [];
  const requestedQuantity = reply.productRecommendations?.requestedQuantity;

  const summaryHeading =
    summary.headline?.trim() ||
    (summary.institutionLabel && summary.institutionLabel !== 'All Educational Institutions'
      ? `Solutions for ${summary.institutionLabel}`
      : 'Tailored recommendations');

  const summaryNarrative = reply.crossCategoryMatch
    ? 'We found matching options outside the selected category based on your description.'
    : summary.narrative?.trim() ||
      (summary.categoryLabel
        ? `Showing relevant options for ${summary.categoryLabel.toLowerCase()}.`
        : 'Showing the closest catalog and planning matches for your request.');

  const describedByIds = [
    reply.clarification ? clarificationId : undefined,
    refineError ? errorId : undefined,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <section
      aria-labelledby="conversation-summary-title"
      className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-6 space-y-4"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-slate-600">
            <span className="inline-flex items-center gap-1.5 text-slate-800">
              <MessageSquareText aria-hidden="true" className="h-4 w-4 text-slate-600" />
              Search summary
            </span>
            {summary.institutionLabel && summary.institutionLabel !== 'All Educational Institutions' && (
              <span className="rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-slate-700">
                {summary.institutionLabel}
              </span>
            )}
            {summary.subcategoryLabel ? (
              <span className="rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-slate-700">
                {summary.subcategoryLabel}
              </span>
            ) : (
              summary.categoryLabel && (
                <span className="rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-slate-700">
                  {summary.categoryLabel}
                </span>
              )
            )}
            {requestedQuantity != null && requestedQuantity > 0 && (
              <span className="rounded-md border border-amber-200 bg-amber-50 px-2 py-0.5 font-bold tabular-nums text-amber-900">
                Qty: {requestedQuantity}
              </span>
            )}
          </div>

          <h2 id="conversation-summary-title" className="font-poppins text-lg font-bold text-slate-900 sm:text-xl">
            {summaryHeading}
          </h2>
          <p className="max-w-3xl text-sm leading-relaxed text-slate-700">{summaryNarrative}</p>
        </div>

        <button
          type="button"
          onClick={onStartOver}
          className={`inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-50 cursor-pointer sm:text-sm ${FOCUS_RING}`}
        >
          <RotateCcw aria-hidden="true" className="h-3.5 w-3.5" />
          <span>Start over</span>
        </button>
      </div>

      {turns.length > 0 && (
        <div className="rounded-xl border border-slate-200/80 bg-slate-50 px-3.5 py-2.5">
          <span className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1.5">
            In-session conversation ({turns.length} {turns.length === 1 ? 'step' : 'steps'})
          </span>
          <ol className="flex flex-wrap items-center gap-2 text-xs text-slate-700">
            {turns.map((turn, idx) => (
              <li
                key={turn.id}
                className={`inline-flex max-w-full items-center gap-1.5 rounded-lg border px-2.5 py-1 ${
                  idx === turns.length - 1
                    ? 'border-slate-300 bg-white font-semibold text-slate-900 shadow-2xs'
                    : 'border-slate-200 bg-slate-100/80 text-slate-600'
                }`}
              >
                <span className="tabular-nums text-slate-500">{idx + 1}.</span>
                <span className="break-words">{turn.query}</span>
              </li>
            ))}
          </ol>
        </div>
      )}

      {reply.clarification && reply.clarification.trim() && (
        <div
          id={clarificationId}
          className="flex flex-col gap-2 rounded-xl border border-amber-300 bg-amber-50/90 p-3.5 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex items-start gap-2.5">
            <HelpCircle aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0 text-amber-800" />
            <div className="space-y-0.5">
              <p className="text-xs font-bold uppercase tracking-wider text-amber-900">
                Help us narrow this down
              </p>
              <p className="text-sm font-medium leading-relaxed text-slate-900">{reply.clarification}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => inputRef.current?.focus()}
            className={`inline-flex min-h-11 shrink-0 items-center justify-center rounded-lg border border-amber-400 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-900 hover:bg-amber-100/50 cursor-pointer ${FOCUS_RING}`}
          >
            Reply below
          </button>
        </div>
      )}

      <form
        aria-label="Follow-up search refinement"
        onSubmit={onFollowUpSubmit}
        className="space-y-2.5 border-t border-slate-100 pt-4"
      >
        <label htmlFor={inputId} className="block text-xs font-semibold text-slate-800 sm:text-sm">
          Continue refining (keeps your context in memory)
        </label>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <input
            ref={inputRef}
            id={inputId}
            name="followUp"
            type="text"
            value={followUpText}
            onChange={(event) => onFollowUpChange(event.currentTarget.value)}
            placeholder="e.g. make that 30, wooden only"
            maxLength={300}
            aria-invalid={Boolean(refineError) || undefined}
            aria-describedby={describedByIds || undefined}
            className={`min-h-11 min-w-0 flex-1 rounded-xl border border-slate-300 bg-white px-3.5 text-base text-slate-900 placeholder:text-slate-500 ${FOCUS_RING}`}
          />
          <button
            type="submit"
            disabled={isRefining}
            className={`inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-slate-900 px-5 text-sm font-semibold text-white transition-colors hover:bg-slate-800 disabled:opacity-60 cursor-pointer ${FOCUS_RING}`}
          >
            {isRefining ? (
              <>
                <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" />
                <span>Updating…</span>
              </>
            ) : (
              <>
                <SendHorizontal aria-hidden="true" className="h-4 w-4" />
                <span>Update results</span>
              </>
            )}
          </button>
        </div>

        {refineError && (
          <p id={errorId} role="alert" className="text-xs font-semibold text-red-700 sm:text-sm">
            {refineError}
          </p>
        )}
      </form>

      {followUps.length > 0 && (
        <div className="space-y-2 pt-1">
          <span className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
            <Sparkles aria-hidden="true" className="h-3.5 w-3.5 text-amber-600" />
            Suggested refinements
          </span>
          <ul className="flex flex-wrap gap-2">
            {followUps.map((suggestion) => (
              <li key={suggestion}>
                <button
                  type="button"
                  disabled={isRefining}
                  onClick={() => onPickFollowUp(suggestion)}
                  className={`min-h-11 rounded-full border border-slate-300 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-800 transition-colors hover:border-slate-500 hover:bg-slate-100 disabled:opacity-60 cursor-pointer sm:text-sm ${FOCUS_RING}`}
                >
                  {suggestion}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
