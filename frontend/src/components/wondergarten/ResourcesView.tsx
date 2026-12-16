import { useId, useMemo, useState } from 'react';
import { ChevronDown, FileText } from 'lucide-react';
import { useRequireLogin } from '@/components/common/LoginGate';
import { brochureHandoffUrl } from '@/lib/brochure-handoff';
import { ActionButton, CtaBanner } from './WondergartenActions';
import { SectionBand, SectionHeading, WondergartenShell } from './WondergartenLayout';
import { WondergartenMedia } from './WondergartenMedia';
import { WondergartenEmptyState } from './WondergartenStates';
import { isDestinationPublished } from './headerConfig';
import {
  resolveDownloadAction,
  resolveGuideAction,
  type ResourcesConfig,
  type WgResourceAction,
  type WgResourceDownloadItem,
  type WgResourceGuideItem,
} from './resourcesConfig';
import type { WgLinkField } from './contracts';
import './resources.css';

export interface ResourcesViewProps {
  config: ResourcesConfig;
  isPreview?: boolean;
  publishedPaths?: ReadonlySet<string>;
}

function useActionHref(action: WgResourceAction): string | null {
  return useMemo(() => {
    if (action.kind === 'link') return action.href;
    if (action.kind === 'handoff') {
      try {
        return brochureHandoffUrl(action.slug);
      } catch {
        return null;
      }
    }
    return null;
  }, [action]);
}

function ResourceActionButton({
  action,
  isPreview,
  loggedIn,
  unavailableLabel,
}: {
  action: WgResourceAction;
  isPreview: boolean;
  loggedIn: boolean;
  unavailableLabel: string;
}) {
  const href = useActionHref(action);
  const disabled = isPreview || !href;
  const label = !href
    ? unavailableLabel
    : isPreview
      ? 'Preview only'
      : action.kind === 'handoff'
        ? loggedIn
          ? 'Download guide'
          : 'Log in to download'
        : 'Open guide';

  return (
    <ActionButton
      variant="navy"
      size="sm"
      href={disabled ? undefined : href}
      disabled={disabled}
      className="wg-res-action"
    >
      {label}
    </ActionButton>
  );
}

function GuideCard({
  guide,
  isPreview,
  loggedIn,
  unavailableLabel,
}: {
  guide: WgResourceGuideItem;
  isPreview: boolean;
  loggedIn: boolean;
  unavailableLabel: string;
}) {
  const action = resolveGuideAction(guide);

  return (
    <article className="wg-res-guide-card" data-guide-status={action.kind}>
      {guide.audience.trim() ? (
        <span className="wg-res-guide-audience">{guide.audience}</span>
      ) : null}
      <h3 className="wg-res-guide-title">{guide.title}</h3>
      {guide.summary.trim() ? <p className="wg-res-guide-summary">{guide.summary}</p> : null}
      {action.kind === 'unavailable' ? (
        <span className="wg-res-unavailable-badge">{unavailableLabel}</span>
      ) : null}
      <div className="wg-res-guide-actions">
        <ResourceActionButton
          action={action}
          isPreview={isPreview}
          loggedIn={loggedIn}
          unavailableLabel={unavailableLabel}
        />
      </div>
    </article>
  );
}

function DownloadRow({
  item,
  isPreview,
  loggedIn,
  unavailableLabel,
}: {
  item: WgResourceDownloadItem;
  isPreview: boolean;
  loggedIn: boolean;
  unavailableLabel: string;
}) {
  const action = resolveDownloadAction(item);

  return (
    <li className="wg-res-download-item" data-download-status={action.kind}>
      <span className="wg-res-download-icon" aria-hidden="true">
        <FileText size={18} />
      </span>
      <div className="wg-res-download-body">
        <div className="wg-res-download-head">
          <span className="wg-res-download-title">{item.title}</span>
          {item.categoryTag.trim() ? (
            <span className="wg-res-download-tag">{item.categoryTag}</span>
          ) : null}
        </div>
        {item.description.trim() ? (
          <p className="wg-res-download-desc">{item.description}</p>
        ) : null}
      </div>
      <div className="wg-res-download-action">
        <ResourceActionButton
          action={action}
          isPreview={isPreview}
          loggedIn={loggedIn}
          unavailableLabel={unavailableLabel}
        />
      </div>
    </li>
  );
}

function isUsableCta(link: WgLinkField, publishedPaths?: ReadonlySet<string>): boolean {
  if (link.visible === false || !link.label.trim() || !link.href.trim()) {
    return false;
  }
  if (link.href.trim().startsWith('#')) {
    return true;
  }
  return isDestinationPublished(link.href, publishedPaths);
}

