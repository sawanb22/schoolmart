import { useMemo, useState } from 'react';
import { ChevronDown, Plus, RotateCcw } from 'lucide-react';
import {
  DEFAULT_WG_HEADER_CONFIG,
  WG_HEADER_EDITOR_SCHEMA,
  isCleanInternalPath,
  isCleanNavigationPath,
  type WgHeaderContract,
  type WgHeaderLinkItem,
  type WgNavigationGroupContract,
} from '@/components/wondergarten';
import {
  WgEditorSection,
  WgLinkFieldEditor,
  WgMediaPickerField,
  WgRepeatableListEditor,
  WgTextField,
} from './WgEditorFields';

export interface WondergartenHeaderEditorProps {
  value?: Partial<WgHeaderContract> | null;
  onChange: (next: WgHeaderContract) => void;
}

interface EditableSubLinkRow extends WgHeaderLinkItem {
  id: string;
}

const schemaSections = Object.fromEntries(
  WG_HEADER_EDITOR_SCHEMA.map((section) => [section.id, section])
);

const schemaFields = Object.fromEntries(
  WG_HEADER_EDITOR_SCHEMA.flatMap((section) =>
    section.fields.map((field) => [`${section.id}.${field.key}`, field])
  )
);

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function generateId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function cloneDefaultHeaderConfig(): WgHeaderContract {
  if (typeof structuredClone === 'function') {
    return structuredClone(DEFAULT_WG_HEADER_CONFIG);
  }
  return JSON.parse(JSON.stringify(DEFAULT_WG_HEADER_CONFIG)) as WgHeaderContract;
}

function cloneLinkItem(item: WgHeaderLinkItem): WgHeaderLinkItem {
  return {
    label: item.label,
    href: item.href,
    ...(typeof item.openInNewTab === 'boolean' ? { openInNewTab: item.openInNewTab } : {}),
    ...(typeof item.visible === 'boolean' ? { visible: item.visible } : {}),
    ...(item.description !== undefined ? { description: item.description } : {}),
  };
}

function toEditableHeaderConfig(value?: Partial<WgHeaderContract> | null): WgHeaderContract {
  const defaults = cloneDefaultHeaderConfig();
  if (!isPlainObject(value)) {
    return defaults;
  }

  const brandTitle =
    typeof value.brandTitle === 'string' ? value.brandTitle : defaults.brandTitle ?? 'Wondergarten';

  const brandLogo = isPlainObject(value.brandLogo)
    ? {
        src: typeof value.brandLogo.src === 'string' ? value.brandLogo.src : '',
        alt: typeof value.brandLogo.alt === 'string' ? value.brandLogo.alt : '',
        ...(typeof value.brandLogo.width === 'number' ? { width: value.brandLogo.width } : {}),
        ...(typeof value.brandLogo.height === 'number' ? { height: value.brandLogo.height } : {}),
      }
    : undefined;

  const primaryItems: WgNavigationGroupContract[] = Array.isArray(value.primaryItems)
    ? value.primaryItems
        .filter((entry): entry is WgNavigationGroupContract => isPlainObject(entry))
        .map((entry, idx) => ({
          id:
            typeof entry.id === 'string' && entry.id.trim().length > 0
              ? entry.id
              : `group-${idx + 1}`,
          label: typeof entry.label === 'string' ? entry.label : '',
          ...(typeof entry.href === 'string' ? { href: entry.href } : {}),
          ...(typeof entry.description === 'string' ? { description: entry.description } : {}),
          ...(typeof entry.visible === 'boolean' ? { visible: entry.visible } : {}),
          items: Array.isArray(entry.items)
            ? entry.items
                .filter((sub): sub is WgHeaderLinkItem => isPlainObject(sub))
                .map((sub) => ({
                  label: typeof sub.label === 'string' ? sub.label : '',
                  href: typeof sub.href === 'string' ? sub.href : '',
                  ...(typeof sub.openInNewTab === 'boolean'
                    ? { openInNewTab: sub.openInNewTab }
                    : {}),
                  ...(typeof sub.visible === 'boolean' ? { visible: sub.visible } : {}),
                  ...(typeof sub.description === 'string' ? { description: sub.description } : {}),
                }))
            : [],
        }))
    : defaults.primaryItems;

  const searchEnabled =
    typeof value.searchEnabled === 'boolean'
      ? value.searchEnabled
      : (defaults.searchEnabled ?? true);

  const searchPlaceholder =
    typeof value.searchPlaceholder === 'string'
      ? value.searchPlaceholder
      : defaults.searchPlaceholder;

  const searchTargetPath =
    typeof value.searchTargetPath === 'string'
      ? value.searchTargetPath
      : (defaults.searchTargetPath ?? '/find-solutions');

  const rawCta = isPlainObject(value.cta) ? value.cta : null;
  const cta = rawCta
    ? {
        label: typeof rawCta.label === 'string' ? rawCta.label : defaults.cta.label,
        href: typeof rawCta.href === 'string' ? rawCta.href : defaults.cta.href,
        ...(typeof rawCta.openInNewTab === 'boolean'
          ? { openInNewTab: rawCta.openInNewTab }
          : {}),
        visible: typeof rawCta.visible === 'boolean' ? rawCta.visible : true,
      }
    : { ...defaults.cta };

  return {
    brandTitle,
    ...(brandLogo ? { brandLogo } : {}),
    primaryItems,
    searchEnabled,
    searchPlaceholder,
    searchTargetPath,
    cta,
  };
}

