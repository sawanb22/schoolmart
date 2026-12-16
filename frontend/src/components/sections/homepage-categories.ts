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
  { icon: 'Lightbulb', label: 'Innovation', href: '/innovation', active: true },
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
  const configured = item.icon && item.icon in CATEGORY_ICONS ? item.icon : undefined;
  const isInnovation =
    /^innovation\b/i.test((item.label || '').trim()) || INNOVATION_HREFS.has(item.href);

  if (configured && !(isInnovation && configured === 'Circle')) {
    return configured;
  }
  if (isInnovation) return 'Lightbulb';
  if (item.subjects) return 'FlaskConical';
  return 'Circle';
}

/** Resolve a category's Lucide icon while preserving explicit valid CMS selections. */
export function resolveCategoryIcon(item: Pick<CategoryItem, 'icon' | 'label' | 'href' | 'subjects'>): LucideIcon {
  return CATEGORY_ICONS[resolveCategoryIconName(item)] || Circle;
}

// Upgrade only the original active pair. Saved CMS edits and visibility take precedence.
export function homepageCategories(items: CategoryItem[]): CategoryItem[] {
  if (!Array.isArray(items)) return [];
  const maths = items.findIndex(
    (item) => MATHS_HREFS.has(item.href) && /^mathematics$/i.test(item.label) && item.active !== false
  );
  const science = items.findIndex(
    (item) => SCIENCE_HREFS.has(item.href) && /^science$/i.test(item.label) && item.active !== false
  );
  if (
    maths < 0 ||
    science < 0 ||
    items.some((item) => item.subjects !== undefined || WONDERGARTEN_HREFS.has(item.href))
  ) {
    return items;
  }
  return items.map((item, i) => {
    if (i === maths) return { ...item, label: 'Science & Maths', subjects: true };
    if (i === science) {
      return { ...item, label: 'Kindergarten', icon: 'Blocks', href: 'https://wondergarten.schoolmart.in/' };
    }
    return item;
  });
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
