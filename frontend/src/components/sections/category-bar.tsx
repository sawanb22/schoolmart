import { safeHref } from '@/lib/richtext-normalizer';
import { wondergartenEntry } from '@/lib/site-routing';
import { useEffect, useRef, useState, useId } from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown, Circle } from 'lucide-react';
import {
  CATEGORY_ICONS,
  subjectLinks,
  resolveCategoryIconName,
  resolveHomepageCategories,
  type CategoryItem,
} from './homepage-categories';
import { useSiteContent } from '@/contexts/SiteContentContext';
import { HomeCategoryBarSkeleton } from '@/components/ui/page-skeleton';

function CategoryTile({ icon, label, href, subjects, scienceHref }: CategoryItem) {
  const iconKey = resolveCategoryIconName({ icon, label, href, subjects });
  const Icon = CATEGORY_ICONS[iconKey] || Circle;
  const className = 'flex w-full cursor-pointer flex-col items-center justify-center gap-1.5 px-0 hover:text-sm-blue transition-colors sm:px-2 lg:px-0';
  const content = (
    <>
      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gray-50 text-gray-600 transition-all duration-300 group-hover:bg-blue-50 group-hover:text-sm-blue sm:h-12 sm:w-12 md:h-14 md:w-14">
        <Icon className="h-5 w-5 sm:h-5 sm:w-5 md:h-7 md:w-7" />
      </div>
      <span className="text-[11px] leading-tight font-bold text-center text-gray-700 tracking-tight uppercase transition-colors group-hover:text-sm-blue sm:text-[12px] lg:text-[12px]">
        {subjects ? (
          <span className="inline-flex items-center justify-center gap-0.5">
            <span>{label}</span>
            <ChevronDown aria-hidden className="size-3.5 shrink-0" />
          </span>
        ) : (
          label
        )}
      </span>

      <div className="absolute -bottom-[8px] left-0 h-[3px] w-full origin-center scale-x-0 bg-sm-green transition-transform duration-300 group-hover:scale-x-100" />
    </>
  );
  const destination = safeHref(href);
  if (!subjects && !destination) return null;
  const specialist = destination && wondergartenEntry(destination);
  const external = destination && /^https?:\/\//i.test(destination);
  return (
    <div className="relative group min-w-0 shrink-0 focus-within:z-10">
      {subjects ? <SubjectChooser className={className} links={subjectLinks(href, scienceHref)}>{content}</SubjectChooser>
        : specialist ? <a href={specialist} className={className}>{content}</a>
        : external ? <a href={destination} target="_blank" rel="noopener noreferrer" className={className}>{content}</a>
        : <Link to={destination ?? '/'} className={className}>{content}</Link>}
    </div>
  );
}

function SubjectChooser({ children, className, links }: { children: React.ReactNode; className: string; links: string[][] }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    const dismiss = (event: PointerEvent) => {
      if (!trigger.current?.parentElement?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', dismiss);
    return () => document.removeEventListener('pointerdown', dismiss);
  }, [open]);
  return (
    <div onBlur={event => {
      if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
    }} onKeyDown={event => {
      if (event.key === 'Escape' && open) {
        setOpen(false);
        trigger.current?.focus();
      }
    }}>
      <button type="button" ref={trigger} className={className} aria-expanded={open}
        aria-controls={id} onClick={() => setOpen(!open)}>{children}</button>
      <div
        id={id}
        hidden={!open}
        className="absolute left-0 top-full z-20 mt-2 w-40 rounded-xl border border-gray-200 bg-white p-1 shadow-lg group-[:nth-child(3n+2)]:left-1/2 group-[:nth-child(3n+2)]:-translate-x-1/2 group-[:nth-child(3n)]:left-auto group-[:nth-child(3n)]:right-0 sm:group-[:nth-child(3n+2)]:translate-x-0 sm:group-[:nth-child(3n)]:right-auto sm:left-1/2 sm:-translate-x-1/2 sm:group-[:first-child]:left-0 sm:group-[:first-child]:translate-x-0 sm:group-[:last-child]:left-auto sm:group-[:last-child]:right-0 sm:group-[:last-child]:translate-x-0"
      >
        {links.map(([subject, link]) => (
          <Link key={subject} to={link} onClick={() => setOpen(false)}
            className="block rounded-lg px-3 py-3 text-sm font-semibold hover:bg-blue-50 focus-visible:bg-blue-50">{subject}</Link>
        ))}
      </div>
    </div>
  );
}

const CategoryBar = () => {
  const containerRef = useRef<HTMLDivElement>(null);
  const iconsRef = useRef<HTMLDivElement>(null);
  const { content, loading } = useSiteContent();

  const categories: CategoryItem[] = resolveHomepageCategories(content.home_categories);

  const hasAnimatedRef = useRef(false);

  useEffect(() => {
    if (loading || categories.length === 0) return;
    if (hasAnimatedRef.current) return;
    hasAnimatedRef.current = true;

    if (typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return;
    }

    let ctx: { revert(): void } | undefined;
    let cancelled = false;

    import('gsap').then(({ default: gsap }) => {
      if (cancelled) return;
      ctx = gsap.context(() => {
        gsap.fromTo(
          containerRef.current,
          { opacity: 0.8 },
          { opacity: 1, duration: 0.3, delay: 0.05, ease: 'power2.out' }
        );
        gsap.fromTo(
          iconsRef.current?.children || [],
          { y: 10, scale: 0.95, opacity: 0.8 },
          { y: 0, scale: 1, opacity: 1, duration: 0.4, stagger: 0.04, delay: 0.05, ease: 'back.out(1.7)' }
        );
      });
    });
    return () => {
      cancelled = true;
      ctx?.revert();
    };
  }, [loading, categories.length]);

  if (loading) {
    return <HomeCategoryBarSkeleton />;
  }

  if (categories.length === 0) {
    return null;
  }

  return (
    <div
      ref={containerRef}
      className="category-bar bg-white border-b border-gray-100 pb-0 relative z-[60]"
    >
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
        <div
          ref={iconsRef}
          className={`grid grid-cols-3 items-start gap-x-1 gap-y-3 py-3 sm:grid-cols-4 md:flex md:flex-wrap md:items-start md:justify-center md:gap-x-6 md:gap-y-3 md:py-2.5 lg:gap-y-2 ${
            categories.length <= 9
              ? 'lg:grid lg:grid-flow-col lg:auto-cols-fr lg:gap-x-1'
              : categories.length <= 12
                ? 'lg:flex lg:flex-wrap lg:justify-center lg:gap-x-6 xl:grid xl:grid-flow-col xl:auto-cols-fr xl:gap-x-0.5'
                : 'lg:grid lg:grid-cols-9 lg:gap-x-1'
          }`}
        >
          {categories.map(item => <CategoryTile key={item.href + ':' + item.label} {...item} />)}
        </div>
      </div>
    </div>
  );
};

export default CategoryBar;
