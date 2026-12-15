import { useState } from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { WG_EDITOR_CONTRACT_REGISTRY } from '@/components/wondergarten/contracts';
import {
  DEFAULT_WG_FURNITURE_CATALOGUE_CONFIG,
  type WgFurnitureCatalogueContract,
} from '@/components/wondergarten/furnitureCatalogueConfig';
import { WondergartenFurnitureCatalogueEditor } from './WondergartenFurnitureCatalogueEditor';

// Ensure contracts check resolves correctly
describe('WondergartenFurnitureCatalogueEditor', () => {
  it('renders all sections from WG_EDITOR_CONTRACT_REGISTRY and hydrates defaults', () => {
    render(
      <MemoryRouter>
        <WondergartenFurnitureCatalogueEditor value={null} onChange={vi.fn()} />
      </MemoryRouter>
    );

    for (const schemaSection of WG_EDITOR_CONTRACT_REGISTRY['furniture-catalogue']) {
      expect(screen.getByText(schemaSection.title)).toBeInTheDocument();
    }

    const titleInput = screen.getByLabelText(/Catalogue Title/i) as HTMLInputElement;
    expect(titleInput.value).toBe(DEFAULT_WG_FURNITURE_CATALOGUE_CONFIG.hero.heading.title);
  });

  it('preserves mid-input spaces, edits facets/visibility, blocks /p/ paths, and resets defaults', async () => {
    const user = userEvent.setup();
    const emitted: WgFurnitureCatalogueContract[] = [];

    function Harness() {
      const [val, setVal] = useState<WgFurnitureCatalogueContract>(
        DEFAULT_WG_FURNITURE_CATALOGUE_CONFIG
      );
      return (
        <MemoryRouter>
          <WondergartenFurnitureCatalogueEditor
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

    const titleInput = screen.getByLabelText(/Catalogue Title/i) as HTMLInputElement;
    await user.clear(titleInput);
    await user.type(titleInput, 'Kids Timber ');
    expect(emitted.at(-1)?.hero.heading.title).toBe('Kids Timber ');

    const ctaHrefInputs = screen.getAllByLabelText(/Destination URL/i) as HTMLInputElement[];
    await user.clear(ctaHrefInputs[0]);
    await user.type(ctaHrefInputs[0], '/p/bad-catalogue-link');
    expect(screen.getByText(/Legacy \/p\/ paths are not allowed/i)).toBeInTheDocument();

    await user.click(screen.getByText('Filter Facets & Empty State'));
    const materialAddInput = await screen.findByPlaceholderText('Add material option...');
    await user.type(materialAddInput, 'Natural Bamboo{enter}');
    expect(emitted.at(-1)?.filterFacets.filters.materials).toContain('Natural Bamboo');

    await user.click(screen.getByRole('button', { name: /Reset Catalogue to Defaults/i }));
    expect(emitted.at(-1)).toEqual(DEFAULT_WG_FURNITURE_CATALOGUE_CONFIG);
  });
});
