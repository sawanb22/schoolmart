import {
  Atom,
  Blocks,
  Compass,
  Pencil,
  Ruler,
  Sofa,
  Armchair,
  Circle,
  Brain,
  Monitor,
  Building2,
  Microscope,
  Users,
  Lightbulb,
  GraduationCap,
  BookOpen,
  Cpu,
  Wrench,
  ShieldCheck,
  Globe,
  Rocket,
  Sparkles,
  Layers,
  Trophy,
  Palette,
  Volleyball,
  Dumbbell,
  Medal,
  Activity,
  Laptop,
  Calculator,
  FlaskConical,
  Library,
  TestTube,
  Zap,
  type LucideIcon,
} from 'lucide-react';

export const CATEGORY_ICONS: Record<string, LucideIcon> = {
  Ruler,
  Armchair,
  Sofa,
  Circle,
  Brain,
  Monitor,
  Building2,
  Microscope,
  Users,
  Lightbulb,
  GraduationCap,
  BookOpen,
  Cpu,
  Wrench,
  ShieldCheck,
  Globe,
  Rocket,
  Sparkles,
  Layers,
  Trophy,
  Palette,
  Volleyball,
  Dumbbell,
  Medal,
  Activity,
  Laptop,
  Calculator,
  FlaskConical,
  Library,
  TestTube,
  Blocks,
  Atom,
  Compass,
  Pencil,
  Zap,
};

export interface CategoryItem {
  icon: string;
  label: string;
  href: string;
  active?: boolean;
  subjects?: boolean;
  scienceHref?: string;
}

export const DEFAULT_CATEGORIES: CategoryItem[] = [
  { icon: 'Ruler', label: 'Campus Design', href: '/campus-design', active: true },
  { icon: 'Armchair', label: 'Furniture', href: '/furniture', active: true },
  { icon: 'Volleyball', label: 'Sports Infra', href: '/sports-infra', active: true },
  { icon: 'Brain', label: 'AI/ML', href: '/ai-ml', active: true },
  { icon: 'Monitor', label: 'Tech Infra', href: '/tech-infra', active: true },
  { icon: 'Building2', label: 'Libraries', href: '/libraries', active: true },
  { icon: 'Microscope', label: 'Labs', href: '/labs', active: true },
  { icon: 'FlaskConical', label: 'Science & Maths', href: '/science', subjects: true, active: true },
  { icon: 'Blocks', label: 'Kindergarten', href: 'https://wondergarten.schoolmart.in/', active: true },
  { icon: 'Users', label: 'Collaboration', href: '/collaboration', active: true },
  { icon: 'Rocket', label: 'Innovation', href: '/innovation', active: true },
];

const MATHS_HREFS = new Set(['/mathematics', '/gamified-math-labs']);
const SCIENCE_HREFS = new Set(['/science', '/science-is-fun']);
const WONDERGARTEN_HREFS = new Set([
  '/wondergartens',
  'https://wondergarten.schoolmart.in',
  'https://wondergarten.schoolmart.in/',
]);
const INNOVATION_HREFS = new Set(['/innovation', '/innovation-centres', '/innovation-centers']);

/** Resolve an icon key in CATEGORY_ICONS while preserving explicit valid CMS selections. */
export function resolveCategoryIconName(item: Pick<CategoryItem, 'icon' | 'label' | 'href' | 'subjects'>): string {
  const configured = item.icon && Object.hasOwn(CATEGORY_ICONS, item.icon) ? item.icon : undefined;
  const isInnovation =
    /^innovation\b/i.test((item.label || '').trim()) || INNOVATION_HREFS.has(item.href);

  if (configured && !(isInnovation && configured === 'Circle')) {
    return configured;
  }
  if (isInnovation) return 'Rocket';
  if (item.subjects) return 'FlaskConical';
  return 'Circle';
}

/** Resolve a category's Lucide icon while preserving explicit valid CMS selections. */
export function resolveCategoryIcon(item: Pick<CategoryItem, 'icon' | 'label' | 'href' | 'subjects'>): LucideIcon {
  return CATEGORY_ICONS[resolveCategoryIconName(item)] || Circle;
}

export function subjectLinks(maths: string, science?: string) {
  return [
    ['Science', science && SCIENCE_HREFS.has(science) ? science : '/science'],
    ['Mathematics', MATHS_HREFS.has(maths) ? maths : '/mathematics'],
  ];
}

// Upgrade only the original active pair. Saved CMS edits and visibility take precedence.
export function homepageCategories(items: CategoryItem[]): CategoryItem[] {
  if (!Array.isArray(items)) return [];
  items = items.filter(item => item && typeof item.href === 'string' && typeof item.label === 'string');
  const maths = items.findIndex(
    (item) => MATHS_HREFS.has(item.href) && /^(mathematics|maths?)$/i.test(item.label) && item.active !== false
  );
  const science = items.findIndex(
    (item) => SCIENCE_HREFS.has(item.href) && /^science$/i.test(item.label) && item.active !== false
  );
  if (
    maths < 0 ||
    science < 0 ||
    items[maths].subjects === false || items[science].subjects === false || items.some(item => item.subjects)
  ) {
    return items;
  }
  const hasKindergarten = items.some(item => WONDERGARTEN_HREFS.has(item.href));
  const upgraded = items.flatMap((item, i) => {
    if (i === maths) return { ...item, label: 'Science & Maths', subjects: true, scienceHref: items[science].href };
    if (i === science) {
      if (hasKindergarten) return [];
      return { ...item, label: 'Kindergarten', icon: 'Blocks', href: 'https://wondergarten.schoolmart.in/' };
    }
    return item;
  });
  // The original nine-tile CMS seed predates Innovation. Leave curated lists alone.
  const originalLinks = ['/furniture', '/school-building-design', '/digital', '/design', '/libraries', '/sports', '/labs'];
  if (items.length === originalLinks.length + 2 && originalLinks.every(href => items.some(item => item.href === href))) {
    upgraded.push({ icon: 'Rocket', label: 'Innovation', href: '/innovation', active: true });
  }
  return upgraded;
}

/** Resolve CMS-configured or default homepage categories while respecting visibility toggles. */
export function resolveHomepageCategories(rawCategories: unknown): CategoryItem[] {
  let items: unknown = rawCategories;
  if (typeof items === 'string') {
    try {
      items = JSON.parse(items);
    } catch {
      items = undefined;
    }
  }
  const source = Array.isArray(items) ? (items as CategoryItem[]) : DEFAULT_CATEGORIES;
  return homepageCategories(source).filter((c) => c && c.active !== false);
}
