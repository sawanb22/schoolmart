import { isDestinationPublished } from './headerConfig';
import { useWondergartenNavigation } from '@/hooks/useWondergartenNavigation';
import { useId } from 'react';
import { ArrowRight } from 'lucide-react';
import { ActionButton, CtaBanner } from './WondergartenActions';
import { WondergartenShell, SectionBand, SectionHeading } from './WondergartenLayout';
import { WondergartenMedia } from './WondergartenMedia';
import { WondergartenEmptyState } from './WondergartenStates';
import { deriveWgInitials } from './contracts';
import type { AboutUsConfig } from './aboutUsConfig';

type AboutUsViewProps = {
  config: AboutUsConfig;
  isPreview?: boolean;
  useDefaultProjectsHref?: boolean;
};

function toBannerAction(link: AboutUsConfig['closing']['projectsCta']) {
  if (link.visible === false || !link.label.trim() || !link.href.trim()) {
    return undefined;
  }
  return {
    label: link.label,
    href: link.href,
    openInNewTab: link.openInNewTab,
    visible: true,
  };
}

export function AboutUsView({ config, isPreview = false, useDefaultProjectsHref = false }: AboutUsViewProps) {
  const {
    hero,
    philosophy,
    approach,
    affiliation,
    team,
    closing,
  } = config;

  const { publishedPaths } = useWondergartenNavigation();
  const allowed = (href: string) => !isPreview && isDestinationPublished(href, publishedPaths);
  const projectsCta = useDefaultProjectsHref && isDestinationPublished('/projects', publishedPaths)
    ? { ...closing.projectsCta, href: '/projects' }
    : closing.projectsCta;
  const heroHeadingId = useId();
  const philosophyHeadingId = useId();
  const approachHeadingId = useId();
  const affiliationHeadingId = useId();
  const teamHeadingId = useId();

  const heroImage = hero.heroImage;
  const hasHeroImage = Boolean(heroImage?.src.trim());
  const approachItems = approach.items.filter(
    item => item.visible && item.title.trim().length > 0
  );
  const teamMembers = team.members.filter(
    member => member.visible && member.name.trim().length > 0
  );
  const affiliationLink = affiliation.link;
  const hasAffiliationLink =
    affiliationLink.visible !== false &&
    affiliationLink.label.trim().length > 0 &&
    allowed(affiliationLink.href);
  const hasPhilosophyBody = philosophy.body.trim().length > 0;
  const hasApproachBody = approach.body.trim().length > 0;
  const hasAffiliationBody = affiliation.body.trim().length > 0;
  const closingTitle =
    closing.heading.title.trim() || 'Projects and consultation';
  const teamEmptyMessage =
    team.emptyMessage.trim() || 'Team profiles have not been published yet.';

  return (
    <WondergartenShell as="article">
      {isPreview ? (
        <div className="wg-container pt-4">
          <p
            role="status"
            className="rounded-2xl border border-[var(--wg-ink)]/20 bg-[var(--wg-sky)] px-4 py-3 text-sm font-semibold text-[var(--wg-ink)]"
          >
            Preview mode — draft About Us content is shown here.
          </p>
        </div>
      ) : null}

      <SectionBand
        id="about-hero"
        surface="canvas"
        decorativeShape="sky-cloud"
        spacing="hero"
        ariaLabelledBy={heroHeadingId}
      >
        <div
          className={`relative grid items-center gap-10 lg:gap-14 ${
            hasHeroImage
              ? 'lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)]'
              : 'max-w-3xl'
          }`}
        >
          <div className={hasHeroImage ? 'max-w-xl' : 'max-w-3xl'}>
            <SectionHeading
              id={heroHeadingId}
              as="h1"
              eyebrow={hero.heading.eyebrow}
              showEyebrowLine
              title={hero.heading.title}
              subtitle={hero.heading.subtitle}
            />
          </div>

          {hasHeroImage ? (
            <div className="relative">
              <div className="overflow-hidden rounded-[2rem] border-4 border-[var(--wg-ink)] bg-[var(--wg-sky)] shadow-[8px_8px_0_0_var(--wg-ink)]">
                <WondergartenMedia
                  src={heroImage.src}
                  alt={heroImage.alt}
                  frame="plain"
                  aspect="landscape"
                  priority
                />
              </div>
              <span
                aria-hidden="true"
                className="absolute -bottom-4 -left-3 h-16 w-16 rounded-full border-4 border-[var(--wg-ink)] bg-[var(--wg-sun)] sm:-bottom-5 sm:-left-5 sm:h-20 sm:w-20"
              />
              <span
                aria-hidden="true"
                className="absolute -right-3 -top-4 h-10 w-10 rotate-12 rounded-2xl border-4 border-[var(--wg-ink)] bg-[var(--wg-mint)]"
              />
            </div>
          ) : null}
        </div>
      </SectionBand>

      {philosophy.visible !== false ? (
        <SectionBand
          id="about-philosophy"
          surface="warm"
          ariaLabelledBy={philosophyHeadingId}
        >
          <div className="grid gap-8 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:items-start lg:gap-14">
            <SectionHeading
              id={philosophyHeadingId}
              as="h2"
              eyebrow={philosophy.heading.eyebrow}
              title={philosophy.heading.title}
              subtitle={philosophy.heading.subtitle}
            />
            {hasPhilosophyBody ? (
              <div className="rounded-[2rem] border border-[var(--wg-ink)]/15 bg-white p-6 shadow-[0_14px_36px_rgba(26,43,73,0.06)] sm:p-8">
                <span
                  aria-hidden="true"
                  className="mb-4 block h-1.5 w-14 rounded-full bg-[var(--wg-sun)]"
                />
                <p className="whitespace-pre-line text-base leading-relaxed text-[var(--wg-ink-body)] sm:text-lg">
                  {philosophy.body}
                </p>
              </div>
            ) : null}
          </div>
        </SectionBand>
      ) : null}

      {approach.visible !== false ? (
        <SectionBand
          id="about-approach"
          surface="canvas"
          ariaLabelledBy={approachHeadingId}
        >
          <SectionHeading
            id={approachHeadingId}
            as="h2"
            eyebrow={approach.heading.eyebrow}
            title={approach.heading.title}
            subtitle={approach.heading.subtitle}
          />
          {hasApproachBody ? (
            <p className="mt-5 max-w-3xl whitespace-pre-line text-base leading-relaxed text-[var(--wg-ink-body)] sm:text-lg">
              {approach.body}
            </p>
          ) : null}
          {approachItems.length > 0 ? (
            <ul className="mt-8 grid list-none gap-4 p-0 sm:grid-cols-2 lg:grid-cols-4">
              {approachItems.map((item, index) => (
                <li key={item.id} className="flex min-w-0">
                  <article className="flex h-full w-full flex-col gap-3 rounded-2xl border border-[var(--wg-ink)]/10 bg-white p-5 shadow-[0_10px_28px_rgba(26,43,73,0.05)]">
                    <span
                      aria-hidden="true"
                      className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--wg-sun)] text-sm font-black text-[var(--wg-ink)]"
                    >
                      {String(index + 1).padStart(2, '0')}
                    </span>
                    <h3 className="text-base font-bold leading-snug text-[var(--wg-ink)] sm:text-lg">
                      {item.title}
                    </h3>
                    {item.description.trim() ? (
                      <p className="text-sm leading-relaxed text-[var(--wg-ink-body)]">
                        {item.description}
                      </p>
                    ) : null}
                  </article>
                </li>
              ))}
            </ul>
          ) : null}
        </SectionBand>
      ) : null}

      {affiliation.visible !== false ? (
        <SectionBand
          id="about-affiliation"
          surface="sky"
          ariaLabelledBy={affiliationHeadingId}
        >
          <div className="grid gap-8 rounded-[2rem] border-2 border-[var(--wg-ink)] bg-white p-6 shadow-[6px_6px_0_0_var(--wg-ink)] sm:p-8 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center lg:gap-12 lg:p-10">
            <div className="min-w-0">
              <SectionHeading
                id={affiliationHeadingId}
                as="h2"
                eyebrow={affiliation.heading.eyebrow}
                title={affiliation.heading.title}
                subtitle={affiliation.heading.subtitle}
              />
              {hasAffiliationBody ? (
                <p className="mt-4 max-w-3xl whitespace-pre-line text-base leading-relaxed text-[var(--wg-ink-body)]">
                  {affiliation.body}
                </p>
              ) : null}
            </div>
            {hasAffiliationLink ? (
              <div className="lg:justify-self-end">
                <ActionButton
                  variant="navy"
                  size="lg"
                  href={affiliationLink.href}
                  openInNewTab={affiliationLink.openInNewTab}
                  icon={<ArrowRight size={16} />}
                  iconPosition="end"
                >
                  {affiliationLink.label}
                </ActionButton>
              </div>
            ) : null}
          </div>
        </SectionBand>
      ) : null}

      {team.visible !== false ? (
        <SectionBand
          id="about-team"
          surface="warm"
          ariaLabelledBy={teamHeadingId}
        >
          <SectionHeading
            id={teamHeadingId}
            as="h2"
            eyebrow={team.heading.eyebrow}
            title={team.heading.title}
            subtitle={team.heading.subtitle}
          />
          {teamMembers.length === 0 ? (
            <div className="mt-8">
              <WondergartenEmptyState icon="age" title={teamEmptyMessage} />
            </div>
          ) : (
            <ul className="mt-8 grid list-none gap-5 p-0 sm:grid-cols-2 lg:grid-cols-3">
              {teamMembers.map(member => (
                <li key={member.id} className="flex min-w-0">
                  <article className="flex h-full w-full flex-col overflow-hidden rounded-3xl border border-[var(--wg-ink)]/10 bg-white shadow-[0_14px_36px_rgba(26,43,73,0.06)]">
                    {member.portrait.src.trim() ? (
                      <WondergartenMedia
                        src={member.portrait.src}
                        alt={member.portrait.alt.trim() || `${member.name} portrait`}
                        frame="plain"
                        aspect="square"
                      />
                    ) : (
                      <div
                        aria-hidden="true"
                        className="flex aspect-square w-full items-center justify-center bg-[var(--wg-sky)]"
                      >
                        <span className="inline-flex h-24 w-24 items-center justify-center rounded-full border-2 border-[var(--wg-ink)]/15 bg-white text-3xl font-black text-[var(--wg-ink)]">
                          {deriveWgInitials(member.name)}
                        </span>
                      </div>
                    )}
                    <div className="flex flex-1 flex-col gap-2 p-5 sm:p-6">
                      <h3 className="text-lg font-bold leading-snug text-[var(--wg-ink)]">
                        {member.name}
                      </h3>
                      {member.role.trim() ? (
                        <p className="text-xs font-bold uppercase tracking-[0.12em] text-[var(--wg-ink-muted)]">
                          {member.role}
                        </p>
                      ) : null}
                      {member.bio.trim() ? (
                        <p className="whitespace-pre-line text-sm leading-relaxed text-[var(--wg-ink-body)]">
                          {member.bio}
                        </p>
                      ) : null}
                    </div>
                  </article>
                </li>
              ))}
            </ul>
          )}
        </SectionBand>
      ) : null}

      {closing.visible !== false ? (
        <SectionBand id="about-next-steps" surface="canvas" spacing="compact">
          <CtaBanner
            variant="navy-hill"
            eyebrow={closing.heading.eyebrow}
            title={closingTitle}
            subtitle={closing.heading.subtitle}
            primaryAction={allowed(closing.consultationCta.href) ? toBannerAction(closing.consultationCta) : undefined}
            secondaryAction={allowed(projectsCta.href) ? toBannerAction(projectsCta) : undefined}
            image={closing.image.src}
            imageAlt={closing.image.alt}
          />
        </SectionBand>
      ) : null}
    </WondergartenShell>
  );
}

export default AboutUsView;
