import { useCallback, useRef, useState } from 'react';
import api from '@/api/client';
import { getUserToken } from '@/lib/auth-session';
import { attributionFor } from '@/lib/enquiry-attribution';
import { emptyEnquiry, enquiryPayload, type EnquiryInput, type EnquiryOptions } from '@/lib/wondergarten-enquiry';

export type EnquiryStatus = 'idle' | 'submitting' | 'success' | 'error' | 'auth-required';

/** Retains the form and request identity across failed attempts. */
export function useWondergartenEnquiry(options: EnquiryOptions, initialInput: EnquiryInput = emptyEnquiry) {
  const [input, setInput] = useState<EnquiryInput>(() => ({ ...initialInput }));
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
      if (!getUserToken()) {
        setStatus('auth-required');
        setError('Please sign in to send your enquiry.');
        return false;
      }
      const attribution = attributionFor('/inquiries', undefined, options.intent);
      const key = JSON.stringify({ payload, attribution });
      if (!attempt.current || attempt.current.key !== key) {
        attempt.current = { key, body: { ...payload, attribution, clientRequestId: crypto.randomUUID() } };
      }
      setStatus('submitting');
      setError(null);
      await api.post('/inquiries', attempt.current.body);
      succeeded.current = true;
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
  }, [input, options]);

  const reset = useCallback(() => {
    if (pending.current) return;
    succeeded.current = false;
    attempt.current = null;
    setInput({ ...emptyEnquiry });
    setStatus('idle');
    setError(null);
  }, []);

  return { input, setInput, status, error, submit, reset };
}
