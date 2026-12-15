import {
  useEffect,
  useRef,
  useState,
  type FocusEvent,
  type FormEvent,
  type KeyboardEvent,
  type MouseEvent,
  type MutableRefObject,
  type PointerEvent,
} from 'react';
import { ArrowRight, ChevronDown, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { WgHeaderContract } from './contracts';
import type { WgHeaderSearchSuggestion } from './headerConfig';
import {
  BrandIdentityContent,
  HeaderDestinationLink,
  HeaderSearchContent,
} from './WondergartenHeaderParts';
import { isGroupDestinationActive, type HeaderRouteContext } from './headerRouteUtils';

export interface DesktopMegaNavProps {
  idPrefix: string;
  config: WgHeaderContract;
  routeCtx: HeaderRouteContext;
  openGroupId: string | null;
  triggerRefs: MutableRefObject<Record<string, HTMLButtonElement | null>>;
  panelRefs: MutableRefObject<Record<string, HTMLDivElement | null>>;
  onTriggerClick: (groupId: string, event: MouseEvent<HTMLButtonElement>) => void;
  onItemPointerEnter: (groupId: string, event: PointerEvent<HTMLLIElement>) => void;
  onItemPointerLeave: (groupId: string, event: PointerEvent<HTMLLIElement>) => void;
  onItemBlur: (groupId: string, event: FocusEvent<HTMLLIElement>) => void;
  onItemKeyDown: (groupId: string, event: KeyboardEvent<HTMLLIElement>) => void;
  onNavigate: () => void;
}

export function DesktopMegaNav({
  idPrefix,
  config,
  routeCtx,
  openGroupId,
  triggerRefs,
  panelRefs,
  onTriggerClick,
  onItemPointerEnter,
  onItemPointerLeave,
  onItemBlur,
  onItemKeyDown,
  onNavigate,
}: DesktopMegaNavProps) {
  return (
    <nav className="wg-header-nav" aria-label="Primary">
      <ul className="wg-nav-list">
        {config.primaryItems.map((group) => {
          const hasItems = group.items.length > 0;
          const triggerId = `${idPrefix}-trigger-${group.id}`;
          const panelId = `${idPrefix}-panel-${group.id}`;
          const isOpen = openGroupId === group.id;
          const isGroupActive = isGroupDestinationActive(group, routeCtx);

          if (!hasItems) {
            if (!group.href) {
              return null;
            }
            return (
              <li key={group.id} className="wg-nav-item">
                <HeaderDestinationLink
                  href={group.href}
                  routeCtx={routeCtx}
                  showExternalIcon
                  className="wg-nav-link"
                  onNavigate={onNavigate}
                >
                  {group.label}
                </HeaderDestinationLink>
              </li>
            );
          }

          const showIntroCard = Boolean(group.href || group.description);

          return (
            <li
              key={group.id}
              className={cn('wg-nav-item', isOpen && 'wg-nav-item--open')}
              onPointerEnter={(event) => onItemPointerEnter(group.id, event)}
              onPointerLeave={(event) => onItemPointerLeave(group.id, event)}
              onBlur={(event) => onItemBlur(group.id, event)}
              onKeyDown={(event) => onItemKeyDown(group.id, event)}
            >
              <button
                ref={(el) => {
                  triggerRefs.current[group.id] = el;
                }}
                type="button"
                id={triggerId}
                aria-expanded={isOpen}
                aria-controls={panelId}
                className={cn('wg-nav-trigger', isGroupActive && 'wg-nav-trigger--active')}
                onClick={(event) => onTriggerClick(group.id, event)}
              >
                <span className="wg-nav-trigger-label">{group.label}</span>
                <ChevronDown
                  size={15}
                  strokeWidth={2.2}
                  className="wg-nav-chevron"
                  aria-hidden="true"
                />
              </button>

              <div
                ref={(el) => {
                  panelRefs.current[group.id] = el;
                }}
                id={panelId}
                hidden={!isOpen}
                className="wg-mega-panel"
              >
                <div
                  className={cn(
                    'wg-mega-panel-inner',
                    !showIntroCard && 'wg-mega-panel-inner--no-intro'
                  )}
                >
                  {showIntroCard && (
                    <div className="wg-mega-intro">
                      <p className="wg-mega-intro-title">{group.label}</p>
                      {group.description && (
                        <p className="wg-mega-intro-desc">{group.description}</p>
                      )}
                      {group.href && (
                        <HeaderDestinationLink
                          href={group.href}
                          routeCtx={routeCtx}
                          className="wg-mega-overview-link"
                          onNavigate={onNavigate}
                        >
                          <span>{`${group.label} overview`}</span>
                          <ArrowRight size={15} aria-hidden="true" />
                        </HeaderDestinationLink>
                      )}
                    </div>
                  )}

                  <ul
                    className={cn(
                      'wg-mega-grid',
                      group.items.length >= 8 && 'wg-mega-grid--dense'
                    )}
                  >
                    {group.items.map((item, idx) => (
                      <li key={`${group.id}-${idx}-${item.href}`} className="wg-mega-grid-item">
                        <HeaderDestinationLink
                          href={item.href}
                          openInNewTab={item.openInNewTab}
                          routeCtx={routeCtx}
                          showExternalIcon
                          className="wg-mega-link"
                          onNavigate={onNavigate}
                        >
                          <span className="wg-mega-link-title">{item.label}</span>
                          {item.description && (
                            <span className="wg-mega-link-desc">{item.description}</span>
                          )}
                        </HeaderDestinationLink>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

export interface MobileNavDrawerProps {
  idPrefix: string;
  drawerId: string;
  drawerSearchInputId: string;
  drawerOpen: boolean;
  onClose: () => void;
  returnFocusRef: MutableRefObject<HTMLButtonElement | null>;
  suppressFocusReturnRef?: MutableRefObject<boolean>;
  config: WgHeaderContract;
  brandTitle: string;
  showCustomLogo: boolean;
  onLogoError: () => void;
  routeCtx: HeaderRouteContext;
  hasCta: boolean;
  searchQuery: string;
  onQueryChange: (nextQuery: string) => void;
  onSearchSubmit: (event: FormEvent<HTMLFormElement>) => void;
  suggestions: WgHeaderSearchSuggestion[];
}

export function MobileNavDrawer({
  idPrefix,
  drawerId,
  drawerSearchInputId,
  drawerOpen,
  onClose,
  returnFocusRef,
  suppressFocusReturnRef,
  config,
  brandTitle,
  showCustomLogo,
  onLogoError,
  routeCtx,
  hasCta,
  searchQuery,
  onQueryChange,
  onSearchSubmit,
  suggestions,
}: MobileNavDrawerProps) {
  const [expandedDrawerGroups, setExpandedDrawerGroups] = useState<Record<string, boolean>>({});
  const drawerRef = useRef<HTMLDialogElement>(null);
  const drawerSheetRef = useRef<HTMLDivElement>(null);
  const drawerCloseBtnRef = useRef<HTMLButtonElement>(null);
  const wasDrawerOpenRef = useRef(false);
  const drawerCancelNotifiedRef = useRef(false);
  const drawerPointerDownSeenRef = useRef(false);
  const drawerPointerStartedOutsideRef = useRef(false);

  useEffect(() => {
    const dialog = drawerRef.current;
    if (!dialog) {
      return;
    }

    drawerCancelNotifiedRef.current = false;

    if (drawerOpen) {
      wasDrawerOpenRef.current = true;
      if (typeof dialog.showModal === 'function') {
        if (!dialog.open && !dialog.hasAttribute('open')) {
          try {
            dialog.showModal();
          } catch {
            dialog.setAttribute('open', '');
          }
        }
      } else {
        dialog.setAttribute('open', '');
      }
      drawerCloseBtnRef.current?.focus();
    } else {
      if (typeof dialog.close === 'function') {
        if (dialog.open || dialog.hasAttribute('open')) {
          try {
            dialog.close();
          } catch {
            dialog.removeAttribute('open');
          }
        }
      } else {
        dialog.removeAttribute('open');
      }
      if (wasDrawerOpenRef.current) {
        wasDrawerOpenRef.current = false;
        const shouldSuppressFocus = suppressFocusReturnRef?.current ?? false;
        if (suppressFocusReturnRef) {
          suppressFocusReturnRef.current = false;
        }
        if (!shouldSuppressFocus) {
          returnFocusRef.current?.focus();
        }
      }
    }
  }, [drawerOpen, returnFocusRef, suppressFocusReturnRef]);

  const toggleDrawerGroup = (groupId: string) => {
    setExpandedDrawerGroups((prev) => ({
      ...prev,
      [groupId]: !prev[groupId],
    }));
  };

  return (
    <dialog
      ref={drawerRef}
      id={drawerId}
      className="wg-nav-drawer"
      aria-label="Site menu"
      {...({ closedby: 'any' } as Record<string, string>)}
      onClose={() => {
        if (drawerCancelNotifiedRef.current) {
          drawerCancelNotifiedRef.current = false;
          return;
        }
        if (drawerOpen) {
          onClose();
        }
      }}
      onCancel={(event) => {
        event.preventDefault();
        drawerCancelNotifiedRef.current = true;
        queueMicrotask(() => {
          drawerCancelNotifiedRef.current = false;
        });
        onClose();
      }}
      onPointerDown={(event) => {
        drawerPointerDownSeenRef.current = true;
        const sheet = drawerSheetRef.current;
        drawerPointerStartedOutsideRef.current = Boolean(
          sheet && !sheet.contains(event.target as Node)
        );
      }}
      onPointerUp={(event) => {
        const sheet = drawerSheetRef.current;
        if (
          drawerPointerStartedOutsideRef.current &&
          sheet &&
          !sheet.contains(event.target as Node)
        ) {
          drawerPointerDownSeenRef.current = false;
          drawerPointerStartedOutsideRef.current = false;
          onClose();
          return;
        }
        drawerPointerStartedOutsideRef.current = false;
      }}
      onClick={(event) => {
        const sheet = drawerSheetRef.current;
        if (event.target !== drawerRef.current) {
          drawerPointerDownSeenRef.current = false;
          return;
        }
        if (!drawerPointerDownSeenRef.current && sheet && !sheet.contains(event.target as Node)) {
          onClose();
        }
        drawerPointerDownSeenRef.current = false;
      }}
    >
      {drawerOpen && (
        <div ref={drawerSheetRef} className="wg-nav-drawer-sheet">
          <div className="wg-drawer-header">
            <HeaderDestinationLink
              href="/"
              routeCtx={routeCtx}
              ariaLabel={`${brandTitle} home`}
              className="wg-header-brand"
              onNavigate={onClose}
            >
              <BrandIdentityContent
                brandTitle={brandTitle}
                brandLogo={config.brandLogo}
                showCustomLogo={showCustomLogo}
                onLogoError={onLogoError}
              />
            </HeaderDestinationLink>

            <button
              ref={drawerCloseBtnRef}
              type="button"
              aria-label="Close menu"
              autoFocus
              className="wg-drawer-close-btn"
              onClick={onClose}
            >
              <X size={20} aria-hidden="true" />
            </button>
          </div>

          <div className="wg-drawer-body">
            {config.searchEnabled !== false && (
              <search aria-label="Search site" className="wg-drawer-search">
                <HeaderSearchContent
                  inputId={drawerSearchInputId}
                  brandTitle={brandTitle}
                  searchPlaceholder={config.searchPlaceholder}
                  searchQuery={searchQuery}
                  onQueryChange={onQueryChange}
                  onSubmit={onSearchSubmit}
                  suggestions={suggestions}
                  routeCtx={routeCtx}
                  onNavigate={onClose}
                  keyPrefix="drawer"
                />
              </search>
            )}

            <nav className="wg-drawer-nav" aria-label="Mobile menu">
              <ul className="wg-drawer-list">
                {config.primaryItems.map((group) => {
                  const hasItems = group.items.length > 0;
                  const sectionId = `${idPrefix}-drawer-group-${group.id}`;
                  const expanded = Boolean(expandedDrawerGroups[group.id]);

                  if (!hasItems) {
                    if (!group.href) {
                      return null;
                    }
                    return (
                      <li key={group.id} className="wg-drawer-group">
                        <HeaderDestinationLink
                          href={group.href}
                          routeCtx={routeCtx}
                          showExternalIcon
                          className="wg-drawer-direct-link"
                          onNavigate={onClose}
                        >
                          {group.label}
                        </HeaderDestinationLink>
                      </li>
                    );
                  }

                  return (
                    <li key={group.id} className="wg-drawer-group">
                      <button
                        type="button"
                        aria-expanded={expanded}
                        aria-controls={sectionId}
                        className="wg-drawer-accordion-btn"
                        onClick={() => toggleDrawerGroup(group.id)}
                      >
                        <span className="wg-drawer-accordion-label">{group.label}</span>
                        <ChevronDown
                          size={16}
                          strokeWidth={2.2}
                          className="wg-nav-chevron"
                          aria-hidden="true"
                        />
                      </button>

                      <ul id={sectionId} hidden={!expanded} className="wg-drawer-sublist">
                        {group.href && (
                          <li className="wg-drawer-subitem">
                            <HeaderDestinationLink
                              href={group.href}
                              routeCtx={routeCtx}
                              className="wg-drawer-link wg-drawer-link--overview"
                              onNavigate={onClose}
                            >
                              <span>{`${group.label} overview`}</span>
                              <ArrowRight size={14} aria-hidden="true" />
                            </HeaderDestinationLink>
                          </li>
                        )}

                        {group.items.map((item, idx) => (
                          <li
                            key={`drawer-${group.id}-${idx}-${item.href}`}
                            className="wg-drawer-subitem"
                          >
                            <HeaderDestinationLink
                              href={item.href}
                              openInNewTab={item.openInNewTab}
                              routeCtx={routeCtx}
                              showExternalIcon
                              className="wg-drawer-link"
                              onNavigate={onClose}
                            >
                              {item.label}
                            </HeaderDestinationLink>
                          </li>
                        ))}
                      </ul>
                    </li>
                  );
                })}
              </ul>
            </nav>
          </div>

          {hasCta && (
            <div className="wg-drawer-footer">
              <HeaderDestinationLink
                href={config.cta.href}
                openInNewTab={config.cta.openInNewTab}
                routeCtx={routeCtx}
                showExternalIcon
                className="wg-btn wg-btn--yellow wg-drawer-cta"
                onNavigate={onClose}
              >
                {config.cta.label}
              </HeaderDestinationLink>
            </div>
          )}
        </div>
      )}
    </dialog>
  );
}
