import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import {
  DEFAULT_WG_HOME_CONFIG,
  WG_EDITOR_CONTRACT_REGISTRY,
  type WgHomeContract,
} from '@/components/wondergarten';
import { WondergartenHomeEditor } from './WondergartenHomeEditor';
import { HomeEditor } from './site-editors';

describe('WondergartenHomeEditor', () => {
  it('exposes HomeEditor via site-editors.ts and hydrates defaults aligned with WG_EDITOR_CONTRACT_REGISTRY', () => {
    expect(HomeEditor).toBe(WondergartenHomeEditor);

    const onChange = vi.fn();
    render(
      <MemoryRouter>
        <HomeEditor value={null} onChange={onChange} />
      </MemoryRouter>
    );

    for (const schemaSection of WG_EDITOR_CONTRACT_REGISTRY['wondergarten-home']) {
      expect(screen.getByText(schemaSection.title)).toBeInTheDocument();
    }

    const headlineInput = screen.getByLabelText(/Hero Headline/i) as HTMLInputElement;
    expect(headlineInput.value).toBe(DEFAULT_WG_HOME_CONFIG.hero.heading.title);
  });

  it('preserves mid-input spaces, toggles section visibility, opens nested sections, and resets defaults', async () => {
    const user = userEvent.setup();
    const emitted: WgHomeContract[] = [];

    function Harness() {
      const [val, setVal] = useState<WgHomeContract>(DEFAULT_WG_HOME_CONFIG);
      return (
        <MemoryRouter>
          <WondergartenHomeEditor
            value={val}
            onChange={(next) => {
              emitted.push(next);
              setVal(next);
            }}
          />
        </MemoryRouter>
      );
    }

    render(<Harness />);

    const headlineInput = screen.getByLabelText(/Hero Headline/i) as HTMLInputElement;
    await user.clear(headlineInput);
    await user.type(headlineInput, 'Spaces Built ');
    expect(emitted.at(-1)?.hero.heading.title).toBe('Spaces Built ');

    const heroToggle = screen.getByLabelText('Show Hero & Primary Actions section');
    await user.click(heroToggle);
    expect(emitted.at(-1)?.hero.visible).toBe(false);

    await user.click(screen.getByText('Solution Categories'));
    expect(await screen.findByText('Solution Category Cards')).toBeInTheDocument();

    const resetBtn = screen.getByRole('button', { name: /Reset Homepage to Defaults/i });
    await user.click(resetBtn);
    expect(emitted.at(-1)).toEqual(DEFAULT_WG_HOME_CONFIG);
  });

  it('shows an inline error when a legacy /p/ URL is entered for a primary CTA', () => {
    const onChange = vi.fn();

    render(
      <MemoryRouter>
        <WondergartenHomeEditor
          value={{
            ...DEFAULT_WG_HOME_CONFIG,
            hero: {
              ...DEFAULT_WG_HOME_CONFIG.hero,
              primaryCta: { label: 'Bad CTA', href: '/p/legacy-route', visible: true },
            },
          }}
          onChange={onChange}
        />
      </MemoryRouter>
    );

    expect(
      screen.getByText(/Legacy \/p\/ paths are not allowed/i)
    ).toBeInTheDocument();
  });
});
