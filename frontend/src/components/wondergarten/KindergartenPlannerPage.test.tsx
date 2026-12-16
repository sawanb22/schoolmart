// @vitest-environment jsdom
// @vitest-environment-options {"url":"https://wondergarten.schoolmart.in/kindergarten-planner"}
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { EXAMPLE_SETUP_PACKAGES } from './completeSetupFixtures.test-helper';
import { MemoryRouter } from 'react-router-dom';
import api from '@/api/client';
import { setUserSession } from '@/lib/auth-session';
import { recordVisit } from '@/lib/enquiry-attribution';
import {
  extractRuleSelectors,
  splitTopLevelSelectors,
} from './cssTestHelpers';
import { KindergartenPlannerPage } from './KindergartenPlannerPage';
import {
  DEFAULT_PLANNER_CONFIG,
  PLANNER_PAGE_DATA_KEY,
  PLANNER_ROUTE_PATH,
} from './plannerConfig';

const NODE_FS_SPECIFIER = 'node:fs';
const NODE_PATH_SPECIFIER = 'node:path';
const NODE_PROCESS_SPECIFIER = 'node:process';

vi.mock('@/hooks/useResolvePath', () => ({
  useResolvePath: () => ({ data: {
    type: 'page', slug: 'wondergarten-page-complete-setup',
    page: { published: true, pageData: { wondergartenCompleteSetup: {
      packagesSection: { packages: EXAMPLE_SETUP_PACKAGES },
    } } },
  } }),
}));

vi.mock('@/hooks/useWondergartenNavigation', () => ({
  useWondergartenNavigation: () => ({
    publishedPaths: new Set([
      '/',
      '/kindergarten-planner',
      '/complete-setup',
      '/contact',
      '/contact-us',
      '/request-quote',
    ]),
  }),
}));

function renderPlanner(
  props: Partial<Parameters<typeof KindergartenPlannerPage>[0]> = {},
  initialEntry: string = PLANNER_ROUTE_PATH
) {
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <KindergartenPlannerPage {...props} />
    </MemoryRouter>
  );
}

function selectAllSixPlannerInputs() {
  fireEvent.click(screen.getByLabelText('New Preschool / Kindergarten'));
  fireEvent.click(screen.getByLabelText('40–80 students'));
  fireEvent.click(screen.getByLabelText('1,200–2,500 sq ft'));
  fireEvent.click(screen.getByLabelText('3–5 classrooms'));
  fireEvent.click(screen.getByLabelText('Wonder Room'));
  fireEvent.click(screen.getByLabelText('Story Room'));
  fireEvent.click(screen.getByLabelText('₹10–25 Lakhs'));
}

function fillContactDetails() {
  fireEvent.change(screen.getByLabelText(/Full Name/i), {
    target: { value: 'Meera Nair' },
  });
  fireEvent.change(screen.getByLabelText(/School \/ Trust \/ Organization/i), {
    target: { value: 'Little Oaks Trust' },
  });
  fireEvent.change(screen.getByLabelText(/Work Email/i), {
    target: { value: 'meera@littleoaks.example.org' },
  });
  fireEvent.change(screen.getByLabelText(/Phone Number/i), {
    target: { value: '+91 9876543210' },
  });
  fireEvent.click(screen.getByLabelText(/I consent to Schoolmart/i));
}