export function ResourcesView({ config, isPreview = false, publishedPaths }: ResourcesViewProps) {
  const { loggedIn } = useRequireLogin();
  const heroTitleId = useId();
  const guidesTitleId = useId();
  const faqsTitleId = useId();
  const downloadsTitleId = useId();
  const faqBaseId = useId().replace(/:/g, '');
  const [openFaqId, setOpenFaqId] = useState<string | null>(null);

  const visibleGuides = useMemo(
    () =>
      config.guides.items.filter(
        (item) => item.visible !== false && item.title.trim().length > 0
      ),
    [config.guides.items]
  );
  const visibleFaqs = useMemo(
    () =>
      config.faqs.items.filter(
        (item) =>
          item.visible !== false && item.question.trim().length > 0 && item.answer.trim().length > 0
      ),
    [config.faqs.items]
  );
  const visibleDownloads = useMemo(
    () =>
      config.downloads.items.filter(
        (item) => item.visible !== false && item.title.trim().length > 0
      ),
    [config.downloads.items]
  );

  const activeFaqId = visibleFaqs.some((item) => item.id === openFaqId) ? openFaqId : null;
  const hasHeroImage = Boolean(config.hero.heroImage.src?.trim());
  const showPrimaryHeroCta = isUsableCta(config.hero.primaryCta, publishedPaths);
  const showSecondaryHeroCta =
    config.downloads.visible !== false &&
    isUsableCta(config.hero.secondaryCta, publishedPaths);
  const showPrimaryClosingCta = isUsableCta(config.closingCta.primaryCta, publishedPaths);
  const showSecondaryClosingCta = isUsableCta(
    config.closingCta.secondaryCta,
    publishedPaths
  );

  return (
    <WondergartenShell
      as="article"
      surface="canvas"
      skipTargetId="resource-guides"
      className="wg-res-page"
    >
      {config.hero.visible === false && <h1 className="sr-only">Resources &amp; Guides</h1>}

      <SectionBand
        visible={config.hero.visible}
        surface="sky"
        decorativeShape="sky-cloud"
        spacing="hero"
        ariaLabelledBy={heroTitleId}
      >
        <div className={`wg-res-hero-grid ${hasHeroImage ? '' : 'wg-res-hero-grid--single'}`}>
          <div className="min-w-0">
            <SectionHeading
              id={heroTitleId}
              as="h1"
              eyebrow={config.hero.heading.eyebrow}
              showEyebrowLine
              title={config.hero.heading.title || 'Resources & Guides'}
              accentWord={config.hero.heading.accentWord}
              subtitle={config.hero.heading.subtitle}
            />

            {(showPrimaryHeroCta || showSecondaryHeroCta) && (
              <div className="wg-res-hero-actions">
                {showPrimaryHeroCta && (
                  <ActionButton
                    variant="yellow"
                    disabled={isPreview}
                    href={config.hero.primaryCta.href}
                    openInNewTab={config.hero.primaryCta.openInNewTab}
                  >
                    {config.hero.primaryCta.label}
                  </ActionButton>
                )}
                {showSecondaryHeroCta && (
                  <ActionButton
                    variant="outline"
                    disabled={isPreview}
                    href={config.hero.secondaryCta.href}
                    openInNewTab={config.hero.secondaryCta.openInNewTab}
                  >
                    {config.hero.secondaryCta.label}
                  </ActionButton>
                )}
              </div>
            )}
          </div>

          {hasHeroImage && (
            <div className="wg-res-hero-visual">
              <WondergartenMedia
                src={config.hero.heroImage.src}
                alt={config.hero.heroImage.alt || config.hero.heading.title}
                frame="blob"
                aspect="hero-blob"
                priority
              />
            </div>
          )}
        </div>
      </SectionBand>

      <SectionBand
        id="resource-guides"
        visible={config.guides.visible}
        surface="canvas"
        ariaLabelledBy={guidesTitleId}
      >
        <SectionHeading
          id={guidesTitleId}
          as="h2"
          eyebrow={config.guides.heading.eyebrow}
          showEyebrowLine
          title={config.guides.heading.title}
          accentWord={config.guides.heading.accentWord}
          subtitle={config.guides.heading.subtitle}
        />

        {visibleGuides.length === 0 ? (
          <div className="wg-res-empty">
            <WondergartenEmptyState icon="resources" title={config.guides.emptyMessage} />
          </div>
        ) : (
          <ul className="wg-res-guide-grid">
            {visibleGuides.map((guide) => (
              <li key={guide.id} className="wg-res-guide-cell">
                <GuideCard
                  guide={guide}
                  isPreview={isPreview}
                  loggedIn={loggedIn}
                  unavailableLabel={config.guides.unavailableLabel}
                />
              </li>
            ))}
          </ul>
        )}
      </SectionBand>

      <SectionBand
        id="resource-faqs"
        visible={config.faqs.visible}
        surface="warm"
        ariaLabelledBy={faqsTitleId}
      >
        <div className="wg-res-faq-shell">
          <SectionHeading
            id={faqsTitleId}
            as="h2"
            eyebrow={config.faqs.heading.eyebrow}
            showEyebrowLine
            title={config.faqs.heading.title}
            accentWord={config.faqs.heading.accentWord}
            subtitle={config.faqs.heading.subtitle}
          />

          {visibleFaqs.length === 0 ? (
            <div className="wg-res-empty">
              <WondergartenEmptyState icon="reading" title={config.faqs.emptyMessage} />
            </div>
          ) : (
            <ul className="wg-res-faq-list">
              {visibleFaqs.map((item, index) => {
                const isOpen = activeFaqId === item.id;
                const triggerId = `${faqBaseId}-faq-${index}-trigger`;
                const panelId = `${faqBaseId}-faq-${index}-panel`;
                return (
                  <li key={item.id} className="wg-res-faq-item">
                    <h3 className="wg-res-faq-question">
                      <button
                        type="button"
                        id={triggerId}
                        className="wg-res-faq-trigger"
                        aria-expanded={isOpen}
                        aria-controls={panelId}
                        onClick={() =>
                          setOpenFaqId((current) => (current === item.id ? null : item.id))
                        }
                      >
                        <span>{item.question}</span>
                        <ChevronDown
                          size={18}
                          aria-hidden="true"
                          className={`wg-res-faq-chevron${isOpen ? ' wg-res-faq-chevron--open' : ''}`}
                        />
                      </button>
                    </h3>
                    <div
                      id={panelId}
                      role="region"
                      aria-labelledby={triggerId}
                      hidden={!isOpen}
                      className="wg-res-faq-answer"
                    >
                      <p>{item.answer}</p>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </SectionBand>

      <SectionBand
        id="resource-downloads"
        visible={config.downloads.visible}
        surface="canvas"
        ariaLabelledBy={downloadsTitleId}
      >
        <div className="wg-res-downloads-shell">
          <div className="min-w-0">
            <SectionHeading
              id={downloadsTitleId}
              as="h2"
              eyebrow={config.downloads.heading.eyebrow}
              showEyebrowLine
              title={config.downloads.heading.title}
              accentWord={config.downloads.heading.accentWord}
              subtitle={config.downloads.heading.subtitle}
            />
            {visibleDownloads.length > 0 && config.downloads.note.trim() ? (
              <p className="wg-res-downloads-note">{config.downloads.note}</p>
            ) : null}
            {visibleDownloads.length > 0 &&
            !loggedIn &&
            config.downloads.signedOutNote.trim() ? (
              <p className="wg-res-auth-note">{config.downloads.signedOutNote}</p>
            ) : null}
          </div>

          <div className="wg-res-downloads-panel">
            {visibleDownloads.length === 0 ? (
              <WondergartenEmptyState
                icon="reading"
                title={config.downloads.emptyMessage}
              />
            ) : (
              <ul className="wg-res-download-list">
                {visibleDownloads.map((item) => (
                  <DownloadRow
                    key={item.id}
                    item={item}
                    isPreview={isPreview}
                    loggedIn={loggedIn}
                    unavailableLabel={config.downloads.unavailableLabel}
                  />
                ))}
              </ul>
            )}
          </div>
        </div>
      </SectionBand>

      <SectionBand visible={config.closingCta.visible} surface="warm" spacing="compact">
        <CtaBanner
          variant="navy-hill"
          eyebrow={config.closingCta.heading.eyebrow}
          title={config.closingCta.heading.title}
          subtitle={config.closingCta.heading.subtitle}
          image={config.closingCta.image.src || undefined}
          imageAlt={config.closingCta.image.alt}
          primaryAction={
            !isPreview && showPrimaryClosingCta
              ? {
                  label: config.closingCta.primaryCta.label,
                  href: config.closingCta.primaryCta.href,
                  openInNewTab: config.closingCta.primaryCta.openInNewTab,
                }
              : undefined
          }
          secondaryAction={
            !isPreview && showSecondaryClosingCta
              ? {
                  label: config.closingCta.secondaryCta.label,
                  href: config.closingCta.secondaryCta.href,
                  openInNewTab: config.closingCta.secondaryCta.openInNewTab,
                }
              : undefined
          }
        />
      </SectionBand>
    </WondergartenShell>
  );
}

export default ResourcesView;
