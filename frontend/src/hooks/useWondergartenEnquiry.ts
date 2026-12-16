import { useCallback, useRef, useState } from 'react';
import api from '@/api/client';
import { getUserSession, getUserToken } from '@/lib/auth-session';
import { attributionFor } from '@/lib/enquiry-attribution';
import { emptyEnquiry, enquiryPayload, type EnquiryInput, type EnquiryOptions } from '@/lib/wondergarten-enquiry';

export type EnquiryStatus = 'idle' | 'submitting' | 'success' | 'error' | 'auth-required';

type Draft = { input: EnquiryInput; owner?: number; expires: number; requestId?: string; color?: string };

function restore(key: string): Draft | undefined {
  try {
    const draft: Draft | null = JSON.parse(sessionStorage.getItem(key) || 'null');
    if (draft?.input && draft.expires > Date.now() && (!draft.owner || draft.owner === getUserSession()?.id)) return draft;
    sessionStorage.removeItem(key);
  } catch { /* Storage is optional. */ }
}

function save(key: string, draft?: Draft) {
  try {
    if (draft) sessionStorage.setItem(key, JSON.stringify(draft));
    else sessionStorage.removeItem(key);
  } catch { /* Keep in-memory retry working in private mode. */ }
}

/** Remount for a different selection. Only submitted drafts survive a same-tab sign-in. */
export function useWondergartenEnquiry(options: EnquiryOptions, initialInput: EnquiryInput = emptyEnquiry, restoreDraft = true) {
  const storageKey = JSON.stringify(['wg-enquiry', location.pathname, options.intent, options.selection?.kind, options.selection?.id]);
  const [draft] = useState(() => restoreDraft ? restore(storageKey) : undefined);
  const [input, setInput] = useState<EnquiryInput>(() => ({ ...(draft?.input ?? initialInput) }));
  const restored = useRef(draft);
  const [status, setStatus] = useState<EnquiryStatus>('idle');
  const [error, setError] = useState<string | null>(null);
  const pending = useRef(false);
  const succeeded = useRef(false);
  const attempt = useRef<{ key: string; body: Record<string, unknown> } | null>(null);

  const submit = useCallback(async (): Promise<boolean> => {
    if (pending.current || succeeded.current) return false;
    // Lock before validation, state updates or network work so same-tick calls cannot race.
    pending.current = true;
    try {
      const payload = enquiryPayload(input, options);
      const expires = Date.now() + 15 * 60_000;
      const attribution = attributionFor('/inquiries', undefined, options.intent);
      const key = JSON.stringify({ payload, attribution });
      if (!attempt.current || attempt.current.key !== key) {
        const previous = restored.current;
        restored.current = undefined;
        const clientRequestId = previous?.requestId && previous.color === options.color && JSON.stringify(previous.input) === JSON.stringify(input)
          ? previous.requestId : crypto.randomUUID();
        attempt.current = { key, body: { ...payload, attribution, clientRequestId } };
      }
      save(storageKey, { input, expires, color: options.color, owner: getUserSession()?.id, requestId: attempt.current.body.clientRequestId as string });
      if (!getUserToken()) {
        setStatus('auth-required');
        setError('Please sign in to send your enquiry.');
        return false;
      }
      setStatus('submitting');
      setError(null);
      await api.post('/inquiries', attempt.current.body);
      succeeded.current = true;
      save(storageKey);
      setStatus('success');
      return true;
    } catch (cause: unknown) {
      const responseStatus = (cause as { response?: { status?: number } })?.response?.status;
      setStatus(responseStatus === 401 ? 'auth-required' : 'error');
      setError(responseStatus === 401 ? 'Please sign in to send your enquiry.' : cause instanceof Error && !('response' in cause) && !('request' in cause) ? cause.message : 'Unable to send your enquiry. Please try again.');
      return false;
    } finally {
      pending.current = false;
    }
  }, [input, options, storageKey]);

  const reset = useCallback(() => {
    if (pending.current) return;
    succeeded.current = false;
    attempt.current = null;
    restored.current = undefined;
    save(storageKey);
    setInput({ ...emptyEnquiry });
    setStatus('idle');
    setError(null);
  }, [storageKey]);

  // Render the shared Login in place with this callback. The main host has separate storage.
  const onAuthenticated = useCallback(() => {
    setStatus('idle');
    setError(null);
  }, []);
  return { input, setInput, status, error, submit, reset, onAuthenticated };
}