describe('KindergartenPlannerPage', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
    sessionStorage.clear();
    window.history.replaceState({}, '', PLANNER_ROUTE_PATH);
    recordVisit(new URL('https://wondergarten.schoolmart.in/kindergarten-planner'));
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it.each(['unknown-offer', 'signature-wing-setup&package=other', 'SIGNATURE-WING-SETUP'])(
    'ignores unknown or ambiguous package input %s', (slug) => {
      renderPlanner({}, '/kindergarten-planner?package=' + slug);
      expect(screen.queryByTestId('wg-planner-package-banner')).not.toBeInTheDocument();
    }
  );

  it('reads ?package= handoff from Complete Setup, updates brief live, and preserves privacy out of URLs', () => {
    renderPlanner(
      {},
      '/kindergarten-planner?package=signature-wing-setup'
    );

    expect(
      screen.getByRole('heading', { level: 1, name: /Plan Your Early-Years Campus/i })
    ).toBeInTheDocument();

    expect(screen.getByTestId('wg-planner-package-banner')).toHaveTextContent(
      'Signature Kindergarten Wing'
    );

    selectAllSixPlannerInputs();

    const briefOutput = screen.getByTestId('wg-planner-brief-output').textContent ?? '';
    expect(briefOutput).toContain('Project type: New Preschool / Kindergarten');
    expect(briefOutput).toContain('Student capacity: 40–80 students');
    expect(briefOutput).toContain('Floor area: 1,200–2,500 sq ft');
    expect(briefOutput).toContain('Classrooms: 3–5 classrooms');
    expect(briefOutput).toContain('Required rooms: Wonder Room, Story Room');
    expect(briefOutput).toContain('Budget: ₹10–25 Lakhs');

    fireEvent.change(screen.getByLabelText(/Editable brief notes/i), {
      target: { value: 'Need morning opening launch by June.' },
    });
    expect(screen.getByTestId('wg-planner-brief-output').textContent).toContain(
      'Need morning opening launch by June.'
    );

    // Clearing the package preserves user-selected planner inputs cleanly without mutating URL with PII
    fireEvent.click(screen.getByRole('button', { name: 'Clear package' }));
    expect(screen.queryByTestId('wg-planner-package-banner')).not.toBeInTheDocument();
    expect(screen.getByLabelText('New Preschool / Kindergarten')).toBeChecked();
    expect(screen.getByLabelText('New Preschool / Kindergarten')).toHaveFocus();
    expect(window.location.search).toBe('');
  });

  it('validates planner choices, email, phone and consent before calling /inquiries', async () => {
    sessionStorage.setItem('cm_token', 'token');
    const post = vi.spyOn(api, 'post');

    renderPlanner();

    fireEvent.click(screen.getByRole('button', { name: /Send Kindergarten Plan/i }));
    expect(post).not.toHaveBeenCalled();
    expect(screen.getByText('Select a project type.')).toBeInTheDocument();
    expect(screen.getByText('Choose at least one required room or space.')).toBeInTheDocument();
    expect(
      screen.getByText('Confirm consent so our specialists can review your brief and respond.')
    ).toBeInTheDocument();

    selectAllSixPlannerInputs();
    fireEvent.change(screen.getByLabelText(/Work Email/i), { target: { value: 'bad-email' } });
    fireEvent.change(screen.getByLabelText(/Phone Number/i), { target: { value: '123' } });
    fireEvent.click(screen.getByRole('button', { name: /Send Kindergarten Plan/i }));

    expect(post).not.toHaveBeenCalled();
    expect(
      screen.getByText('Enter an email address in the format you@example.com.')
    ).toBeInTheDocument();
    expect(screen.getByText('Enter a phone number with 7 to 15 digits.')).toBeInTheDocument();
  });

  it('submits a single package-aware planner brief with retry idempotency and duplicate guard', async () => {
    setUserSession('valid-token', { id: 12, role: 'user', name: 'Meera Nair', email: 'meera@littleoaks.example.org' });
    const post = vi
      .spyOn(api, 'post')
      .mockRejectedValueOnce({ response: { status: 500 } })
      .mockResolvedValueOnce({ data: { success: true } });

    renderPlanner(
      {
        pageData: {
          [PLANNER_PAGE_DATA_KEY]: DEFAULT_PLANNER_CONFIG,
        },
      },
      '/kindergarten-planner?package=signature-wing-setup'
    );

    selectAllSixPlannerInputs();
    fireEvent.change(screen.getByLabelText(/Editable brief notes/i), {
      target: { value: 'South courtyard play access available.' },
    });
    fillContactDetails();

    fireEvent.click(screen.getByRole('button', { name: /Send Kindergarten Plan/i }));

    const alert = await screen.findByTestId('wg-planner-submit-error');
    expect(alert).toBeInTheDocument();
    expect(screen.getByLabelText(/Full Name/i)).toHaveValue('Meera Nair');
    expect(screen.getByLabelText('Wonder Room')).toBeChecked();

    fireEvent.click(screen.getByRole('button', { name: /Try Sending Again/i }));

    const successBanner = await screen.findByTestId('wg-planner-success');
    expect(successBanner).toHaveTextContent(DEFAULT_PLANNER_CONFIG.submission.successTitle);

    expect(post).toHaveBeenCalledTimes(2);
    expect(post.mock.calls[0][0]).toBe('/inquiries');
    expect(post.mock.calls[1][1]).toEqual(post.mock.calls[0][1]);

    const payload = post.mock.calls[1][1] as Record<string, unknown>;
    expect(payload.projectType).toBe('New Preschool / Kindergarten');
    expect(payload.budget).toBe('₹10–25 Lakhs');
    expect(String(payload.message)).toContain(
      'Selected package: Signature Kindergarten Wing (signature-wing-setup)'
    );
    expect(String(payload.message)).toContain('Required rooms: Wonder Room, Story Room');
    expect(String(payload.message)).toContain('South courtyard play access available.');
    expect(String(payload.message)).not.toContain('/p/');
    expect(window.location.href).toBe('https://wondergarten.schoolmart.in/kindergarten-planner');
  });

  it('handles inline login cleanly when unauthenticated and preserves planner choices', async () => {
    const post = vi
      .spyOn(api, 'post')
      .mockResolvedValueOnce({ data: { accessToken: 'tok-2', user: { id: 9, role: 'user' } } })
      .mockResolvedValueOnce({ data: { success: true } });

    const { container } = renderPlanner();

    selectAllSixPlannerInputs();
    fillContactDetails();

    fireEvent.click(screen.getByRole('button', { name: /Send Kindergarten Plan/i }));

    const authPanel = await screen.findByTestId('wg-planner-auth-required');
    expect(authPanel).toBeInTheDocument();
    expect(screen.getByLabelText('Email Address')).toHaveFocus();
    fireEvent.keyDown(screen.getByLabelText('Email Address'), { key: 'Escape' });
    expect(screen.getByLabelText(/Full Name/i)).toHaveFocus();
    fireEvent.click(screen.getByRole('button', { name: /Send Kindergarten Plan/i }));
    await screen.findByTestId('wg-planner-auth-required');

    fireEvent.change(await screen.findByPlaceholderText('you@example.com'), {
      target: { value: 'meera@littleoaks.example.org' },
    });
    fireEvent.change(container.querySelector('input[type=password]')!, {
      target: { value: 'secret123' },
    });
    fireEvent.submit(container.querySelector('form')!);

    const sendAgainButton = await screen.findByRole('button', { name: /Send Kindergarten Plan/i });
    expect(screen.getByLabelText('Wonder Room')).toBeChecked();
    expect(screen.getByLabelText(/Full Name/i)).toHaveValue('Meera Nair');

    fireEvent.click(sendAgainButton);
    await waitFor(() => expect(screen.getByTestId('wg-planner-success')).toBeInTheDocument());
    expect(post.mock.calls.map((call) => call[0])).toEqual(['/auth/login', '/inquiries']);
  });

  it('respects editable brief flag, preview mode, missing image fallback, and empty states', () => {
    renderPlanner({
      isPreview: true,
      value: {
        intro: {
          previewImage: { src: '', alt: '' },
        },
        submission: {
          allowEditableBrief: false,
        },
      },
    });

    expect(screen.queryByLabelText(/Editable brief notes/i)).not.toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /Submissions Disabled in Preview/i })
    ).toBeDisabled();

    const emptyView = renderPlanner({
      value: {
        plannerInputs: { visible: false },
      },
      publishedPaths: new Set(['/kindergarten-planner', '/contact']),
    });

    expect(
      emptyView.getByText(/Planner options are currently hidden or awaiting configuration/i)
    ).toBeInTheDocument();
  });

  it('keeps planner.css strictly scoped to the Wondergarten planner root', async () => {
    const fs = await import(/* @vite-ignore */ NODE_FS_SPECIFIER);
    const path = await import(/* @vite-ignore */ NODE_PATH_SPECIFIER);
    const proc = await import(/* @vite-ignore */ NODE_PROCESS_SPECIFIER);
    const cssText = fs.readFileSync(
      path.resolve(proc.cwd(), 'src/components/wondergarten/planner.css'),
      'utf8'
    ) as string;

    const selectors = extractRuleSelectors(cssText).flatMap((group) =>
      splitTopLevelSelectors(group)
    );
    expect(selectors.length).toBeGreaterThan(10);
    for (const selector of selectors) {
      expect(selector).toMatch(
        /^:where\(\[data-site='wondergarten'\],\s*\.wg-shell\)\.wg-planner-page\b/
      );
    }
  });
});
