import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { DEFAULT_WG_FOOTER_CONFIG, type WgFooterContract } from '@/components/wondergarten';
import { FooterEditor } from './site-editors';
import { WondergartenFooterEditor } from './index';

function Harness({ initialValue }: { initialValue?: Partial<WgFooterContract> | null }) {
  const [val, setVal] = useState<Partial<WgFooterContract> | null | undefined>(initialValue);
  return (
    <MemoryRouter>
      <WondergartenFooterEditor value={val} onChange={(next) => setVal(next)} />
    </MemoryRouter>
  );
}

describe('WondergartenFooterEditor', () => {
  it('discovers FooterEditor via site-editors.ts and hydrates defaults when value is null', () => {
    expect(FooterEditor).toBe(WondergartenFooterEditor);

    const onChange = vi.fn();
    render(
      <MemoryRouter>
        <WondergartenFooterEditor value={null} onChange={onChange} />
      </MemoryRouter>
    );

    expect(screen.getByText('Wondergarten Site Footer')).toBeInTheDocument();
    expect(screen.getByText('Spaces & Planning')).toBeInTheDocument();
    expect(screen.getByText('Furniture & Solutions')).toBeInTheDocument();
    expect(screen.getByText('Resources & Portal')).toBeInTheDocument();
  });

  it('updates groups, contacts without emitting empty href strings, return link, and legal links cleanly', async () => {
    const user = userEvent.setup();
    const emitted: WgFooterContract[] = [];

    function CapturingHarness() {
      const [val, setVal] = useState<WgFooterContract>(DEFAULT_WG_FOOTER_CONFIG);
      return (
        <MemoryRouter>
          <WondergartenFooterEditor
            value={val}
            onChange={(next) => {
              emitted.push(next);
              setVal(next);
            }}
          />
        </MemoryRouter>
      );
    }

    render(<CapturingHarness />);

    await user.click(screen.getByRole('button', { name: /Add Footer Group/i }));
    const afterGroupAdd = emitted.at(-1)!;
    expect(afterGroupAdd.groups).toHaveLength(4);
    expect(Object.keys(afterGroupAdd).sort()).toEqual([
      'contacts',
      'groups',
      'legalLinks',
      'schoolmartReturnLink',
    ]);

    // Open Contact Details section and add + clear contact href
    const contactsSummary = screen.getByText('Contact Details').closest('summary')!;
    await user.click(contactsSummary);
    await user.click(screen.getByRole('button', { name: /Add Contact/i }));
    const afterContactAdd = emitted.at(-1)!;
    expect(afterContactAdd.contacts).toHaveLength(2);

    const destInputs = screen.getAllByLabelText('Destination URL (Optional)');
    await user.clear(destInputs[1]);
    const afterClearHref = emitted.at(-1)!;
    expect(afterClearHref.contacts[1].href).toBeUndefined();

    // Open Legal Links section and check no internal UI id leaks onto WgLinkField items
    const legalSummary = screen.getByText('Legal & Policy Links').closest('summary')!;
    await user.click(legalSummary);
    await user.click(screen.getByRole('button', { name: /Add Legal Link/i }));
    const afterLegalAdd = emitted.at(-1)!;
    expect(afterLegalAdd.legalLinks).toHaveLength(3);
    expect('id' in (afterLegalAdd.legalLinks[2] as unknown as Record<string, unknown>)).toBe(false);
  });

  it('displays inline validation warnings for legacy /p/ routes and invalid contact destinations', async () => {
    const user = userEvent.setup();

    render(
      <Harness
        initialValue={{
          groups: [
            {
              id: 'test-group',
              label: 'Explore',
              items: [{ label: 'Bad', href: '/design-planning' }],
            },
          ],
          contacts: [
            { id: 'c1', label: 'Desk', value: 'Talk to us', href: '/contact-us' },
          ],
          schoolmartReturnLink: { label: 'Schoolmart', href: 'https://schoolmart.in/' },
          legalLinks: [{ label: 'Privacy Policy', href: '/privacy-policy' }],
        }}
      />
    );

    const headingHrefInput = screen.getByLabelText('Optional Heading Link');
    await user.type(headingHrefInput, '/p/legacy-route');
    expect(
      screen.getByText('Legacy /p/ paths are not allowed. Use a clean route like /design-planning.')
    ).toBeInTheDocument();

    const contactsSummary = screen.getByText('Contact Details').closest('summary')!;
    await user.click(contactsSummary);
    const contactHrefInput = screen.getByLabelText('Destination URL (Optional)');
    await user.clear(contactHrefInput);
    await user.type(contactHrefInput, 'https://external.example.com');
    expect(
      screen.getByText(
        'Enter mailto:, tel:, or a clean internal / path (leave blank for display-only text).'
      )
    ).toBeInTheDocument();

    const returnSummary = screen.getByText('Schoolmart Return Link').closest('summary')!;
    await user.click(returnSummary);
    const returnGroup = returnSummary.closest('details')!;
    const urlInput = within(returnGroup).getByLabelText('Destination URL');
    await user.clear(urlInput);
    await user.type(urlInput, 'https://other.example.com');
    expect(
      screen.getByText('Use https://schoolmart.in/ or a clean internal / path.')
    ).toBeInTheDocument();
  });

  it('retains legal descriptions and trims pasted destinations before save', () => {
    const onChange = vi.fn();
    const legal = { label: 'Privacy', href: ' /privacy-policy ', description: 'Policy details' };
    render(<WondergartenFooterEditor value={{ legalLinks: [legal] }} onChange={onChange} />);
    fireEvent.change(screen.getByDisplayValue('Spaces & Planning'), { target: { value: 'Spaces' } });
    expect(onChange.mock.calls[0][0].legalLinks).toEqual([{ ...legal, href: '/privacy-policy' }]);
  });

  it('restores default footer config on Reset to Defaults', async () => {
    const user = userEvent.setup();
    render(
      <Harness
        initialValue={{
          groups: [],
          contacts: [],
          schoolmartReturnLink: { label: 'Custom', href: '/' },
          legalLinks: [],
        }}
      />
    );

    expect(screen.getByText('0 groups')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Reset to Defaults/i }));
    expect(screen.getByText('3 groups')).toBeInTheDocument();
    expect(screen.getByText('Spaces & Planning')).toBeInTheDocument();
  });
});
