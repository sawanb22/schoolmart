import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import api from '@/api/client';
import type { WgPlannerInputState } from '@/components/wondergarten/contracts';
import { emptyEnquiry, type EnquiryInput, type EnquiryOptions } from '@/lib/wondergarten-enquiry';
import { useWondergartenEnquiry } from './useWondergartenEnquiry';

const contact: EnquiryInput = {
  name: 'Asha Rao',
  email: 'asha.rao@example.org',
  phone: '+91 9876543210',
  institutionName: 'Little Oaks Trust',
  message: 'Please share a quote.',
  consent: true,
};

const plannerState: WgPlannerInputState = {
  projectType: 'New Preschool / Kindergarten',
  studentCapacity: '40–80 students',
  floorArea: '1,200–2,500 sq ft',
  classroomCount: '3–5 classrooms',
  requiredRooms: ['Wonder Room', 'Story Room'],
  budgetRange: '₹10–25 Lakhs',
  notes: 'South courtyard play access available.',
};

const plannerInput: EnquiryInput = {
  ...contact,
  message: '',
  planner: plannerState,
};

function packageOptions(
  id = 'signature-wing-setup',
  label = 'Signature Kindergarten Wing',
): EnquiryOptions {
  return {
    intent: 'planner',
    selection: { kind: 'package', id, label },
  };
}

const plannerOptions: EnquiryOptions = { intent: 'planner' };

function productOptions(id = '42', label = 'Birch Activity Table'): EnquiryOptions {
  return {
    intent: 'quote',
    selection: { kind: 'product', id, label },
  };
}

type SelectionCase = {
  name: string;
  options: EnquiryOptions;
  input: EnquiryInput;
  url: string;
};

const selectionCases: SelectionCase[] = [
  {
    name: 'package',
    options: packageOptions(),
    input: plannerInput,
    url: '/kindergarten-planner?package=signature-wing-setup',
  },
  {
    name: 'planner',
    options: plannerOptions,
    input: plannerInput,
    url: '/kindergarten-planner',
  },
  {
    name: 'product',
    options: productOptions(),
    input: contact,
    url: '/request-quote?product=42',
  },
];

type SelectionTransition = {
  name: string;
  from: SelectionCase;
  to: SelectionCase;
  absentFromTarget: string[];
  presentInTarget: string[];
};

const selectionTransitions: SelectionTransition[] = [
  {
    name: 'package to a different package',
    from: {
      name: 'signature package',
      options: packageOptions(),
      input: plannerInput,
      url: '/kindergarten-planner?package=signature-wing-setup',
    },
    to: {
      name: 'foundation package',
      options: packageOptions('foundation-starter-kit', 'Foundation Starter Kit'),
      input: plannerInput,
      url: '/kindergarten-planner?package=foundation-starter-kit',
    },
    absentFromTarget: ['Signature Kindergarten Wing', 'signature-wing-setup'],
    presentInTarget: ['Selected package: Foundation Starter Kit (foundation-starter-kit)'],
  },
  {
    name: 'package to the general planner',
    from: {
      name: 'signature package',
      options: packageOptions(),
      input: plannerInput,
      url: '/kindergarten-planner?package=signature-wing-setup',
    },
    to: {
      name: 'general planner',
      options: plannerOptions,
      input: plannerInput,
      url: '/kindergarten-planner',
    },
    absentFromTarget: ['Selected package:', 'Signature Kindergarten Wing', 'signature-wing-setup'],
    presentInTarget: ['Kindergarten project brief', 'Required rooms: Wonder Room, Story Room'],
  },
  {
    name: 'general planner to a package',
    from: {
      name: 'general planner',
      options: plannerOptions,
      input: plannerInput,
      url: '/kindergarten-planner',
    },
    to: {
      name: 'signature package',
      options: packageOptions(),
      input: plannerInput,
      url: '/kindergarten-planner?package=signature-wing-setup',
    },
    absentFromTarget: [],
    presentInTarget: ['Selected package: Signature Kindergarten Wing (signature-wing-setup)'],
  },
  {
    name: 'product to a different product',
    from: {
      name: 'birch product',
      options: productOptions('42', 'Birch Activity Table'),
      input: contact,
      url: '/request-quote?product=42',
    },
    to: {
      name: 'maple product',
      options: productOptions('43', 'Maple Reading Nook'),
      input: contact,
      url: '/request-quote?product=43',
    },
    absentFromTarget: ['Birch Activity Table', '(42)'],
    presentInTarget: ['Selected product: Maple Reading Nook (43)'],
  },
];

