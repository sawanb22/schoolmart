import { describe, expect, it } from 'vitest';
import { approvedProjectStudies, publicProjectsData } from '../../src/lib/wondergarten-projects';
describe('Wondergarten project publication', () => {
  it('only exposes valid explicitly published and visible case studies', () => {
    const data = { wondergartenProjects: { hero: { title: 'Projects' }, caseStudies: [
      { slug: 'public', published: true, title: 'Public' },
      { slug: 'draft', published: false, title: 'Secret' },
      { slug: 'hidden', published: true, visible: false },
      { slug: '../escape', published: true },
      { slug: 'unset' },
    ] } };
    expect(approvedProjectStudies(data).map(p => p.slug)).toEqual(['public']);
    expect(JSON.stringify(publicProjectsData(data))).not.toContain('Secret');
    expect((publicProjectsData(data).wondergartenProjects as any).hero.title).toBe('Projects');
  });
});
