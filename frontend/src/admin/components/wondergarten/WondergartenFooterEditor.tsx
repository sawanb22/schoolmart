import { useMemo, useState } from 'react';
import { ChevronDown, Plus, RotateCcw } from 'lucide-react';
import {
  DEFAULT_WG_FOOTER_CONFIG,
  WG_FOOTER_EDITOR_SCHEMA,
  isCleanInternalPath,
  isLegacyPPathInput,
  isValidFooterContactHref,
  isValidSchoolmartReturnHref,
  type WgFooterContactItem,
  type WgFooterContract,
  type WgHeaderLinkItem,
  type WgLinkField,
  type WgNavigationGroupContract,
} from '@/components/wondergarten';
import {
  WgEditorSection,
  WgLinkFieldEditor,
  WgRepeatableListEditor,
  WgTextField,
} from './WgEditorFields';

export interface WondergartenFooterEditorProps {
  value?: Partial<WgFooterContract> | null;
  onChange: (next: WgFooterContract) => void;
}

interface EditableLinkRow extends WgHeaderLinkItem {
  id: string;
}

const schemaSections = Object.fromEntries(
  WG_FOOTER_EDITOR_SCHEMA.map((section) => [section.id, section])
);

const schemaFields = Object.fromEntries(
  WG_FOOTER_EDITOR_SCHEMA.flatMap((section) =>
    section.fields.map((field) => [`${section.id}.${field.key}`, field])
  )
);

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function generateId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function cloneDefaultFooterConfig(): WgFooterContract {
  if (typeof structuredClone === 'function') {
    return structuredClone(DEFAULT_WG_FOOTER_CONFIG);
  }
  return JSON.parse(JSON.stringify(DEFAULT_WG_FOOTER_CONFIG)) as WgFooterContract;
}

function cleanLinkField(item: WgHeaderLinkItem): WgHeaderLinkItem {
  return {
    label: item.label,
    href: item.href.trim(),
    ...(typeof item.openInNewTab === 'boolean' ? { openInNewTab: item.openInNewTab } : {}),
    ...(typeof item.visible === 'boolean' ? { visible: item.visible } : {}),
    ...(typeof item.description === 'string' && item.description !== ''
      ? { description: item.description }
      : {}),
  };
}

function cleanReturnLink(link: WgLinkField): WgLinkField {
  return {
    label: link.label,
    href: link.href.trim(),
    ...(typeof link.openInNewTab === 'boolean' ? { openInNewTab: link.openInNewTab } : {}),
    ...(typeof link.visible === 'boolean' ? { visible: link.visible } : {}),
  };
}

function cleanContact(contact: WgFooterContactItem): WgFooterContactItem {
  const hasHref = typeof contact.href === 'string' && contact.href.trim().length > 0;
  return {
    id: contact.id,
    label: contact.label,
    value: contact.value,
    ...(hasHref ? { href: contact.href?.trim() } : {}),
    ...(typeof contact.visible === 'boolean' ? { visible: contact.visible } : {}),
  };
}

