// @vitest-environment jsdom
// @vitest-environment-options {"url":"https://wondergarten.schoolmart.in/contact"}
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import api from '@/api/client';
import { setUserSession } from '@/lib/auth-session';
import { recordVisit } from '@/lib/enquiry-attribution';
import { ContactEditor } from '@/admin/components/wondergarten/ContactEditor';
import { ContactPage } from './ContactPage';
import {
  CONTACT_FIELD,
  CONTACT_ROUTE,
  CONTACT_SLUG,
  DEFAULT_WG_CONTACT_CONFIG,
  contactConfig,
} from './contactConfig';
import {
  extractRuleBlocks,
  extractRuleSelectors,
  splitTopLevelSelectors,
} from './cssTestHelpers';

const NODE_FS_SPECIFIER = 'node:fs';
const NODE_PATH_SPECIFIER = 'node:path';
const NODE_PROCESS_SPECIFIER = 'node:process';

vi.mock('@/hooks/useWondergartenNavigation', () => ({
  useWondergartenNavigation: () => ({
    publishedPaths: new Set([
      '/',
      '/contact',
      '/contact-us',
      '/request-quote',
      '/kindergarten-planner',
    ]),
  }),
}));

function renderContactPage(props: Partial<Parameters<typeof ContactPage>[0]> = {}) {
  return render(
    <MemoryRouter initialEntries={[CONTACT_ROUTE]}>
      <ContactPage {...props} />
    </MemoryRouter>
  );
}

