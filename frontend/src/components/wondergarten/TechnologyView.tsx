import type { TechnologyConfig } from './technologyConfig'
import { WondergartenShell } from './WondergartenLayout'
import { WondergartenMedia } from './WondergartenMedia'
import { TechnologySolutionPicker } from './TechnologySolutionPicker'

type TechnologyViewProps = {
  config: TechnologyConfig
  onDemo?: (id: string) => void
}

export function TechnologyView({ config, onDemo }: TechnologyViewProps) {
  const { hero, solutions, demoNote } = config
  const { eyebrow, title, subtitle } = hero.heading
  const heroImage = hero.heroImage
  const hasImage = Boolean(heroImage?.src)
  const hasSolutions = solutions.length > 0
  const hasDemoNote = demoNote.trim().length > 0

  return (
    <WondergartenShell as="article">
      <div className="[overflow-wrap:anywhere] overflow-hidden bg-[var(--wg-mint)] text-[var(--wg-ink)]">
        <section className="relative px-5 pb-10 pt-12 sm:px-8 sm:pb-12 sm:pt-16 lg:pb-16 lg:pt-20">
          <div aria-hidden="true" className="pointer-events-none absolute inset-0">
            <span className="absolute -left-14 top-10 h-36 w-36 rounded-full bg-[var(--wg-sun)] opacity-70 sm:h-48 sm:w-48" />
            <span className="absolute -right-16 bottom-4 h-48 w-48 rotate-12 rounded-[3rem] bg-[var(--wg-sky)] opacity-60 sm:h-64 sm:w-64" />
            <span className="absolute left-[42%] top-8 hidden h-10 w-10 rounded-full border-4 border-[var(--wg-ink)] opacity-20 lg:block" />
            <span className="absolute bottom-10 left-1/4 hidden h-6 w-16 rotate-[-12deg] rounded-full bg-[var(--wg-ink)] opacity-10 lg:block" />
          </div>

          <div
            className={`relative mx-auto grid max-w-6xl items-center gap-10 lg:gap-14 ${
              hasImage ? 'lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)]' : 'max-w-3xl'
            }`}
          >
            <div className={hasImage ? 'max-w-xl' : 'max-w-3xl'}>
              {eyebrow.trim() ? (
                <p className="mb-4 inline-flex rounded-full border-2 border-[var(--wg-ink)] bg-[var(--wg-sun)] px-3 py-1 text-xs font-bold uppercase tracking-[0.16em] text-[var(--wg-ink)]">
                  {eyebrow}
                </p>
              ) : null}

              <h1 className="text-4xl font-black leading-[1.05] tracking-tight sm:text-5xl lg:text-6xl">
                {title}
              </h1>

              {subtitle.trim() ? (
                <p className="mt-5 max-w-xl text-base leading-relaxed text-[var(--wg-ink-body)] sm:text-lg">
                  {subtitle}
                </p>
              ) : null}

              {hasSolutions ? (
                <a
                  href="#technology-solutions"
                  className="group mt-8 inline-flex items-center gap-2 rounded-full border-2 border-[var(--wg-ink)] bg-[var(--wg-ink)] px-5 py-3 text-sm font-semibold text-[var(--wg-mint)] motion-safe:transition-transform motion-safe:hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--wg-ink)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--wg-mint)]"
                >
                  Technology solutions
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 16 16"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="h-4 w-4 motion-safe:transition-transform motion-safe:group-hover:translate-y-0.5"
                  >
                    <path d="M8 3v10M4 9l4 4 4-4" />
                  </svg>
                </a>
              ) : null}
            </div>

            {heroImage?.src ? (
              <div className="relative">
                <div className="relative aspect-[4/3] overflow-hidden rounded-[2rem] border-4 border-[var(--wg-ink)] bg-[var(--wg-sky)] shadow-[8px_8px_0_0_var(--wg-ink)] [&_img]:h-full [&_img]:w-full [&_img]:object-cover">
                  <WondergartenMedia
                    src={heroImage.src}
                    alt={heroImage.alt}
                    priority
                  />
                </div>
                <span
                  aria-hidden="true"
                  className="absolute -bottom-5 -left-5 h-16 w-16 rounded-full border-4 border-[var(--wg-ink)] bg-[var(--wg-sun)] sm:h-20 sm:w-20"
                />
                <span
                  aria-hidden="true"
                  className="absolute -right-3 -top-4 h-10 w-10 rotate-12 rounded-2xl border-4 border-[var(--wg-ink)] bg-[var(--wg-mint)]"
                />
              </div>
            ) : null}
          </div>
        </section>

        <section
          id="technology-solutions"
          aria-label="Technology solutions"
          className="relative scroll-mt-28 px-5 pb-12 sm:px-8 sm:pb-16"
        >
          <div className="relative mx-auto max-w-6xl">
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -right-6 -top-6 hidden h-20 w-20 rounded-full bg-[var(--wg-sun)] opacity-80 lg:block"
            />
            <div className="relative rounded-[2rem] border-4 border-[var(--wg-ink)] bg-white p-5 shadow-[8px_8px_0_0_var(--wg-ink)] sm:p-8">
              <TechnologySolutionPicker solutions={solutions} onDemo={onDemo} />
            </div>
          </div>
        </section>

        {hasDemoNote && hasSolutions ? (
          <div className="px-5 pb-14 sm:px-8 sm:pb-20">
            <div className="mx-auto flex max-w-6xl items-start gap-3 rounded-3xl border-2 border-[var(--wg-ink)] bg-[var(--wg-sky)] px-5 py-4 text-sm leading-relaxed text-[var(--wg-ink)] sm:items-center sm:px-6">
              <span
                aria-hidden="true"
                className="mt-1 h-3 w-3 shrink-0 rounded-full border-2 border-[var(--wg-ink)] bg-[var(--wg-sun)] sm:mt-0"
              />
              <p>{demoNote}</p>
            </div>
          </div>
        ) : null}
      </div>
    </WondergartenShell>
  )
}