function toEditableFooterConfig(value?: Partial<WgFooterContract> | null): WgFooterContract {
  const defaults = cloneDefaultFooterConfig();
  if (!isPlainObject(value)) {
    return defaults;
  }

  const groups: WgNavigationGroupContract[] = Array.isArray(value.groups)
    ? value.groups
        .filter((entry): entry is WgNavigationGroupContract => isPlainObject(entry))
        .map((entry, idx) => ({
          id:
            typeof entry.id === 'string' && entry.id.trim().length > 0
              ? entry.id
              : `footer-group-${idx + 1}`,
          label: typeof entry.label === 'string' ? entry.label : '',
          ...(typeof entry.href === 'string' && entry.href.length > 0 ? { href: entry.href } : {}),
          ...(typeof entry.description === 'string' && entry.description.length > 0
            ? { description: entry.description }
            : {}),
          ...(typeof entry.visible === 'boolean' ? { visible: entry.visible } : {}),
          items: Array.isArray(entry.items)
            ? entry.items
                .filter((sub): sub is WgHeaderLinkItem => isPlainObject(sub))
                .map((sub) =>
                  cleanLinkField({
                    label: typeof sub.label === 'string' ? sub.label : '',
                    href: typeof sub.href === 'string' ? sub.href : '',
                    ...(typeof sub.openInNewTab === 'boolean'
                      ? { openInNewTab: sub.openInNewTab }
                      : {}),
                    ...(typeof sub.visible === 'boolean' ? { visible: sub.visible } : {}),
                    ...(typeof sub.description === 'string' ? { description: sub.description } : {}),
                  })
                )
            : [],
        }))
    : defaults.groups;

  const contacts: WgFooterContactItem[] = Array.isArray(value.contacts)
    ? value.contacts
        .filter((entry): entry is WgFooterContactItem => isPlainObject(entry))
        .map((entry, idx) =>
          cleanContact({
            id:
              typeof entry.id === 'string' && entry.id.trim().length > 0
                ? entry.id
                : `contact-${idx + 1}`,
            label: typeof entry.label === 'string' ? entry.label : '',
            value: typeof entry.value === 'string' ? entry.value : '',
            ...(typeof entry.href === 'string' ? { href: entry.href } : {}),
            ...(typeof entry.visible === 'boolean' ? { visible: entry.visible } : {}),
          })
        )
    : defaults.contacts;

  const rawReturn = isPlainObject(value.schoolmartReturnLink) ? value.schoolmartReturnLink : null;
  const schoolmartReturnLink: WgLinkField = rawReturn
    ? cleanReturnLink({
        label:
          typeof rawReturn.label === 'string'
            ? rawReturn.label
            : defaults.schoolmartReturnLink.label,
        href:
          typeof rawReturn.href === 'string' ? rawReturn.href : defaults.schoolmartReturnLink.href,
        ...(typeof rawReturn.openInNewTab === 'boolean'
          ? { openInNewTab: rawReturn.openInNewTab }
          : {}),
        visible: typeof rawReturn.visible === 'boolean' ? rawReturn.visible : true,
      })
    : cleanReturnLink({ ...defaults.schoolmartReturnLink });

  const legalLinks: WgLinkField[] = Array.isArray(value.legalLinks)
    ? value.legalLinks
        .filter((entry): entry is WgHeaderLinkItem => isPlainObject(entry))
        .map((entry) =>
          cleanLinkField({
            label: typeof entry.label === 'string' ? entry.label : '',
            href: typeof entry.href === 'string' ? entry.href : '',
            ...(typeof entry.description === 'string' ? { description: entry.description } : {}),
            ...(typeof entry.openInNewTab === 'boolean'
              ? { openInNewTab: entry.openInNewTab }
              : {}),
            ...(typeof entry.visible === 'boolean' ? { visible: entry.visible } : {}),
          })
        )
    : defaults.legalLinks.map(cleanLinkField);

  return {
    groups,
    contacts,
    schoolmartReturnLink,
    legalLinks,
  };
}

function getLocalFooterPathError(rawHref?: string): string | undefined {
  if (!rawHref || !rawHref.trim()) {
    return undefined;
  }
  const trimmed = rawHref.trim();
  if (!isCleanInternalPath(trimmed)) {
    if (isLegacyPPathInput(trimmed)) {
      return 'Legacy /p/ paths are not allowed. Use a clean route like /design-planning.';
    }
    return 'Enter a clean internal path starting with / (for example /furniture or /login). External URLs are not allowed.';
  }
  return undefined;
}

function getContactHrefError(rawHref?: string): string | undefined {
  if (!rawHref || !rawHref.trim()) {
    return undefined;
  }
  const trimmed = rawHref.trim();
  if (!isValidFooterContactHref(trimmed)) {
    if (isLegacyPPathInput(trimmed)) {
      return 'Legacy /p/ paths are not allowed. Use /contact-us, mailto:, or tel:.';
    }
    return 'Enter mailto:, tel:, or a clean internal / path (leave blank for display-only text).';
  }
  return undefined;
}