type EnquiryBody = {
  message: string;
  clientRequestId: string;
  name: string;
  email: string;
  phone: string;
  projectType?: string;
  budget?: string;
};

function expectPrivateUrl(href: string, input: EnquiryInput) {
  expect(location.href).toBe(href);
  const values = [
    input.name,
    input.email,
    input.phone,
    input.institutionName,
    input.message,
    input.planner?.notes,
  ].filter((value): value is string => Boolean(value));
  for (const value of values) {
    expect(href).not.toContain(value);
    expect(href).not.toContain(encodeURIComponent(value));
  }
}

describe('useWondergartenEnquiry selection cases', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    sessionStorage.clear();
    localStorage.clear();
    sessionStorage.setItem('cm_token', 'test-token');
    sessionStorage.setItem(
      'cm_user',
      JSON.stringify({ id: 12, name: 'Test Buyer', email: 'buyer@example.org', role: 'user' }),
    );
    window.history.replaceState({}, '', '/');
  });

  it.each(selectionCases)(
    'restores the $name draft and retries an unchanged payload with the same request ID',
    async ({ options, input, url }) => {
      window.history.replaceState({}, '', url);
      const href = location.href;
      const post = vi
        .spyOn(api, 'post')
        .mockRejectedValueOnce(new Error('offline'))
        .mockResolvedValueOnce({ data: { success: true } });

      const first = renderHook(() => useWondergartenEnquiry(options, input));
      await act(async () => {
        expect(await first.result.current.submit()).toBe(false);
      });
      const failedBody = post.mock.calls[0][1] as EnquiryBody;
      expect(first.result.current.status).toBe('error');
      expect(first.result.current.input).toEqual(input);
      expectPrivateUrl(href, input);
      first.unmount();

      const retry = renderHook(() => useWondergartenEnquiry(options));
      expect(retry.result.current.input).toEqual(input);
      await act(async () => {
        expect(await retry.result.current.submit()).toBe(true);
      });
      expect(retry.result.current.status).toBe('success');
      expect(post).toHaveBeenCalledTimes(2);

      const retriedBody = post.mock.calls[1][1] as EnquiryBody;
      expect(retriedBody).toEqual(failedBody);
      expect(retriedBody.clientRequestId).toBe(failedBody.clientRequestId);
      expectPrivateUrl(href, input);
      retry.unmount();
    },
  );

  it.each(selectionTransitions)(
    'keeps drafts and request IDs isolated when switching $name',
    async ({ from, to, absentFromTarget, presentInTarget }) => {
      window.history.replaceState({}, '', from.url);
      const sourceHref = location.href;
      const post = vi
        .spyOn(api, 'post')
        .mockRejectedValueOnce({ response: { status: 500 } })
        .mockResolvedValueOnce({ data: { success: true } });

      const first = renderHook(() => useWondergartenEnquiry(from.options, from.input));
      await act(async () => {
        expect(await first.result.current.submit()).toBe(false);
      });
      const previousBody = post.mock.calls[0][1] as EnquiryBody;
      expect(first.result.current.status).toBe('error');
      expectPrivateUrl(sourceHref, from.input);
      first.unmount();

      window.history.replaceState({}, '', to.url);
      const targetHref = location.href;
      const next = renderHook(() => useWondergartenEnquiry(to.options));
      expect(next.result.current.input).toEqual(emptyEnquiry);
      act(() => next.result.current.setInput(to.input));
      await act(async () => {
        expect(await next.result.current.submit()).toBe(true);
      });
      expect(next.result.current.status).toBe('success');

      const nextBody = post.mock.calls[1][1] as EnquiryBody;
      expect(nextBody.clientRequestId).not.toBe(previousBody.clientRequestId);
      expect(nextBody.clientRequestId).toMatch(/^[0-9a-f-]{36}$/);
      for (const text of absentFromTarget) {
        expect(nextBody.message).not.toContain(text);
      }
      for (const text of presentInTarget) {
        expect(nextBody.message).toContain(text);
      }
      expectPrivateUrl(targetHref, to.input);
      next.unmount();
    },
  );

  it('keeps carried planner input and a fresh request ID when clearing a package over older drafts', async () => {
    window.history.replaceState({}, '', '/kindergarten-planner');
    const plannerHref = location.href;
    const post = vi
      .spyOn(api, 'post')
      .mockRejectedValueOnce(new Error('offline'))
      .mockRejectedValueOnce({ response: { status: 500 } })
      .mockResolvedValueOnce({ data: { success: true } });

    const olderPlanner = renderHook(() => useWondergartenEnquiry(plannerOptions, plannerInput));
    await act(async () => {
      expect(await olderPlanner.result.current.submit()).toBe(false);
    });
    const plannerBody = post.mock.calls[0][1] as EnquiryBody;
    expectPrivateUrl(plannerHref, plannerInput);
    olderPlanner.unmount();

    window.history.replaceState({}, '', '/kindergarten-planner?package=signature-wing-setup');
    const packageHref = location.href;
    const packageDraft = renderHook(() =>
      useWondergartenEnquiry(packageOptions(), plannerInput),
    );
    await act(async () => {
      expect(await packageDraft.result.current.submit()).toBe(false);
    });
    const packageBody = post.mock.calls[1][1] as EnquiryBody;
    expectPrivateUrl(packageHref, plannerInput);
    packageDraft.unmount();

    window.history.replaceState({}, '', '/kindergarten-planner');
    const clearedHref = location.href;
    const carriedInput: EnquiryInput = {
      ...plannerInput,
      planner: {
        ...plannerState,
        notes: 'Carried after clearing the package.',
      },
    };
    const cleared = renderHook(() =>
      useWondergartenEnquiry(plannerOptions, carriedInput, false),
    );
    expect(cleared.result.current.input).toEqual(carriedInput);
    await act(async () => {
      expect(await cleared.result.current.submit()).toBe(true);
    });

    const clearedBody = post.mock.calls[2][1] as EnquiryBody;
    expect(clearedBody.clientRequestId).not.toBe(plannerBody.clientRequestId);
    expect(clearedBody.clientRequestId).not.toBe(packageBody.clientRequestId);
    expect(clearedBody.clientRequestId).toMatch(/^[0-9a-f-]{36}$/);
    expect(clearedBody.message).toContain('Carried after clearing the package.');
    expect(clearedBody.message).not.toContain('South courtyard play access available.');
    expect(clearedBody.message).not.toContain('Selected package:');
    expect(clearedBody.message).not.toContain('Signature Kindergarten Wing');
    expectPrivateUrl(clearedHref, carriedInput);
    cleared.unmount();
  });

  it('replaces the failed request when a different product is selected on the same mounted hook', async () => {
    window.history.replaceState({}, '', '/request-quote?product=42');
    const firstHref = location.href;
    const post = vi
      .spyOn(api, 'post')
      .mockRejectedValueOnce({ response: { status: 500 } })
      .mockResolvedValueOnce({ data: { success: true } });

    const { result, rerender, unmount } = renderHook(
      ({ options }: { options: EnquiryOptions }) => useWondergartenEnquiry(options, contact),
      { initialProps: { options: productOptions('42', 'Birch Activity Table') } },
    );
    await act(async () => {
      expect(await result.current.submit()).toBe(false);
    });
    const firstBody = post.mock.calls[0][1] as EnquiryBody;
    expect(firstBody.message).toContain('Selected product: Birch Activity Table (42)');
    expectPrivateUrl(firstHref, contact);

    window.history.replaceState({}, '', '/request-quote?product=43');
    const secondHref = location.href;
    rerender({ options: productOptions('43', 'Maple Reading Nook') });
    await act(async () => {
      expect(await result.current.submit()).toBe(true);
    });

    const secondBody = post.mock.calls[1][1] as EnquiryBody;
    expect(secondBody.clientRequestId).not.toBe(firstBody.clientRequestId);
    expect(secondBody.message).toContain('Selected product: Maple Reading Nook (43)');
    expect(secondBody.message).not.toContain('Birch Activity Table');
    expect(secondBody.message).not.toContain('(42)');
    expectPrivateUrl(secondHref, contact);
    unmount();
  });
});