function isNormalizedLegacyP(trimmed: string): boolean {
  if (/^\/p(?:[/?#]|$)/i.test(trimmed)) {
    return true;
  }
  if (trimmed.startsWith('/')) {
    try {
      const resolved = new URL(trimmed, 'https://wg.local');
      return /^\/p(?:[/?#]|$)/i.test(resolved.pathname);
    } catch {
      return false;
    }
  }
  return false;
}

function getNavigationPathError(rawHref?: string): string | undefined {
  if (!rawHref || !rawHref.trim()) {
    return undefined;
  }
  const trimmed = rawHref.trim();
  if (!isCleanNavigationPath(trimmed)) {
    if (isNormalizedLegacyP(trimmed)) {
      return 'Legacy /p/ paths are not allowed. Use a clean route like /design-planning.';
    }
    return 'Enter a clean internal path (e.g. /design-planning) or valid https:// URL.';
  }
  return undefined;
}

function getSearchTargetPathError(rawPath?: string): string | undefined {
  if (!rawPath || !rawPath.trim()) {
    return undefined;
  }
  if (!isCleanInternalPath(rawPath)) {
    return 'Enter a clean internal path starting with / (for example /furniture); external URLs and /p/ are not allowed.';
  }
  return undefined;
}

function buildSubItemIdsMap(groups: WgNavigationGroupContract[]): Record<string, string[]> {
  const next: Record<string, string[]> = {};
  for (const group of groups) {
    next[group.id] = group.items.map((_, idx) => `${group.id}-sub-${idx}`);
  }
  return next;
}

function normalizeGroupSubIds(
  existing: string[] | undefined,
  groupId: string,
  count: number
): string[] {
  const resized = (existing ?? []).slice(0, count);
  while (resized.length < count) {
    resized.push(generateId(`sub-${groupId}`));
  }
  return resized;
}

export function WondergartenHeaderEditor({ value, onChange }: WondergartenHeaderEditorProps) {
  const config = useMemo(() => toEditableHeaderConfig(value), [value]);
  const [subItemIdsByGroup, setSubItemIdsByGroup] = useState<Record<string, string[]>>(() =>
    buildSubItemIdsMap(config.primaryItems)
  );
  const [expandedSubLinkGroups, setExpandedSubLinkGroups] = useState<Record<string, boolean>>({});

  const commit = (next: WgHeaderContract) => {
    onChange(next);
  };

  const updateGroup = (groupIndex: number, patch: Partial<WgNavigationGroupContract>) => {
    commit({
      ...config,
      primaryItems: config.primaryItems.map((group, idx) =>
        idx === groupIndex ? { ...group, ...patch } : group
      ),
    });
  };

  const handleAddGroup = () => {
    const newId = generateId('group');
    setSubItemIdsByGroup((prev) => ({ ...prev, [newId]: [] }));
    commit({
      ...config,
      primaryItems: [
        ...config.primaryItems,
        {
          id: newId,
          label: 'New Navigation Group',
          href: '',
          description: '',
          items: [],
          visible: true,
        },
      ],
    });
  };

  const handleRemoveGroup = (groupIndex: number) => {
    const target = config.primaryItems[groupIndex];
    if (target) {
      setSubItemIdsByGroup((prev) => {
        if (!(target.id in prev)) {
          return prev;
        }
        const next = { ...prev };
        delete next[target.id];
        return next;
      });
    }
    commit({
      ...config,
      primaryItems: config.primaryItems.filter((_, idx) => idx !== groupIndex),
    });
  };

  const handleMoveGroup = (fromIndex: number, toIndex: number) => {
    if (toIndex < 0 || toIndex >= config.primaryItems.length) {
      return;
    }
    const next = [...config.primaryItems];
    const [moved] = next.splice(fromIndex, 1);
    next.splice(toIndex, 0, moved);
    commit({ ...config, primaryItems: next });
  };

  const handleToggleGroupVisible = (groupIndex: number, visible: boolean) => {
    updateGroup(groupIndex, { visible });
  };

  const handleAddSubItem = (groupIndex: number) => {
    const group = config.primaryItems[groupIndex];
    if (!group) return;
    const newSubId = generateId(`sub-${group.id}`);
    setSubItemIdsByGroup((prev) => ({
      ...prev,
      [group.id]: [...normalizeGroupSubIds(prev[group.id], group.id, group.items.length), newSubId],
    }));
    updateGroup(groupIndex, {
      items: [...group.items, { label: 'New Sub-link', href: '/design-planning', visible: true }],
    });
  };

  const handleUpdateSubItem = (
    groupIndex: number,
    itemIndex: number,
    patch: Partial<WgHeaderLinkItem>
  ) => {
    const group = config.primaryItems[groupIndex];
    if (!group) return;
    updateGroup(groupIndex, {
      items: group.items.map((item, idx) =>
        idx === itemIndex ? cloneLinkItem({ ...item, ...patch }) : item
      ),
    });
  };

  const handleRemoveSubItem = (groupIndex: number, itemIndex: number) => {
    const group = config.primaryItems[groupIndex];
    if (!group) return;
    setSubItemIdsByGroup((prev) => {
      const nextIds = normalizeGroupSubIds(prev[group.id], group.id, group.items.length);
      nextIds.splice(itemIndex, 1);
      return { ...prev, [group.id]: nextIds };
    });
    updateGroup(groupIndex, {
      items: group.items.filter((_, idx) => idx !== itemIndex),
    });
  };

  const handleMoveSubItem = (groupIndex: number, fromIndex: number, toIndex: number) => {
    const group = config.primaryItems[groupIndex];
    if (!group || toIndex < 0 || toIndex >= group.items.length) return;
    setSubItemIdsByGroup((prev) => {
      const nextIds = normalizeGroupSubIds(prev[group.id], group.id, group.items.length);
      const [movedId] = nextIds.splice(fromIndex, 1);
      nextIds.splice(toIndex, 0, movedId);
      return { ...prev, [group.id]: nextIds };
    });

    const nextItems = [...group.items];
    const [moved] = nextItems.splice(fromIndex, 1);
    nextItems.splice(toIndex, 0, moved);
    updateGroup(groupIndex, { items: nextItems });
  };

  const brandSection = schemaSections.brand;
  const navSection = schemaSections.navigation;
  const searchSection = schemaSections.search;
  const ctaSection = schemaSections.cta;

  const brandTitleField = schemaFields['brand.brandTitle'];
  const brandLogoField = schemaFields['brand.brandLogo'];
  const primaryItemsField = schemaFields['navigation.primaryItems'];
  const searchPlaceholderField = schemaFields['search.searchPlaceholder'];
  const searchTargetField = schemaFields['search.searchTargetPath'];
  const ctaField = schemaFields['cta.cta'];

  const searchTargetError = getSearchTargetPathError(config.searchTargetPath);
  const ctaHrefError = getNavigationPathError(config.cta.href);

  return (
    <div className="space-y-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
        <div>
          <h4 className="text-sm font-black text-slate-900">Wondergarten Site Header &amp; Menu</h4>
          <p className="mt-0.5 text-xs text-slate-500">
            Configure the dedicated Wondergarten navigation bar, mega menu, site search, and quote action.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            const defaults = cloneDefaultHeaderConfig();
            setSubItemIdsByGroup(buildSubItemIdsMap(defaults.primaryItems));
            commit(defaults);
          }}
          className="inline-flex items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-bold text-amber-900 transition hover:bg-amber-100"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Reset to Defaults</span>
        </button>
      </div>

      <WgEditorSection
        title={brandSection?.title || 'Brand Identity'}
        subtitle={brandSection?.description}
        defaultOpen={true}
      >
        <WgTextField
          label={brandTitleField?.label || 'Brand Title'}
          value={config.brandTitle ?? ''}
          onChange={(nextTitle) => commit({ ...config, brandTitle: nextTitle })}
          placeholder={brandTitleField?.placeholder}
          maxLength={brandTitleField?.maxLength}
          required={brandTitleField?.required}
        />

        <WgMediaPickerField
          label={brandLogoField?.label || 'Custom Brand Logo'}
          value={config.brandLogo ?? { src: '', alt: '' }}
          onChange={(nextLogo) => {
            if (!nextLogo.src.trim() && !nextLogo.alt.trim()) {
              const rest = { ...config };
              delete rest.brandLogo;
              commit(rest);
              return;
            }
            commit({ ...config, brandLogo: nextLogo });
          }}
          altPlaceholder={brandLogoField?.helperText}
        />
      </WgEditorSection>

      <WgEditorSection
        title={navSection?.title || 'Primary Navigation & Mega Menu'}
        subtitle={navSection?.description}
        defaultOpen={true}
      >
        {primaryItemsField?.helperText && (
          <p className="text-xs text-slate-500">{primaryItemsField.helperText}</p>
        )}

        <WgRepeatableListEditor<WgNavigationGroupContract>
          title={primaryItemsField?.label || 'Navigation Groups'}
          items={config.primaryItems}
          itemLabel={(group, idx) => group.label.trim() || `Group #${idx + 1}`}
          onAdd={handleAddGroup}
          onRemove={handleRemoveGroup}
          onMove={handleMoveGroup}
          onToggleVisible={handleToggleGroupVisible}
          addLabel="Add Navigation Group"
          emptyMessage="No navigation groups configured yet."
          renderItem={(group, groupIndex) => {
            const overviewError = getNavigationPathError(group.href);
            const subIds = subItemIdsByGroup[group.id] ?? [];
            const editableSubItems: EditableSubLinkRow[] = group.items.map((item, idx) => ({
              ...item,
              id: subIds[idx] ?? `${group.id}-sub-${idx}`,
            }));
            const isSubLinksOpen = Boolean(expandedSubLinkGroups[group.id]);
            const invalidSubLinkCount = group.items.filter((item) =>
              Boolean(getNavigationPathError(item.href))
            ).length;

            return (
              <div className="space-y-4">
                <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                  <WgTextField
                    label="Group Label"
                    value={group.label}
                    onChange={(nextLabel) => updateGroup(groupIndex, { label: nextLabel })}
                    placeholder="e.g. Design & Planning"
                    required
                  />
                  <WgTextField
                    label="Overview Path (Optional)"
                    value={group.href ?? ''}
                    onChange={(nextHref) =>
                      updateGroup(groupIndex, { href: nextHref || undefined })
                    }
                    placeholder="/design-planning"
                    error={overviewError}
                  />
                </div>

                <WgTextField
                  label="Group Description (Optional)"
                  value={group.description ?? ''}
                  onChange={(nextDescription) =>
                    updateGroup(groupIndex, { description: nextDescription || undefined })
                  }
                  multiline
                  rows={2}
                  placeholder="Short summary shown in the mega menu intro card"
                />

                <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <button
                      type="button"
                      aria-expanded={isSubLinksOpen}
                      onClick={() =>
                        setExpandedSubLinkGroups((prev) => ({
                          ...prev,
                          [group.id]: !prev[group.id],
                        }))
                      }
                      className="inline-flex items-center gap-2 text-xs font-extrabold text-slate-800 hover:text-blue-700"
                    >
                      <ChevronDown
                        className={`h-4 w-4 transition-transform ${isSubLinksOpen ? 'rotate-180' : ''}`}
                        aria-hidden="true"
                      />
                      <span>
                        {`Manage ${group.label.trim() || `Group #${groupIndex + 1}`} Sub-links (${group.items.length})`}
                      </span>
                      {invalidSubLinkCount > 0 && (
                        <span className="rounded-full bg-red-100 px-2 py-0.5 text-[10px] font-bold text-red-700">
                          {`${invalidSubLinkCount} invalid`}
                        </span>
                      )}
                    </button>

                    {!isSubLinksOpen && (
                      <button
                        type="button"
                        onClick={() => {
                          setExpandedSubLinkGroups((prev) => ({
                            ...prev,
                            [group.id]: true,
                          }));
                          handleAddSubItem(groupIndex);
                        }}
                        aria-label={`Add Sub-link to ${group.label.trim() || `Group #${groupIndex + 1}`}`}
                        className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1 text-xs font-bold text-blue-700 transition hover:bg-blue-100"
                      >
                        <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Add Sub-link</span>
                      </button>
                    )}
                  </div>

                  {isSubLinksOpen && (
                    <WgRepeatableListEditor<EditableSubLinkRow>
                      title="Mega Menu Sub-links"
                      items={editableSubItems}
                      itemLabel={(item, idx) => item.label.trim() || `Sub-link #${idx + 1}`}
                      onAdd={() => handleAddSubItem(groupIndex)}
                      onRemove={(itemIndex) => handleRemoveSubItem(groupIndex, itemIndex)}
                      onMove={(from, to) => handleMoveSubItem(groupIndex, from, to)}
                      onToggleVisible={(itemIndex, visible) =>
                        handleUpdateSubItem(groupIndex, itemIndex, { visible })
                      }
                      addLabel="Add Sub-link"
                      emptyMessage="No sub-links yet — group renders as a direct link when an overview path is set."
                      renderItem={(subItem, itemIndex) => {
                        const subError = getNavigationPathError(subItem.href);
                        return (
                          <div className="space-y-3">
                            <WgLinkFieldEditor
                              label="Sub-link"
                              value={{
                                label: subItem.label,
                                href: subItem.href,
                                openInNewTab: subItem.openInNewTab,
                                visible: subItem.visible,
                              }}
                              onChange={(nextLink) =>
                                handleUpdateSubItem(groupIndex, itemIndex, nextLink)
                              }
                              showNewTabToggle
                              urlPlaceholder="/learning-spaces/wonder-room or https://..."
                              error={subError}
                            />
                            <WgTextField
                              label="Sub-link Description (Optional)"
                              value={subItem.description ?? ''}
                              onChange={(nextDescription) =>
                                handleUpdateSubItem(groupIndex, itemIndex, {
                                  description: nextDescription || undefined,
                                })
                              }
                              placeholder="Brief description shown under the link"
                            />
                          </div>
                        );
                      }}
                    />
                  )}
                </div>
              </div>
            );
          }}
        />
      </WgEditorSection>

      <WgEditorSection
        title={searchSection?.title || 'Site Search'}
        subtitle={searchSection?.description}
        badge={searchTargetError ? 'Invalid link' : undefined}
        visible={config.searchEnabled !== false}
        onVisibleChange={(visible) => commit({ ...config, searchEnabled: visible })}
        defaultOpen={false}
      >
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <WgTextField
            label={searchPlaceholderField?.label || 'Search Placeholder'}
            value={config.searchPlaceholder}
            onChange={(nextPlaceholder) =>
              commit({ ...config, searchPlaceholder: nextPlaceholder })
            }
            placeholder={searchPlaceholderField?.placeholder}
            maxLength={searchPlaceholderField?.maxLength}
          />

          <WgTextField
            label={searchTargetField?.label || 'Search Results Path'}
            value={config.searchTargetPath ?? '/find-solutions'}
            onChange={(nextTarget) => commit({ ...config, searchTargetPath: nextTarget })}
            placeholder={searchTargetField?.placeholder || '/find-solutions'}
            helperText={searchTargetField?.helperText}
            error={searchTargetError}
          />
        </div>
      </WgEditorSection>

      <WgEditorSection
        title={ctaSection?.title || 'Primary Header CTA'}
        subtitle={ctaSection?.description}
        badge={ctaHrefError ? 'Invalid link' : undefined}
        visible={config.cta.visible !== false}
        onVisibleChange={(visible) =>
          commit({ ...config, cta: { ...config.cta, visible } })
        }
        defaultOpen={false}
      >
        <WgLinkFieldEditor
          label={ctaField?.label || 'Quote Action Link'}
          value={config.cta}
          onChange={(nextCta) => commit({ ...config, cta: nextCta })}
          showNewTabToggle
          urlPlaceholder="/request-quote"
          error={ctaHrefError}
        />
      </WgEditorSection>
    </div>
  );
}