function getReturnHrefError(rawHref?: string): string | undefined {
  if (!rawHref || !rawHref.trim()) {
    return undefined;
  }
  const trimmed = rawHref.trim();
  if (!isValidSchoolmartReturnHref(trimmed)) {
    if (isLegacyPPathInput(trimmed)) {
      return 'Legacy /p/ paths are not allowed. Use https://schoolmart.in/ or /.';
    }
    return 'Use https://schoolmart.in/ or a clean internal / path.';
  }
  return undefined;
}

function normalizeIdList(existing: string[] | undefined, prefix: string, count: number): string[] {
  const next = (existing ?? []).slice(0, count);
  while (next.length < count) {
    next.push(generateId(prefix));
  }
  return next;
}

function buildGroupSubIdsMap(groups: WgNavigationGroupContract[]): Record<string, string[]> {
  const map: Record<string, string[]> = {};
  for (const group of groups) {
    map[group.id] = group.items.map((_, idx) => `${group.id}-item-${idx}`);
  }
  return map;
}

export function WondergartenFooterEditor({ value, onChange }: WondergartenFooterEditorProps) {
  const config = useMemo(() => toEditableFooterConfig(value), [value]);

  const [subItemIdsByGroup, setSubItemIdsByGroup] = useState<Record<string, string[]>>(() =>
    buildGroupSubIdsMap(config.groups)
  );
  const [expandedLinkGroups, setExpandedLinkGroups] = useState<Record<string, boolean>>({});
  const [legalLinkIds, setLegalLinkIds] = useState<string[]>(() =>
    config.legalLinks.map((_, idx) => `legal-${idx}`)
  );

  const commit = (next: WgFooterContract) => {
    onChange({
      groups: next.groups.map((g) => ({
        id: g.id,
        label: g.label,
        ...(g.href?.trim() ? { href: g.href.trim() } : {}),
        ...(g.description ? { description: g.description } : {}),
        ...(typeof g.visible === 'boolean' ? { visible: g.visible } : {}),
        items: g.items.map(cleanLinkField),
      })),
      contacts: next.contacts.map(cleanContact),
      schoolmartReturnLink: cleanReturnLink(next.schoolmartReturnLink),
      legalLinks: next.legalLinks.map(cleanLinkField),
    });
  };

  const updateGroup = (groupIndex: number, patch: Partial<WgNavigationGroupContract>) => {
    commit({
      ...config,
      groups: config.groups.map((group, idx) =>
        idx === groupIndex ? { ...group, ...patch } : group
      ),
    });
  };

  const handleAddGroup = () => {
    const newId = generateId('footer-group');
    setSubItemIdsByGroup((prev) => ({ ...prev, [newId]: [] }));
    commit({
      ...config,
      groups: [
        ...config.groups,
        {
          id: newId,
          label: 'New Footer Group',
          items: [],
          visible: true,
        },
      ],
    });
  };

  const handleRemoveGroup = (groupIndex: number) => {
    const target = config.groups[groupIndex];
    if (target) {
      setSubItemIdsByGroup((prev) => {
        if (!(target.id in prev)) return prev;
        const copy = { ...prev };
        delete copy[target.id];
        return copy;
      });
    }
    commit({
      ...config,
      groups: config.groups.filter((_, idx) => idx !== groupIndex),
    });
  };

  const handleMoveGroup = (fromIndex: number, toIndex: number) => {
    if (toIndex < 0 || toIndex >= config.groups.length) return;
    const next = [...config.groups];
    const [moved] = next.splice(fromIndex, 1);
    next.splice(toIndex, 0, moved);
    commit({ ...config, groups: next });
  };

  const handleAddGroupLink = (groupIndex: number) => {
    const group = config.groups[groupIndex];
    if (!group) return;
    const newId = generateId(`link-${group.id}`);
    setSubItemIdsByGroup((prev) => ({
      ...prev,
      [group.id]: [...normalizeIdList(prev[group.id], `link-${group.id}`, group.items.length), newId],
    }));
    updateGroup(groupIndex, {
      items: [...group.items, { label: 'New Link', href: '/design-planning', visible: true }],
    });
  };

  const handleUpdateGroupLink = (
    groupIndex: number,
    itemIndex: number,
    patch: Partial<WgHeaderLinkItem>
  ) => {
    const group = config.groups[groupIndex];
    if (!group) return;
    updateGroup(groupIndex, {
      items: group.items.map((item, idx) =>
        idx === itemIndex ? cleanLinkField({ ...item, ...patch }) : item
      ),
    });
  };

  const handleRemoveGroupLink = (groupIndex: number, itemIndex: number) => {
    const group = config.groups[groupIndex];
    if (!group) return;
    setSubItemIdsByGroup((prev) => {
      const next = normalizeIdList(prev[group.id], `link-${group.id}`, group.items.length);
      next.splice(itemIndex, 1);
      return { ...prev, [group.id]: next };
    });
    updateGroup(groupIndex, {
      items: group.items.filter((_, idx) => idx !== itemIndex),
    });
  };

  const handleMoveGroupLink = (groupIndex: number, fromIndex: number, toIndex: number) => {
    const group = config.groups[groupIndex];
    if (!group || toIndex < 0 || toIndex >= group.items.length) return;
    setSubItemIdsByGroup((prev) => {
      const next = normalizeIdList(prev[group.id], `link-${group.id}`, group.items.length);
      const [movedId] = next.splice(fromIndex, 1);
      next.splice(toIndex, 0, movedId);
      return { ...prev, [group.id]: next };
    });
    const nextItems = [...group.items];
    const [moved] = nextItems.splice(fromIndex, 1);
    nextItems.splice(toIndex, 0, moved);
    updateGroup(groupIndex, { items: nextItems });
  };

  const handleAddContact = () => {
    commit({
      ...config,
      contacts: [
        ...config.contacts,
        {
          id: generateId('contact'),
          label: 'Planning Support',
          value: 'Schedule a walkthrough',
          href: '/contact-us',
          visible: true,
        },
      ],
    });
  };

  const handleUpdateContact = (contactIndex: number, patch: Partial<WgFooterContactItem>) => {
    commit({
      ...config,
      contacts: config.contacts.map((contact, idx) =>
        idx === contactIndex ? { ...contact, ...patch } : contact
      ),
    });
  };

  const handleRemoveContact = (contactIndex: number) => {
    commit({
      ...config,
      contacts: config.contacts.filter((_, idx) => idx !== contactIndex),
    });
  };

  const handleMoveContact = (fromIndex: number, toIndex: number) => {
    if (toIndex < 0 || toIndex >= config.contacts.length) return;
    const next = [...config.contacts];
    const [moved] = next.splice(fromIndex, 1);
    next.splice(toIndex, 0, moved);
    commit({ ...config, contacts: next });
  };

  const handleAddLegalLink = () => {
    const newId = generateId('legal');
    setLegalLinkIds((prev) => [...normalizeIdList(prev, 'legal', config.legalLinks.length), newId]);
    commit({
      ...config,
      legalLinks: [
        ...config.legalLinks,
        { label: 'New Policy', href: '/privacy-policy', visible: true },
      ],
    });
  };

  const handleUpdateLegalLink = (index: number, patch: Partial<WgLinkField>) => {
    commit({
      ...config,
      legalLinks: config.legalLinks.map((item, idx) =>
        idx === index ? cleanLinkField({ ...item, ...patch }) : item
      ),
    });
  };

  const handleRemoveLegalLink = (index: number) => {
    setLegalLinkIds((prev) => {
      const next = normalizeIdList(prev, 'legal', config.legalLinks.length);
      next.splice(index, 1);
      return next;
    });
    commit({
      ...config,
      legalLinks: config.legalLinks.filter((_, idx) => idx !== index),
    });
  };

  const handleMoveLegalLink = (fromIndex: number, toIndex: number) => {
    if (toIndex < 0 || toIndex >= config.legalLinks.length) return;
    setLegalLinkIds((prev) => {
      const next = normalizeIdList(prev, 'legal', config.legalLinks.length);
      const [movedId] = next.splice(fromIndex, 1);
      next.splice(toIndex, 0, movedId);
      return next;
    });
    const nextLinks = [...config.legalLinks];
    const [moved] = nextLinks.splice(fromIndex, 1);
    nextLinks.splice(toIndex, 0, moved);
    commit({ ...config, legalLinks: nextLinks });
  };

  const groupsSection = schemaSections.groups;
  const contactsSection = schemaSections.contacts;
  const returnSection = schemaSections.schoolmartReturnLink;
  const legalSection = schemaSections.legalLinks;

  const groupsField = schemaFields['groups.groups'];
  const contactsField = schemaFields['contacts.contacts'];
  const returnField = schemaFields['schoolmartReturnLink.schoolmartReturnLink'];
  const legalField = schemaFields['legalLinks.legalLinks'];

  const activeLegalIds = normalizeIdList(legalLinkIds, 'legal', config.legalLinks.length);
  const editableLegalRows: EditableLinkRow[] = config.legalLinks.map((item, idx) => ({
    ...item,
    id: activeLegalIds[idx],
  }));

  const returnHrefError = getReturnHrefError(config.schoolmartReturnLink.href);

  return (
    <div className="space-y-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
        <div>
          <h4 className="text-sm font-black text-slate-900">Wondergarten Site Footer</h4>
          <p className="mt-0.5 text-xs text-slate-500">
            Configure grouped footer links, contacts, Schoolmart return CTA, and legal pages.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            const defaults = cloneDefaultFooterConfig();
            setSubItemIdsByGroup(buildGroupSubIdsMap(defaults.groups));
            setLegalLinkIds(defaults.legalLinks.map((_, idx) => `legal-${idx}`));
            commit(defaults);
          }}
          className="inline-flex items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-bold text-amber-900 transition hover:bg-amber-100"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Reset to Defaults</span>
        </button>
      </div>

      <WgEditorSection
        title={groupsSection?.title || 'Footer Navigation Groups'}
        subtitle={groupsSection?.description}
        badge={`${config.groups.length} groups`}
        defaultOpen={true}
      >
        {groupsField?.helperText && (
          <p className="text-xs text-slate-500">{groupsField.helperText}</p>
        )}

        <WgRepeatableListEditor<WgNavigationGroupContract>
          title={groupsField?.label || 'Navigation Columns'}
          items={config.groups}
          itemLabel={(group, idx) => group.label.trim() || `Group #${idx + 1}`}
          onAdd={handleAddGroup}
          onRemove={handleRemoveGroup}
          onMove={handleMoveGroup}
          onToggleVisible={(idx, visible) => updateGroup(idx, { visible })}
          addLabel="Add Footer Group"
          emptyMessage="No footer link groups configured. Brand, contacts, and legal bar remain visible."
          renderItem={(group, groupIndex) => {
            const groupHrefError = getLocalFooterPathError(group.href);
            const subIds = normalizeIdList(
              subItemIdsByGroup[group.id],
              `link-${group.id}`,
              group.items.length
            );
            const editableSubItems: EditableLinkRow[] = group.items.map((item, idx) => ({
              ...item,
              id: subIds[idx],
            }));
            const isSubOpen = Boolean(expandedLinkGroups[group.id]);
            const invalidSubCount = group.items.filter((item) =>
              Boolean(getLocalFooterPathError(item.href))
            ).length;

            return (
              <div className="space-y-4">
                <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                  <WgTextField
                    label="Group Heading"
                    value={group.label}
                    onChange={(nextLabel) => updateGroup(groupIndex, { label: nextLabel })}
                    placeholder="e.g. Spaces & Planning"
                    maxLength={120}
                    required
                  />
                  <WgTextField
                    label="Optional Heading Link"
                    value={group.href ?? ''}
                    onChange={(nextHref) =>
                      updateGroup(groupIndex, {
                        href: nextHref.trim() ? nextHref : undefined,
                      })
                    }
                    placeholder="/design-planning"
                    error={groupHrefError}
                  />
                </div>

                <WgTextField
                  label="Group Description"
                  value={group.description ?? ''}
                  onChange={(nextDescription) =>
                    updateGroup(groupIndex, {
                      description: nextDescription.trim() ? nextDescription : undefined,
                    })
                  }
                  placeholder="Optional concise summary for this footer column."
                  maxLength={500}
                />

                <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
                  <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-50/70 px-3.5 py-2.5">
                    <button
                      type="button"
                      aria-expanded={isSubOpen}
                      onClick={() =>
                        setExpandedLinkGroups((prev) => ({
                          ...prev,
                          [group.id]: !isSubOpen,
                        }))
                      }
                      className="inline-flex items-center gap-2 text-xs font-extrabold text-slate-800 hover:text-blue-700"
                    >
                      <ChevronDown
                        className={`h-3.5 w-3.5 text-slate-500 transition-transform ${
                          isSubOpen ? 'rotate-180' : ''
                        }`}
                        aria-hidden="true"
                      />
                      <span>{`Column Links (${group.items.length})`}</span>
                      {invalidSubCount > 0 && (
                        <span className="rounded-full bg-red-100 px-2 py-0.5 text-[10px] font-bold text-red-700">
                          {`${invalidSubCount} invalid`}
                        </span>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setExpandedLinkGroups((prev) => ({ ...prev, [group.id]: true }));
                        handleAddGroupLink(groupIndex);
                      }}
                      className="inline-flex items-center gap-1 rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1 text-[11px] font-bold text-blue-700 hover:bg-blue-100"
                    >
                      <Plus className="h-3 w-3" aria-hidden="true" />
                      <span>Add Column Link</span>
                    </button>
                  </div>

                  {isSubOpen && (
                    <div className="border-t border-slate-100 p-3.5">
                      <WgRepeatableListEditor<EditableLinkRow>
                        title="Links"
                        items={editableSubItems}
                        itemLabel={(item, idx) => item.label.trim() || `Link #${idx + 1}`}
                        onAdd={() => handleAddGroupLink(groupIndex)}
                        onRemove={(itemIdx) => handleRemoveGroupLink(groupIndex, itemIdx)}
                        onMove={(fromIdx, toIdx) =>
                          handleMoveGroupLink(groupIndex, fromIdx, toIdx)
                        }
                        onToggleVisible={(itemIdx, visible) =>
                          handleUpdateGroupLink(groupIndex, itemIdx, { visible })
                        }
                        addLabel="Add Column Link"
                        emptyMessage="No links in this column yet."
                        renderItem={(subItem, itemIndex) => (
                          <WgLinkFieldEditor
                            label="Footer Link"
                            value={subItem}
                            onChange={(nextLink) =>
                              handleUpdateGroupLink(groupIndex, itemIndex, nextLink)
                            }
                            error={getLocalFooterPathError(subItem.href)}
                            urlPlaceholder="/design-planning or /catalogues?brochure=slug"
                            showVisibilityToggle={false}
                            showNewTabToggle
                          />
                        )}
                      />
                    </div>
                  )}
                </div>
              </div>
            );
          }}
        />
      </WgEditorSection>

      <WgEditorSection
        title={contactsSection?.title || 'Contact Details'}
        subtitle={contactsSection?.description}
        badge={`${config.contacts.length} contacts`}
        defaultOpen={false}
      >
        {contactsField?.helperText && (
          <p className="text-xs text-slate-500">{contactsField.helperText}</p>
        )}

        <WgRepeatableListEditor<WgFooterContactItem>
          title={contactsField?.label || 'Footer Contacts'}
          items={config.contacts}
          itemLabel={(item, idx) => item.label.trim() || `Contact #${idx + 1}`}
          onAdd={handleAddContact}
          onRemove={handleRemoveContact}
          onMove={handleMoveContact}
          onToggleVisible={(idx, visible) => handleUpdateContact(idx, { visible })}
          addLabel="Add Contact"
          emptyMessage="No footer contacts configured yet."
          renderItem={(contact, contactIndex) => (
            <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
              <WgTextField
                label="Contact Label"
                value={contact.label}
                onChange={(label) => handleUpdateContact(contactIndex, { label })}
                placeholder="e.g. Email or Studio Line"
                maxLength={120}
                required
              />
              <WgTextField
                label="Display Value"
                value={contact.value}
                onChange={(nextValue) => handleUpdateContact(contactIndex, { value: nextValue })}
                placeholder="e.g. hello@schoolmart.in"
                maxLength={300}
                required
              />
              <WgTextField
                label="Destination URL (Optional)"
                value={contact.href ?? ''}
                onChange={(href) =>
                  handleUpdateContact(contactIndex, {
                    href: href.trim() ? href : undefined,
                  })
                }
                placeholder="mailto:..., tel:..., or /contact-us"
                error={getContactHrefError(contact.href)}
              />
            </div>
          )}
        />
      </WgEditorSection>

      <WgEditorSection
        title={returnSection?.title || 'Schoolmart Return Link'}
        subtitle={returnSection?.description}
        visible={config.schoolmartReturnLink.visible ?? true}
        onVisibleChange={(visible) =>
          commit({
            ...config,
            schoolmartReturnLink: { ...config.schoolmartReturnLink, visible },
          })
        }
        defaultOpen={false}
      >
        {returnField?.helperText && (
          <p className="text-xs text-slate-500">{returnField.helperText}</p>
        )}

        <WgLinkFieldEditor
          label={returnField?.label || 'Return Link'}
          value={config.schoolmartReturnLink}
          onChange={(nextReturn) =>
            commit({ ...config, schoolmartReturnLink: cleanReturnLink(nextReturn) })
          }
          error={returnHrefError}
          urlPlaceholder="https://schoolmart.in/ or /"
          showVisibilityToggle
          showNewTabToggle
        />
      </WgEditorSection>

      <WgEditorSection
        title={legalSection?.title || 'Legal & Policy Links'}
        subtitle={legalSection?.description}
        badge={`${config.legalLinks.length} links`}
        defaultOpen={false}
      >
        {legalField?.helperText && (
          <p className="text-xs text-slate-500">{legalField.helperText}</p>
        )}

        <WgRepeatableListEditor<EditableLinkRow>
          title={legalField?.label || 'Legal Links'}
          items={editableLegalRows}
          itemLabel={(item, idx) => item.label.trim() || `Legal Link #${idx + 1}`}
          onAdd={handleAddLegalLink}
          onRemove={handleRemoveLegalLink}
          onMove={handleMoveLegalLink}
          onToggleVisible={(idx, visible) => handleUpdateLegalLink(idx, { visible })}
          addLabel="Add Legal Link"
          emptyMessage="No legal links configured yet."
          renderItem={(legalItem, index) => (
            <WgLinkFieldEditor
              label="Policy Link"
              value={legalItem}
              onChange={(nextLink) => handleUpdateLegalLink(index, nextLink)}
              error={getLocalFooterPathError(legalItem.href)}
              urlPlaceholder="/privacy-policy or /terms-of-use"
              showVisibilityToggle={false}
              showNewTabToggle
            />
          )}
        />
      </WgEditorSection>
    </div>
  );
}
