import { useEffect, useId, useRef } from 'react';
import { X } from 'lucide-react';
import type { CatalogueFilters } from '@/hooks/useWondergartenCatalogue';
import type { WgCatalogueFilterConfig } from './contracts';
import { ActionButton } from './WondergartenActions';
import {
  CATALOGUE_FACET_KEYS,
  FACET_LABELS,
  type CatalogueFacetKey,
} from './furnitureCatalogueConfig';
import './furniture-catalogue.css';

export interface FurnitureCatalogueFiltersProps {
  filters: CatalogueFilters;
  availableFacets: WgCatalogueFilterConfig;
  onToggleFacet: (facetKey: CatalogueFacetKey, value: string) => void;
  onClearAll: () => void;
  activeCount: number;
  drawerOpen: boolean;
  onCloseDrawer: () => void;
  drawerId: string;
}

interface FacetFieldsetListProps {
  idPrefix: string;
  filters: CatalogueFilters;
  availableFacets: WgCatalogueFilterConfig;
  onToggleFacet: (facetKey: CatalogueFacetKey, value: string) => void;
}

function isValueSelected(selected: readonly string[], option: string): boolean {
  const target = option.toLowerCase();
  return selected.some((entry) => entry.toLowerCase() === target);
}

function FacetFieldsetList({
  idPrefix,
  filters,
  availableFacets,
  onToggleFacet,
}: FacetFieldsetListProps) {
  return (
    <div className="wg-cat-facet-groups">
      {CATALOGUE_FACET_KEYS.map((facetKey) => {
        const options = availableFacets[facetKey] ?? [];
        const selectedForFacet = filters[facetKey] ?? [];

        return (
          <fieldset key={facetKey} className="wg-cat-fieldset">
            <legend className="wg-cat-legend">
              <span>{FACET_LABELS[facetKey]}</span>
              {selectedForFacet.length > 0 && (
                <span className="wg-cat-legend-count">{selectedForFacet.length}</span>
              )}
            </legend>

            {options.length === 0 ? (
              <p className="wg-cat-option-empty">No options available in this view.</p>
            ) : (
              <div className="wg-cat-options-list">
                {options.map((option, idx) => {
                  const inputId = `${idPrefix}-${facetKey}-${idx}`;
                  const checked = isValueSelected(selectedForFacet, option);
                  return (
                    <label key={option} htmlFor={inputId} className="wg-cat-option-label">
                      <input
                        id={inputId}
                        type="checkbox"
                        className="wg-cat-checkbox"
                        checked={checked}
                        onChange={() => onToggleFacet(facetKey, option)}
                      />
                      <span>{option}</span>
                    </label>
                  );
                })}
              </div>
            )}
          </fieldset>
        );
      })}
    </div>
  );
}

/**
 * Renders desktop sidebar facet filters alongside an accessible modal `<dialog>` filter drawer
 * for mobile and tablet viewports (360px / 768px).
 */
export function FurnitureCatalogueFilters({
  filters,
  availableFacets,
  onToggleFacet,
  onClearAll,
  activeCount,
  drawerOpen,
  onCloseDrawer,
  drawerId,
}: FurnitureCatalogueFiltersProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const drawerTitleId = useId();
  const baseId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (drawerOpen) {
      if (typeof dialog.showModal === 'function') {
        if (!dialog.open) dialog.showModal();
      } else {
        dialog.setAttribute('open', '');
      }
    } else if (typeof dialog.close === 'function') {
      if (dialog.open) dialog.close();
    } else {
      dialog.removeAttribute('open');
    }
  }, [drawerOpen]);

  return (
    <>
      <aside className="wg-cat-sidebar" aria-label="Filter furniture">
        <div className="wg-cat-filter-header">
          <h2 className="wg-cat-filter-heading">Filters</h2>
          {activeCount > 0 && (
            <button type="button" className="wg-cat-clear-link" onClick={onClearAll}>
              Clear all
            </button>
          )}
        </div>
        <FacetFieldsetList
          idPrefix={`sidebar-${baseId}`}
          filters={filters}
          availableFacets={availableFacets}
          onToggleFacet={onToggleFacet}
        />
      </aside>

      <dialog
        ref={dialogRef}
        id={drawerId}
        className="wg-cat-drawer"
        aria-labelledby={drawerOpen ? drawerTitleId : undefined}
        onClose={() => {
          if (drawerOpen) onCloseDrawer();
        }}
        onCancel={(event) => {
          event.preventDefault();
          onCloseDrawer();
        }}
      >
        {drawerOpen && (
          <div
            className="wg-cat-drawer-frame"
            onClick={(event) => {
              if (event.target === event.currentTarget) {
                onCloseDrawer();
              }
            }}
          >
            <div className="wg-cat-drawer-sheet">
              <div className="wg-cat-drawer-header">
                <h2 id={drawerTitleId} className="wg-cat-drawer-title">
                  Filter Furniture
                </h2>
                <button
                  type="button"
                  className="wg-cat-drawer-close"
                  aria-label="Close filter drawer"
                  autoFocus
                  onClick={onCloseDrawer}
                >
                  <X size={18} aria-hidden="true" />
                </button>
              </div>

              <div className="wg-cat-drawer-body">
                <FacetFieldsetList
                  idPrefix={`drawer-${baseId}`}
                  filters={filters}
                  availableFacets={availableFacets}
                  onToggleFacet={onToggleFacet}
                />
              </div>

              <div className="wg-cat-drawer-footer">
                <ActionButton
                  variant="outline"
                  size="sm"
                  disabled={activeCount === 0}
                  onClick={onClearAll}
                >
                  Reset
                </ActionButton>
                <ActionButton variant="navy" size="sm" data-apply-filters onClick={onCloseDrawer}>
                  Apply Filters
                </ActionButton>
              </div>
            </div>
          </div>
        )}
      </dialog>
    </>
  );
}

export default FurnitureCatalogueFilters;
