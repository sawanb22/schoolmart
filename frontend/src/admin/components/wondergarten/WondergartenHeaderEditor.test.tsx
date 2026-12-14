import { StrictMode, useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {
  DEFAULT_WG_HEADER_CONFIG,
  WG_HEADER_EDITOR_SCHEMA,
  type WgHeaderContract,
} from '@/components/wondergarten';
import { WondergartenHeaderEditor } from './WondergartenHeaderEditor';

function ControlledHeaderEditor({
  initial,
  onSpy,
}: {
  initial?: Partial<WgHeaderContract> | null;
  onSpy: (next: WgHeaderContract) => void;
}) {
  const [val, setVal] = useState<Partial<WgHeaderContract> | null | undefined>(initial);
  return (
    <WondergartenHeaderEditor
      value={val}
      onChange={(next) => {
        setVal(next);
        onSpy(next);
      }}
    />
  );
}

describe('WondergartenHeaderEditor', () => {
  it('renders all WG_HEADER_EDITOR_SCHEMA sections and populates DEFAULT_WG_HEADER_CONFIG when value is null', () => {
    const onChange = vi.fn();
    render(<WondergartenHeaderEditor value={null} onChange={onChange} />);

    for (const section of WG_HEADER_EDITOR_SCHEMA) {
      expect(screen.getByText(section.title)).toBeInTheDocument();
      if (section.description) {
        expect(screen.getByText(section.description)).toBeInTheDocument();
      }
    }

    expect(screen.getByLabelText(/Brand Title/i)).toHaveValue(DEFAULT_WG_HEADER_CONFIG.brandTitle);
    expect(screen.getByLabelText(/Search Placeholder/i)).toHaveValue(
      DEFAULT_WG_HEADER_CONFIG.searchPlaceholder
    );
    expect(screen.getByLabelText(/Search Results Path/i)).toHaveValue(
      DEFAULT_WG_HEADER_CONFIG.searchTargetPath
    );
    expect(screen.getByText('Design & Planning')).toBeInTheDocument();
    expect(screen.getByText('Learning Spaces')).toBeInTheDocument();
    expect(screen.getByText('Furniture')).toBeInTheDocument();
    expect(screen.getByText('More')).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /Manage Design & Planning Sub-links \(6\)/i })
    ).toBeInTheDocument();
  });

  it('updates brand title, brand logo, search settings, CTA visibility, and resets to defaults', async () => {
    const user = userEvent.setup();
    const onSpy = vi.fn<(next: WgHeaderContract) => void>();

    render(<ControlledHeaderEditor initial={null} onSpy={onSpy} />);

    const brandInput = screen.getByLabelText(/Brand Title/i);
    await user.clear(brandInput);
    await user.type(brandInput, 'Wonder Studio');
    expect(onSpy.mock.calls.at(-1)?.[0].brandTitle).toBe('Wonder Studio');

    const logoSrcInput = screen.getByPlaceholderText(/Paste an image\/video URL or upload a file/i);
    fireEvent.change(logoSrcInput, { target: { value: '/uploads/wg-custom-logo.svg' } });
    expect(onSpy.mock.calls.at(-1)?.[0].brandLogo?.src).toBe('/uploads/wg-custom-logo.svg');

    const searchToggle = screen.getByRole('checkbox', { name: /Show Site Search section/i });
    await user.click(searchToggle);
    expect(onSpy.mock.calls.at(-1)?.[0].searchEnabled).toBe(false);

    const placeholderInput = screen.getByLabelText(/Search Placeholder/i);
    await user.clear(placeholderInput);
    await user.type(placeholderInput, 'Find rooms...');
    expect(onSpy.mock.calls.at(-1)?.[0].searchPlaceholder).toBe('Find rooms...');

    const ctaToggle = screen.getByRole('checkbox', { name: /Show Primary Header CTA section/i });
    await user.click(ctaToggle);
    expect(onSpy.mock.calls.at(-1)?.[0].cta.visible).toBe(false);

    await user.click(screen.getByRole('button', { name: /Reset to Defaults/i }));
    const resetVal = onSpy.mock.calls.at(-1)?.[0];
    expect(resetVal?.brandTitle).toBe(DEFAULT_WG_HEADER_CONFIG.brandTitle);
    expect(resetVal?.searchEnabled).toBe(true);
    expect(resetVal?.cta.visible).toBe(true);
  });

  it('adds, edits, reorders, toggles visibility of, and removes navigation groups and sub-links without leaking internal UI IDs', async () => {
    const user = userEvent.setup();
    const onSpy = vi.fn<(next: WgHeaderContract) => void>();

    render(
      <ControlledHeaderEditor
        initial={{
          brandTitle: 'Wondergarten',
          searchPlaceholder: 'Search...',
          cta: { label: 'Get a Quote', href: '/request-quote', visible: true },
          primaryItems: [
            {
              id: 'alpha',
              label: 'Alpha Group',
              href: '/design-planning',
              items: [{ label: 'First Link', href: '/design-planning#zones' }],
            },
          ],
        }}
        onSpy={onSpy}
      />
    );

    // Add group
    await user.click(screen.getByRole('button', { name: /Add Navigation Group/i }));
    expect(onSpy.mock.calls.at(-1)?.[0].primaryItems).toHaveLength(2);

    // Toggle visibility of first group — stays visible in editor with Hidden badge
    await user.click(screen.getByRole('checkbox', { name: 'Show Alpha Group' }));
    expect(onSpy.mock.calls.at(-1)?.[0].primaryItems[0].visible).toBe(false);
    expect(screen.getByText('Hidden')).toBeInTheDocument();

    // Move second group up
    const secondGroupName = onSpy.mock.calls.at(-1)![0].primaryItems[1].label;
    await user.click(screen.getByRole('button', { name: `Move ${secondGroupName} up` }));
    expect(onSpy.mock.calls.at(-1)?.[0].primaryItems[0].label).toBe(secondGroupName);

    // Add a sub-link inside the first group (which auto-expands) and ensure emitted item has no leaked synthetic id
    await user.click(
      screen.getByRole('button', { name: `Add Sub-link to ${secondGroupName}` })
    );
    const latestFirstGroup = onSpy.mock.calls.at(-1)![0].primaryItems[0];
    expect(latestFirstGroup.items).toHaveLength(1);
    expect('id' in latestFirstGroup.items[0]).toBe(false);

    // Edit the new sub-link label
    const subLinkLabels = screen.getAllByLabelText('Link Label');
    await user.clear(subLinkLabels[0]);
    await user.type(subLinkLabels[0], 'Sensory Room');
    expect(onSpy.mock.calls.at(-1)?.[0].primaryItems[0].items[0].label).toBe('Sensory Room');

    // Remove the added sub-link
    await user.click(screen.getByRole('button', { name: 'Remove Sensory Room' }));
    expect(onSpy.mock.calls.at(-1)?.[0].primaryItems[0].items).toHaveLength(0);

    // Expand Alpha Group's existing sub-links and verify First Link renders
    await user.click(
      screen.getByRole('button', { name: /Manage Alpha Group Sub-links \(1\)/i })
    );
    expect(screen.getByDisplayValue('First Link')).toBeInTheDocument();
  });

  it('flags legacy /p/ and unsafe URLs inline across group overview, sub-links, search target, and CTA', async () => {
    const user = userEvent.setup();
    const onSpy = vi.fn<(next: WgHeaderContract) => void>();

    render(
      <ControlledHeaderEditor
        initial={{
          brandTitle: 'Wondergarten',
          searchPlaceholder: 'Search...',
          searchTargetPath: '/furniture',
          cta: { label: 'Get a Quote', href: '/request-quote', visible: true },
          primaryItems: [
            {
              id: 'design',
              label: 'Design & Planning',
              href: '/design-planning',
              items: [{ label: 'Zones', href: '/p/legacy-zone' }],
            },
          ],
        }}
        onSpy={onSpy}
      />
    );

    expect(screen.getByText('1 invalid')).toBeInTheDocument();
    await user.click(
      screen.getByRole('button', { name: /Manage Design & Planning Sub-links \(1\)/i })
    );
    expect(
      screen.getByText(/Legacy \/p\/ paths are not allowed\. Use a clean route/i)
    ).toBeInTheDocument();
    const subLinkGroup = screen.getByRole('group', { name: 'Sub-link' });
    expect(within(subLinkGroup).getByText('Invalid link')).toBeInTheDocument();
    expect(within(subLinkGroup).queryByText('Internal link')).not.toBeInTheDocument();

    const overviewPathInput = screen.getByLabelText(/Overview Path/i);
    fireEvent.change(overviewPathInput, { target: { value: '/./p/legacy-design' } });
    expect(overviewPathInput).toHaveAttribute('aria-invalid', 'true');
    expect(
      screen.getAllByText(/Legacy \/p\/ paths are not allowed\. Use a clean route/i)
    ).toHaveLength(2);

    const searchTargetInput = screen.getByLabelText(/Search Results Path/i);
    fireEvent.change(searchTargetInput, { target: { value: 'https://evil.example.com/search' } });
    expect(searchTargetInput).toHaveAttribute('aria-invalid', 'true');
    expect(
      screen.getByText(
        /Enter a clean internal path starting with \/ \(for example \/furniture\); external URLs and \/p\/ are not allowed\./i
      )
    ).toBeInTheDocument();

    const searchDetails = screen.getByText('Site Search').closest('details')!;
    expect(within(searchDetails).getByText('Invalid link')).toBeInTheDocument();

    fireEvent.change(searchTargetInput, { target: { value: '/p/legacy-search' } });
    expect(searchTargetInput).toHaveAttribute('aria-invalid', 'true');

    const ctaDetails = screen.getByText('Primary Header CTA').closest('details')!;
    const ctaHrefInput = within(ctaDetails).getByLabelText(/Destination URL/i);
    fireEvent.change(ctaHrefInput, { target: { value: 'https://schoolmart.in/p/legacy' } });
    expect(ctaHrefInput).toHaveAttribute('aria-invalid', 'true');
    expect(within(ctaDetails).getAllByText('Invalid link').length).toBeGreaterThanOrEqual(2);
  });

  it('reorders sub-links and renders cleanly under React StrictMode without mutating render state', async () => {
    const user = userEvent.setup();
    const onSpy = vi.fn<(next: WgHeaderContract) => void>();

    render(
      <StrictMode>
        <ControlledHeaderEditor
          initial={{
            brandTitle: 'Wondergarten',
            searchPlaceholder: 'Search...',
            cta: { label: 'Get a Quote', href: '/request-quote', visible: true },
            primaryItems: [
              {
                id: 'design',
                label: 'Design',
                href: '/design-planning',
                items: [
                  { label: 'First Sub', href: '/design-planning#first' },
                  { label: 'Second Sub', href: '/design-planning#second' },
                ],
              },
            ],
          }}
          onSpy={onSpy}
        />
      </StrictMode>
    );

    await user.click(screen.getByRole('button', { name: /Manage Design Sub-links \(2\)/i }));
    await user.click(screen.getByRole('button', { name: 'Move Second Sub up' }));
    expect(onSpy.mock.calls.at(-1)?.[0].primaryItems[0].items.map((i) => i.label)).toEqual([
      'Second Sub',
      'First Sub',
    ]);
  });
});