describe('ContactPage', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
    sessionStorage.clear();
    window.history.replaceState({}, '', CONTACT_ROUTE);
    recordVisit(new URL('https://wondergarten.schoolmart.in/contact?utm_source=test'));
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('uses /contact, wondergartenContact, clean Schoolmart links, and zero /p/ URLs', () => {
    expect(CONTACT_ROUTE).toBe('/contact');
    expect(CONTACT_SLUG).toBe('wondergarten-page-contact');
    expect(CONTACT_FIELD).toBe('wondergartenContact');

    const { container } = renderContactPage({
      pageData: {
        [CONTACT_FIELD]: {
          channels: {
            items: [
              ...DEFAULT_WG_CONTACT_CONFIG.channels.items,
              {
                id: 'legacy-bad',
                type: 'link',
                label: 'Legacy link',
                value: 'Legacy',
                description: '',
                href: '/p/legacy-page',
                visible: true,
              },
            ],
          },
          closing: {
            primaryCta: {
              label: 'Open Kindergarten Planner',
              href: '/kindergarten-planner',
              visible: true,
            },
            secondaryCta: {
              label: 'Schoolmart General Contact',
              href: '/contact-us',
              visible: true,
            },
          },
        },
      },
    });

    expect(container.querySelectorAll('h1')).toHaveLength(1);
    expect(
      screen.getByRole('heading', {
        level: 1,
        name: /Speak With Our Kindergarten/i,
      })
    ).toBeInTheDocument();

    expect(screen.getByRole('link', { name: /^\+91 99661 09191$/ })).toHaveAttribute(
      'href',
      'tel:+919966109191'
    );
    expect(screen.getByRole('link', { name: /Chat on WhatsApp/i })).toHaveAttribute(
      'href',
      expect.stringContaining('https://wa.me/919966109191')
    );
    expect(screen.getByRole('link', { name: /info@schoolmart\.in/i })).toHaveAttribute(
      'href',
      'mailto:info@schoolmart.in'
    );
    expect(screen.getByText('Legacy')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Legacy' })).toBeNull();

    const schoolmartLink = screen.getByRole('link', {
      name: 'Schoolmart General Contact',
    });
    expect(schoolmartLink.getAttribute('href')).toContain(
      'https://schoolmart.in/contact-us'
    );
    expect(schoolmartLink.getAttribute('href')).toContain('wg-ref=%2Fcontact');

    container.querySelectorAll('a').forEach((anchor) => {
      expect(anchor.getAttribute('href') || '').not.toContain('/p/');
    });
  });

  it('defers errors until interaction, focuses the first invalid control on submit, and preserves inputs', () => {
    renderContactPage();

    const nameInput = screen.getByLabelText(/Your full name/i) as HTMLInputElement;
    const emailInput = screen.getByLabelText(/Email address/i) as HTMLInputElement;
    const phoneInput = screen.getByLabelText(/Phone number/i) as HTMLInputElement;
    const messageInput = screen.getByLabelText(/Project or enquiry details/i) as HTMLTextAreaElement;
    const consentInput = screen.getByLabelText(/I agree to Schoolmart/i) as HTMLInputElement;

    expect(nameInput).toHaveAttribute('aria-invalid', 'false');
    expect(emailInput).toHaveAttribute('aria-invalid', 'false');

    fireEvent.change(nameInput, { target: { value: 'Anita Rao' } });
    fireEvent.change(emailInput, { target: { value: 'bad-email' } });
    fireEvent.blur(emailInput);

    expect(emailInput).toHaveAttribute('aria-invalid', 'true');
    expect(emailInput).toHaveAccessibleDescription(
      /Enter an email address in the format you@example\.com\./i
    );
    expect(
      within(emailInput.closest('.wg-contact-field')!).getByText(
        'Enter an email address in the format you@example.com.'
      )
    ).toBeInTheDocument();

    fireEvent.submit(
      screen.getByRole('button', { name: /Send Consultation Request/i }).closest('form')!
    );

    expect(document.activeElement).toBe(emailInput);
    expect(nameInput.value).toBe('Anita Rao');
    expect(phoneInput).toHaveAttribute('aria-invalid', 'true');
    expect(messageInput).toHaveAttribute('aria-invalid', 'true');
    expect(consentInput).toHaveAttribute('aria-invalid', 'true');

    fireEvent.change(emailInput, { target: { value: 'anita@school.org' } });
    expect(emailInput).toHaveAttribute('aria-invalid', 'false');
  });

  it('prevents duplicate in-flight submissions and retries after error without data loss', async () => {
    setUserSession('buyer-jwt', {
      id: 21,
      name: 'Principal Nair',
      email: 'nair@preschool.org',
      role: 'user',
    });

    let rejectFirst!: (reason?: unknown) => void;
    let resolveRetry!: (value: unknown) => void;
    const firstAttempt = new Promise((_, reject) => {
      rejectFirst = reject;
    });
    const secondAttempt = new Promise((resolve) => {
      resolveRetry = resolve;
    });

    const post = vi
      .spyOn(api, 'post')
      .mockReturnValueOnce(firstAttempt as never)
      .mockReturnValueOnce(secondAttempt as never);

    renderContactPage();

    fireEvent.click(screen.getByRole('radio', { name: /Furniture & Learning Kits/i }));
    fireEvent.change(screen.getByLabelText(/Your full name/i), {
      target: { value: 'Principal Nair' },
    });
    fireEvent.change(screen.getByLabelText(/School or institution name/i), {
      target: { value: 'Little Buds Academy' },
    });
    fireEvent.change(screen.getByLabelText(/Email address/i), {
      target: { value: 'nair@preschool.org' },
    });
    fireEvent.change(screen.getByLabelText(/Phone number/i), {
      target: { value: '+91 9876543210' },
    });
    fireEvent.change(screen.getByLabelText(/Project or enquiry details/i), {
      target: { value: 'Need tables, chairs, and Montessori shelves for 3 rooms.' },
    });
    fireEvent.click(screen.getByLabelText(/I agree to Schoolmart/i));

    const submitBtn = screen.getByRole('button', {
      name: /Send Consultation Request/i,
    });
    const form = submitBtn.closest('form')!;
    fireEvent.submit(form);
    fireEvent.submit(form);

    await waitFor(() => expect(post).toHaveBeenCalledTimes(1));
    expect(submitBtn).toBeDisabled();

    rejectFirst({ response: { status: 503 } });

    const errorBanner = await screen.findByTestId('wg-contact-submit-error');
    expect(within(errorBanner).getByText(/Unable to send your enquiry/i)).toBeInTheDocument();

    expect((screen.getByLabelText(/Your full name/i) as HTMLInputElement).value).toBe(
      'Principal Nair'
    );
    expect(
      (screen.getByLabelText(/School or institution name/i) as HTMLInputElement).value
    ).toBe('Little Buds Academy');
    expect(
      (screen.getByLabelText(/Project or enquiry details/i) as HTMLTextAreaElement).value
    ).toBe('Need tables, chairs, and Montessori shelves for 3 rooms.');

    const firstBody = post.mock.calls[0][1] as Record<string, unknown>;
    expect(firstBody).toMatchObject({
      name: 'Principal Nair',
      institutionName: 'Little Buds Academy',
      email: 'nair@preschool.org',
      attribution: { site: 'wondergarten', page: '/contact', action: 'quote' },
    });
    expect(String(firstBody.message)).toContain(
      'Selected solution: Furniture & Learning Kits (furniture-resources)'
    );

    fireEvent.click(screen.getByRole('button', { name: 'Try Sending Again' }));
    await waitFor(() => expect(post).toHaveBeenCalledTimes(2));
    expect((post.mock.calls[1][1] as Record<string, unknown>).clientRequestId).toBe(
      firstBody.clientRequestId
    );

    resolveRetry({ data: { success: true } });
    const successCard = await screen.findByTestId('wg-contact-success');
    expect(
      within(successCard).getByRole('heading', { name: /Consultation Request Sent/i })
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Send another enquiry' }));
    expect((screen.getByLabelText(/Your full name/i) as HTMLInputElement).value).toBe('');
  });

  it('retains typed details through inline sign-in and submits cleanly afterwards', async () => {
    const post = vi
      .spyOn(api, 'post')
      .mockResolvedValueOnce({ data: { accessToken: 'test-token', user: { id: 8, role: 'user' } } })
      .mockResolvedValueOnce({ data: { success: true } });

    const { container } = renderContactPage();

    fireEvent.change(screen.getByLabelText(/Your full name/i), {
      target: { value: 'Kiran Patel' },
    });
    fireEvent.change(screen.getByLabelText(/Email address/i), {
      target: { value: 'kiran@school.org' },
    });
    fireEvent.change(screen.getByLabelText(/Phone number/i), {
      target: { value: '9876543210' },
    });
    fireEvent.change(screen.getByLabelText(/Project or enquiry details/i), {
      target: { value: 'Need a layout walk-through for LKG classrooms.' },
    });
    fireEvent.click(screen.getByLabelText(/I agree to Schoolmart/i));

    fireEvent.submit(
      screen.getByRole('button', { name: /Send Consultation Request/i }).closest('form')!
    );

    const authWrap = await screen.findByTestId('wg-contact-auth-required');
    expect(authWrap).toBeInTheDocument();
    expect(post).not.toHaveBeenCalled();
    expect(within(authWrap).getByLabelText('Email Address')).toHaveFocus();
    fireEvent.click(within(authWrap).getByRole('button', { name: 'Back to enquiry details' }));
    expect(screen.getByLabelText(/Your full name/i)).toHaveFocus();
    fireEvent.submit(container.querySelector('.wg-contact-form')!);
    const reopenedAuth = await screen.findByTestId('wg-contact-auth-required');

    fireEvent.change(within(reopenedAuth).getByPlaceholderText('you@example.com'), {
      target: { value: 'kiran@school.org' },
    });
    fireEvent.change(reopenedAuth.querySelector('input[type="password"]')!, {
      target: { value: 'pass1234' },
    });
    fireEvent.submit(reopenedAuth.querySelector('form')!);

    await screen.findByRole('button', {
      name: /Send Consultation Request/i,
    });
    expect((screen.getByLabelText(/Your full name/i) as HTMLInputElement).value).toBe(
      'Kiran Patel'
    );

    fireEvent.submit(container.querySelector('.wg-contact-form')!);
    expect(await screen.findByTestId('wg-contact-success')).toBeInTheDocument();
    expect(post.mock.calls.map((c) => c[0])).toEqual(['/auth/login', '/inquiries']);
    expect(location.href).toBe('https://wondergarten.schoolmart.in/contact');
  });

  it('edits CMS sections, respects empty states, and disables live submission in preview', () => {
    const post = vi.spyOn(api, 'post');
    const onChange = vi.fn();
    const initial = contactConfig(undefined);

    const { rerender } = render(
      <MemoryRouter>
        <ContactEditor value={initial} onChange={onChange} />
      </MemoryRouter>
    );

    fireEvent.change(screen.getByLabelText('Hero heading'), {
      target: { value: 'Edited Consultation Desk' },
    });
    const edited = onChange.mock.calls[0][0];

    rerender(
      <MemoryRouter>
        <ContactPage value={edited} isPreview />
      </MemoryRouter>
    );

    expect(
      screen.getByRole('heading', { level: 1, name: /Edited Consultation Desk/i })
    ).toBeInTheDocument();

    const disabledBtn = screen.getByRole('button', {
      name: 'Submissions Disabled in Preview',
    });
    expect(disabledBtn).toBeDisabled();
    fireEvent.submit(disabledBtn.closest('form')!);
    expect(post).not.toHaveBeenCalled();

    rerender(
      <MemoryRouter>
        <ContactPage
          value={{
            hero: { heroImage: {} },
            channels: { items: [], emptyMessage: 'Custom empty channels notice' },
            consultations: { items: [], emptyMessage: 'Custom fallback topic notice' },
            closing: { visible: false },
          }}
        />
      </MemoryRouter>
    );

    expect(screen.getByText('Custom empty channels notice')).toBeInTheDocument();
    expect(screen.getByText('Custom fallback topic notice')).toBeInTheDocument();
  });

  it('keeps contact.css rules strictly scoped under .wg-contact-page', async () => {
    const fs = await import(/* @vite-ignore */ NODE_FS_SPECIFIER);
    const path = await import(/* @vite-ignore */ NODE_PATH_SPECIFIER);
    const processMod = await import(/* @vite-ignore */ NODE_PROCESS_SPECIFIER);
    const cssPath = path.resolve(
      processMod.cwd(),
      'src/components/wondergarten/contact.css'
    );
    const cssText = fs.readFileSync(cssPath, 'utf8') as string;
    const ruleBlocks = extractRuleBlocks(cssText);
    expect(ruleBlocks.length).toBeGreaterThan(0);

    for (const block of ruleBlocks) {
      for (const selector of extractRuleSelectors(block.selector)) {
        const parts = splitTopLevelSelectors(selector);
        for (const part of parts) {
          expect(part).toMatch(/\.wg-contact-page/);
          expect(part).not.toMatch(/:root/i);
        }
      }
    }
  });
});

it('keeps spaces and empty fields while editing and applies defaults publicly', () => {
  const initial = contactConfig(undefined);
  let current = initial;
  const onChange = vi.fn((next) => { current = next; });
  const view = render(<MemoryRouter><ContactEditor value={current} onChange={onChange} /></MemoryRouter>);
  fireEvent.change(screen.getByLabelText('Hero heading'), { target: { value: 'New ' } });
  view.rerender(<MemoryRouter><ContactEditor value={current} onChange={onChange} /></MemoryRouter>);
  expect(screen.getByLabelText('Hero heading')).toHaveValue('New ');
  fireEvent.change(screen.getByLabelText('Hero heading'), { target: { value: '' } });
  view.rerender(<MemoryRouter><ContactEditor value={current} onChange={onChange} /></MemoryRouter>);
  expect(screen.getByLabelText('Hero heading')).toHaveValue('');
  expect(contactConfig(undefined).form.consentLabel.trim()).not.toBe('');
});
