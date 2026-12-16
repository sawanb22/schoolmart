import { useId } from 'react';
import {
  Clock,
  ExternalLink,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { CtaBanner, WondergartenLink } from './WondergartenActions';
import { SectionBand, SectionHeading, WondergartenShell } from './WondergartenLayout';
import { WondergartenMedia } from './WondergartenMedia';
import { WondergartenEmptyState } from './WondergartenStates';
import { ContactForm } from './ContactForm';
import {
  isPublishedContactLink,
  type WgContactChannelItem,
  type WgContactConfig,
} from './contactConfig';
import './contact.css';

function ChannelIcon({ type }: { type: WgContactChannelItem['type'] }) {
  switch (type) {
    case 'phone':
      return <Phone size={18} aria-hidden="true" />;
    case 'email':
      return <Mail size={18} aria-hidden="true" />;
    case 'whatsapp':
      return <MessageCircle size={18} aria-hidden="true" />;
    case 'hours':
      return <Clock size={18} aria-hidden="true" />;
    case 'address':
      return <MapPin size={18} aria-hidden="true" />;
    default:
      return <ExternalLink size={18} aria-hidden="true" />;
  }
}

export interface ContactViewProps {
  config: WgContactConfig;
  initialChoiceId?: string;
  isPreview?: boolean;
  publishedPaths?: ReadonlySet<string>;
}

export function ContactView({
  config,
  initialChoiceId,
  isPreview = false,
  publishedPaths,
}: ContactViewProps) {
  const heroHeadingId = useId();
  const channelsHeadingId = useId();
  const emptyWorkspaceHeadingId = useId();

  const { hero, channels, form, closing } = config;
  const heroImage = hero.heroImage;
  const hasHeroImage = Boolean(heroImage?.src.trim());

  const visibleChannels = channels.items.filter(
    (item) =>
      item.visible &&
      (item.label.trim().length > 0 || item.value.trim().length > 0)
  );

  const allowedLink = (href: string) =>
    !isPreview && isPublishedContactLink(href, publishedPaths);

  const primaryAction =
    closing.primaryCta.visible !== false &&
    closing.primaryCta.label.trim() &&
    allowedLink(closing.primaryCta.href)
      ? {
          label: closing.primaryCta.label,
          href: closing.primaryCta.href,
          openInNewTab: closing.primaryCta.openInNewTab,
          visible: true,
        }
      : undefined;

  const secondaryAction =
    closing.secondaryCta.visible !== false &&
    closing.secondaryCta.label.trim() &&
    allowedLink(closing.secondaryCta.href)
      ? {
          label: closing.secondaryCta.label,
          href: closing.secondaryCta.href,
          openInNewTab: closing.secondaryCta.openInNewTab,
          visible: true,
        }
      : undefined;

  const showChannels = channels.visible !== false;
  const showForm = form.visible !== false;

  return (
    <WondergartenShell as="article" className="wg-contact-page">
      {isPreview ? (
        <div className="wg-container pt-4">
          <p
            role="status"
            className="rounded-2xl border border-[var(--wg-ink)]/20 bg-[var(--wg-sky)] px-4 py-3 text-sm font-semibold text-[var(--wg-ink)]"
          >
            Preview mode — draft Contact & Consultation layout is shown here.
          </p>
        </div>
      ) : null}

      {hero.visible !== false ? (
        <SectionBand
          id="contact-hero"
          surface="canvas"
          decorativeShape="sky-cloud"
          spacing="hero"
          ariaLabelledBy={heroHeadingId}
        >
          <div
            className={cn(
              'wg-contact-hero-grid',
              hasHeroImage ? 'wg-contact-hero-grid--with-media' : 'max-w-3xl'
            )}
          >
            <div className="min-w-0 max-w-2xl">
              <SectionHeading
                id={heroHeadingId}
                as="h1"
                eyebrow={hero.heading.eyebrow}
                showEyebrowLine
                title={hero.heading.title || 'Contact & Consultation'}
                accentWord={hero.heading.accentWord}
                subtitle={hero.heading.subtitle}
              />
            </div>

            {hasHeroImage ? (
              <div className="wg-contact-hero-media">
                <div className="wg-contact-hero-frame">
                  <WondergartenMedia
                    src={heroImage.src}
                    alt={heroImage.alt}
                    frame="plain"
                    aspect="landscape"
                    priority
                  />
                </div>
              </div>
            ) : null}
          </div>
        </SectionBand>
      ) : (
        <div className="wg-container pt-8">
          <h1 className="wg-visually-hidden">
            {hero.heading.title || 'Contact & Consultation'}
          </h1>
        </div>
      )}

      {showChannels || showForm ? (
        <SectionBand
          id="consultation-desk"
          surface="warm"
          ariaLabelledBy={showChannels ? channelsHeadingId : undefined}
        >
          <div
            className={cn(
              'wg-contact-workspace',
              showChannels && showForm && 'wg-contact-workspace--split'
            )}
          >
            {showChannels ? (
              <div className="wg-contact-channels-col">
                <SectionHeading
                  id={channelsHeadingId}
                  as="h2"
                  eyebrow={channels.heading.eyebrow}
                  title={channels.heading.title}
                  subtitle={channels.heading.subtitle}
                />

                {visibleChannels.length === 0 ? (
                  <WondergartenEmptyState
                    icon="resources"
                    title={
                      channels.emptyMessage.trim() ||
                      'Contact channels will be published soon.'
                    }
                  />
                ) : (
                  <ul className="wg-contact-channel-list">
                    {visibleChannels.map((channel) => {
                      const canLink =
                        Boolean(channel.href.trim()) && allowedLink(channel.href);
                      const displayValue = channel.value.trim() || channel.label;
                      return (
                        <li key={channel.id}>
                          <article
                            className="wg-contact-channel-card"
                            data-channel-type={channel.type}
                          >
                            <span className="wg-contact-channel-icon">
                              <ChannelIcon type={channel.type} />
                            </span>
                            <div className="wg-contact-channel-body">
                              {channel.label.trim() ? (
                                <h3 className="wg-contact-channel-label">
                                  {channel.label}
                                </h3>
                              ) : null}
                              <p className="wg-contact-channel-value">
                                {canLink ? (
                                  <WondergartenLink
                                    href={channel.href}
                                    openInNewTab={channel.openInNewTab}
                                    className="wg-contact-channel-link"
                                  >
                                    <span>{displayValue}</span>
                                    {channel.openInNewTab ? (
                                      <ExternalLink
                                        size={14}
                                        aria-hidden="true"
                                        className="shrink-0"
                                      />
                                    ) : null}
                                  </WondergartenLink>
                                ) : (
                                  displayValue
                                )}
                              </p>
                              {channel.description.trim() ? (
                                <p className="wg-contact-channel-desc">
                                  {channel.description}
                                </p>
                              ) : null}
                            </div>
                          </article>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            ) : null}

            {showForm ? (
              <ContactForm
                config={config}
                initialChoiceId={initialChoiceId}
                isPreview={isPreview}
              />
            ) : null}
          </div>
        </SectionBand>
      ) : (
        <SectionBand
          id="consultation-desk"
          surface="warm"
          ariaLabelledBy={emptyWorkspaceHeadingId}
        >
          <h2 id={emptyWorkspaceHeadingId} className="wg-visually-hidden">
            Consultation Desk
          </h2>
          <WondergartenEmptyState
            icon="architecture"
            title="Contact channels and consultation form are currently hidden."
            description="Publish at least one section in the Wondergarten Contact editor."
          />
        </SectionBand>
      )}

      {closing.visible !== false ? (
        <SectionBand id="contact-next-steps" surface="canvas" spacing="compact">
          <CtaBanner
            variant="navy-hill"
            eyebrow={closing.heading.eyebrow}
            title={closing.heading.title || 'Ready to Plan Your Kindergarten?'}
            subtitle={closing.heading.subtitle}
            primaryAction={primaryAction}
            secondaryAction={secondaryAction}
            image={closing.image.src}
            imageAlt={closing.image.alt}
          />
        </SectionBand>
      ) : null}
    </WondergartenShell>
  );
}

export default ContactView;
