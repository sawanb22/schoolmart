import { normalizeWgMedia } from './contracts';
import { DEFAULT_WG_HOME_CONFIG } from './homeConfig';

const source = DEFAULT_WG_HOME_CONFIG.furnitureTechActivity;
const object = (value: unknown): Record<string, unknown> =>
  value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {};
const text = (value: unknown, fallback = '') => typeof value === 'string' ? value : fallback;

export function technologyConfig(value: unknown) {
  const data = object(value);
  const hero = object(data.hero);
  const heading = object(hero.heading);
  const defaults = source.techHeading;
  const items = Array.isArray(data.solutions) ? data.solutions.map(object) : undefined;
  return {
    hero: {
      heading: {
        eyebrow: text(heading.eyebrow, defaults?.eyebrow),
        title: text(heading.title, 'Classroom technology'),
        subtitle: text(heading.subtitle, defaults?.subtitle),
      },
      heroImage: normalizeWgMedia(hero.heroImage ?? source.techMedia),
    },
    solutions: source.techItems.map(item => {
      const saved = items?.find(entry => entry.id === item.id);
      return {
        id: item.id,
        title: text(saved?.title, item.title),
        description: text(saved?.description),
        ageGuidance: text(saved?.ageGuidance),
        visible: items ? !!saved && saved.visible !== false : true,
      };
    }),
    demoNote: text(data.demoNote),
  };
}

export type TechnologyConfig = ReturnType<typeof technologyConfig>;
