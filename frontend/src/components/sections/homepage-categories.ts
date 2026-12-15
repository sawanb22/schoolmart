import {
  Blocks,
  Ruler,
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
  type LucideIcon,
} from 'lucide-react';

export const CATEGORY_ICONS: Record<string, LucideIcon> = {
  Ruler,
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
  Blocks,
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
  { icon: 'Users', label: 'Collaboration', href: '/collaboration', active: true },
  { icon: 'Lightbulb', label: 'Innovation', href: '/innovation', active: true },
];

// Upgrade only the original active pair. Saved CMS edits and visibility take precedence.
export function homepageCategories(items: CategoryItem[]): CategoryItem[] {
  if (!Array.isArray(items)) return [];
  const maths = items.findIndex(item => item.href === '/mathematics' && /^mathematics$/i.test(item.label) && item.active !== false);
  const science = items.findIndex(item => item.href === '/science' && /^science$/i.test(item.label) && item.active !== false);
  if (maths < 0 || science < 0 || items.some(item => item.subjects !== undefined || ['/wondergartens', 'https://wondergarten.schoolmart.in', 'https://wondergarten.schoolmart.in/'].includes(item.href))) return items;
  return items.map((item, i) => {
    if (i === maths) return { ...item, label: 'Science & Maths', subjects: true };
    if (i === science) return { ...item, label: 'Kindergarten', icon: 'Blocks', href: 'https://wondergarten.schoolmart.in/' };
    return item;
  });
}
