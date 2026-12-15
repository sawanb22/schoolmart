import { mainSiteLink } from '@/lib/enquiry-attribution';
import { technologyConfig } from './technologyConfig';
import { TechnologyView } from './TechnologyView';

export function TechnologyPage({ value, isPreview }: { value: unknown; isPreview: boolean }) {
  const config = technologyConfig(value);
  const solutions = config.solutions.filter(item => item.visible && item.title.trim());
  const heading = config.hero.heading;
  const hero = { ...config.hero, heading: { ...heading, title: heading.title.trim() || 'Classroom technology' } };

  function requestDemo(id: string) {
    const solution = solutions.find(item => item.id === id);
    if (!solution || isPreview) return;
    const params = new URLSearchParams({ ref_sol: solution.title, ref_intent: 'Request a demo' });
    window.location.assign(mainSiteLink('/request-quote?' + params));
  }

  return <TechnologyView config={{ ...config, hero, solutions }} onDemo={isPreview ? undefined : requestDemo} />;
}
