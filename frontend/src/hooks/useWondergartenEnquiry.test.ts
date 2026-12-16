import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import api from '@/api/client';
import { useWondergartenEnquiry } from './useWondergartenEnquiry';
import type { EnquiryInput } from '@/lib/wondergarten-enquiry';

const input: EnquiryInput = { name: 'Asha', email: 'asha@example.org', phone: '9876543210', institutionName: 'School', message: 'Please contact me', consent: true };
const options = { intent: 'demo' } as const;

describe('useWondergartenEnquiry', () => {
  beforeEach(() => { sessionStorage.clear(); localStorage.clear(); vi.restoreAllMocks(); });

  it('restores the submitted draft on return and clears it after a successful retry', async () => {
    const post = vi.spyOn(api, 'post').mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce({ data: { success: true } });
    const original = location.href;
    const first = renderHook(() => useWondergartenEnquiry(options, input));
    await act(async () => { await first.result.current.submit(); });
    first.unmount();
    sessionStorage.setItem('cm_token', 'token');
    const second = renderHook(() => useWondergartenEnquiry(options));
    expect(second.result.current.input).toEqual(input);
    await act(async () => { await second.result.current.submit(); });
    second.unmount();
    const retry = renderHook(() => useWondergartenEnquiry(options));
    await act(async () => { await retry.result.current.submit(); });
    expect(post.mock.calls[0][1]).toEqual(post.mock.calls[1][1]);
    expect(location.href).toBe(original);
    retry.unmount();
    expect(renderHook(() => useWondergartenEnquiry(options)).result.current.input.email).toBe('');
  });

  it('keeps explicitly carried input when changing selection over an older draft', async () => {
    const first = renderHook(() => useWondergartenEnquiry(options, input));
    await act(async () => { await first.result.current.submit(); });
    first.unmount();
    const current = { ...input, name: 'Current' };
    const next = renderHook(() => useWondergartenEnquiry(options, current, false));
    expect(next.result.current.input).toEqual(current);
  });

  it('requires authentication and retains the form', async () => {
    const post = vi.spyOn(api, 'post');
    const { result } = renderHook(() => useWondergartenEnquiry(options, input));
    await act(async () => { expect(await result.current.submit()).toBe(false); });
    expect(result.current.status).toBe('auth-required');
    expect(result.current.input).toEqual(input);
    expect(post).not.toHaveBeenCalled();
  });

  it('guards same-tick submits, reuses a failed payload and prevents repeats after success', async () => {
    sessionStorage.setItem('cm_token', 'token');
    let reject!: (error: Error) => void;
    const post = vi.spyOn(api, 'post').mockImplementationOnce(() => new Promise((_resolve, fail) => { reject = fail; })).mockResolvedValueOnce({ data: { success: true } });
    const { result } = renderHook(() => useWondergartenEnquiry(options, input));
    let first!: Promise<boolean>;
    act(() => { first = result.current.submit(); void result.current.submit(); });
    expect(post).toHaveBeenCalledTimes(1);
    await act(async () => { reject(new Error('offline')); await first; });
    expect(result.current.input).toEqual(input);
    expect(result.current.status).toBe('error');
    await act(async () => { await result.current.submit(); });
    expect(post).toHaveBeenCalledTimes(2);
    expect(post.mock.calls[1][1]).toEqual(post.mock.calls[0][1]);
    expect((post.mock.calls[0][1] as { clientRequestId: string }).clientRequestId).toMatch(/^[0-9a-f-]{36}$/);
    expect((post.mock.calls[0][1] as { attribution: { action: string } }).attribution.action).toBe('demo');
    await act(async () => { await result.current.submit(); });
    expect(result.current.status).toBe('success');
    expect(post).toHaveBeenCalledTimes(2);
  });

  it('generates a new request id for a changed payload and handles expired authentication', async () => {
    sessionStorage.setItem('cm_token', 'token');
    const post = vi.spyOn(api, 'post').mockRejectedValueOnce({ response: { status: 500 } }).mockRejectedValueOnce({ response: { status: 401 } });
    const { result } = renderHook(() => useWondergartenEnquiry(options, input));
    await act(async () => { await result.current.submit(); });
    act(() => result.current.setInput({ ...input, message: 'Changed' }));
    await act(async () => { await result.current.submit(); });
    await waitFor(() => expect(result.current.status).toBe('auth-required'));
    expect((post.mock.calls[0][1] as { clientRequestId: string }).clientRequestId).not.toBe((post.mock.calls[1][1] as { clientRequestId: string }).clientRequestId);
    expect(result.current.input.message).toBe('Changed');
  });
});
