import { describe, expect, it } from 'vitest';
import { aboutUsConfig, DEFAULT_WG_ABOUT_US_CONFIG } from './aboutUsConfig';

describe('aboutUsConfig', () => {
  it('provides approved defaults without inventing team profiles or placeholder metrics', () => {
    const config = aboutUsConfig(undefined);

    expect(config.hero.heading.title).toBe('Spaces Designed for the Way Young Children Learn.');
    expect(config.hero.heroImage.src).toBe('/images/wondergarten/home/hero-wonder-world.jpg');
    expect(config.philosophy.body).toContain('educational philosophy');
    expect(config.approach.items).toHaveLength(4);
    expect(config.approach.items.map(item => item.title)).toEqual([
      'Montessori-Inspired',
      'Reggio Emilia-Inspired',
      'Play-Based Learning',
      'Experiential & Activity-Based',
    ]);
    expect(config.team.members).toEqual([]);
    expect(config.team.emptyMessage).toBe('Team profiles have not been published yet.');
    expect(config.affiliation.link).toMatchObject({
      label: 'Visit Schoolmart.in',
      href: 'https://schoolmart.in/',
      visible: true,
    });
    expect(config.closing.projectsCta).toMatchObject({
      label: 'View Projects',
      href: '/completed-projects',
      visible: true,
    });
    expect(config.closing.consultationCta).toMatchObject({
      label: 'Book a Design Consultation',
      href: '/request-quote',
      visible: true,
    });

    const serialized = JSON.stringify(config);
    expect(serialized).not.toContain('/p/');
    expect(serialized).not.toMatch(/awards|certifications|\d+\+?\s*(years|schools|students)/i);
  });

  it('normalizes overrides, explicit empty lists, hidden sections, and missing media', () => {
    const config = aboutUsConfig({
      hero: {
        heading: { title: 'Custom heading' },
        heroImage: {},
      },
      philosophy: { visible: false, body: 'Custom philosophy' },
      approach: { items: [] },
      team: {
        visible: false,
        members: [
          {
            id: 'member-asha',
            name: 'Asha Sharma',
            role: 'Design Lead',
            bio: 'Leads spatial planning.',
            portrait: { src: '/uploads/asha.jpg', alt: 'Asha Sharma' },
          },
          {
            id: 'member-no-photo',
            name: 'Ravi Menon',
            role: 'Project Advisor',
            visible: false,
          },
        ],
      },
      closing: {
        projectsCta: { label: 'Legacy projects', href: '/p/legacy-projects' },
        consultationCta: { label: 'Talk to us', href: '/contact-us' },
        image: {},
      },
    });

    expect(config.hero.heading.title).toBe('Custom heading');
    expect(config.hero.heroImage).toEqual({ src: '', alt: '' });
    expect(config.philosophy.visible).toBe(false);
    expect(config.philosophy.body).toBe('Custom philosophy');
    expect(config.approach.items).toEqual([]);
    expect(config.team.visible).toBe(false);
    expect(config.team.members).toHaveLength(2);
    expect(config.team.members[0].portrait).toEqual({
      src: '/uploads/asha.jpg',
      alt: 'Asha Sharma',
    });
    expect(config.team.members[1].portrait).toEqual({ src: '', alt: '' });
    expect(config.team.members[1].visible).toBe(false);
    expect(config.closing.projectsCta.href).toBe('');
    expect(config.closing.consultationCta.href).toBe('/contact-us');
    expect(config.closing.image).toEqual({ src: '', alt: '' });
  });

  it('falls back to defaults for non-object values', () => {
    expect(aboutUsConfig('unexpected').hero.heading.title).toBe(
      DEFAULT_WG_ABOUT_US_CONFIG.hero.heading.title
    );
    expect(aboutUsConfig(null).approach.items).toHaveLength(4);
  });
});
