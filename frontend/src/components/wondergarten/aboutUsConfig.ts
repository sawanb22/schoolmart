import { isCleanNavigationPath } from './headerConfig';
import { normalizeWgMedia, type WgLinkField, type WgMediaField } from './contracts';

export interface WgAboutUsHeading {
  eyebrow: string;
  title: string;
  subtitle: string;
}

export interface WgAboutUsApproachItem {
  id: string;
  title: string;
  description: string;
  visible: boolean;
}

export interface WgAboutUsTeamMember {
  id: string;
  name: string;
  role: string;
  bio: string;
  portrait: WgMediaField;
  visible: boolean;
}

export interface WgAboutUsConfig {
  hero: {
    heading: WgAboutUsHeading;
    heroImage: WgMediaField;
  };
  philosophy: {
    visible: boolean;
    heading: WgAboutUsHeading;
    body: string;
  };
  approach: {
    visible: boolean;
    heading: WgAboutUsHeading;
    body: string;
    items: WgAboutUsApproachItem[];
  };
  affiliation: {
    visible: boolean;
    heading: WgAboutUsHeading;
    body: string;
    link: WgLinkField;
  };
  team: {
    visible: boolean;
    heading: WgAboutUsHeading;
    emptyMessage: string;
    members: WgAboutUsTeamMember[];
  };
  closing: {
    visible: boolean;
    heading: WgAboutUsHeading;
    projectsCta: WgLinkField;
    consultationCta: WgLinkField;
    image: WgMediaField;
  };
}

export const DEFAULT_WG_ABOUT_US_CONFIG: WgAboutUsConfig = {
  hero: {
    heading: {
      eyebrow: 'About Wondergarten',
      title: 'Spaces Designed for the Way Young Children Learn.',
      subtitle:
        'Wondergarten is the kindergarten design and setup brand of Schoolmart. We bring curriculum-led spatial design, child-scaled furniture, learning technology and turnkey setup together for early-years campuses.',
    },
    heroImage: {
      src: '/images/wondergarten/home/hero-wonder-world.jpg',
      alt: 'Sunlit Scandinavian-inspired Wondergarten early learning studio with curved birch furniture, reading alcove, and greenery',
      width: 1152,
      height: 864,
    },
  },
  philosophy: {
    visible: true,
    heading: {
      eyebrow: 'Our Philosophy',
      title: 'The Environment as a Partner in Learning.',
      subtitle:
        'A kindergarten should be built specifically for early childhood development rather than scaled-down adult interiors.',
    },
    body:
      'Every floor plan connects educational philosophy directly to spatial flow, sightlines, furniture scale, and hands-on activity zones. Children learn through movement, touch, conversation and play, so the room is planned around how they explore, focus and rest.',
  },
  approach: {
    visible: true,
    heading: {
      eyebrow: 'Design & Educational Approach',
      title: 'Curriculum-Led Spaces With Room to Explore.',
      subtitle:
        'Educational goals shape the room layout, the furniture and the activities children move between every day.',
    },
    body:
      'Our approach draws on Montessori-inspired organisation, Reggio Emilia-inspired environments, play-based learning and experiential activity zones. Every design decision starts from how children learn and how educators guide the day.',
    items: [
      {
        id: 'approach-montessori',
        title: 'Montessori-Inspired',
        description:
          'Ordered open shelving at eye level empowers independence, concentration, and purposeful movement.',
        visible: true,
      },
      {
        id: 'approach-reggio',
        title: 'Reggio Emilia-Inspired',
        description:
          'Warm light, natural timber, and atelier corners let the environment serve as the third teacher.',
        visible: true,
      },
      {
        id: 'approach-play-based',
        title: 'Play-Based Learning',
        description:
          'Flexible role-play alcoves and soft movement zones build joyful social and emotional resilience.',
        visible: true,
      },
      {
        id: 'approach-experiential',
        title: 'Experiential & Activity-Based',
        description:
          'Tactile sensory labs and maker workbenches turn everyday curiosity into active discovery.',
        visible: true,
      },
    ],
  },
  affiliation: {
    visible: true,
    heading: {
      eyebrow: 'Wondergarten by Schoolmart',
      title: 'Built on the Schoolmart Approach.',
      subtitle: 'A dedicated kindergarten brand with Schoolmart behind every stage of the space.',
    },
    body:
      'Wondergarten is the kindergarten design and setup brand of Schoolmart. From first site assessment through classroom handover, we plan, design and equip early-years environments as one connected team.',
    link: {
      label: 'Visit Schoolmart.in',
      href: 'https://schoolmart.in/',
      visible: true,
    },
  },
  team: {
    visible: true,
    heading: {
      eyebrow: 'Our Team',
      title: 'The People Behind Wondergarten.',
      subtitle:
        'Meet the people who plan, design and support Wondergarten learning spaces.',
    },
    emptyMessage: 'Team profiles have not been published yet.',
    members: [],
  },
  closing: {
    visible: true,
    heading: {
      eyebrow: 'Next Steps',
      title: 'See Our Projects or Plan Your Kindergarten.',
      subtitle:
        'Explore completed campus work or talk to the team about your space, student capacity and vision.',
    },
    projectsCta: {
      label: 'View Projects',
      href: '/completed-projects',
      visible: true,
    },
    consultationCta: {
      label: 'Book a Design Consultation',
      href: '/request-quote',
      visible: true,
    },
    image: {
      src: '/images/wondergarten/home/closing-consultation.jpg',
      alt: 'Architectural birchwood scale model of a kindergarten classroom alongside calm pastel finish swatches',
      width: 1152,
      height: 864,
    },
  },
};

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function text(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback;
}

function section(raw: unknown): Record<string, unknown> {
  return isPlainObject(raw) ? raw : {};
}

function sectionVisible(raw: unknown): boolean {
  return isPlainObject(raw) ? raw.visible !== false : true;
}

function heading(
  raw: unknown,
  fallback: WgAboutUsHeading
): WgAboutUsHeading {
  const source = section(raw);
  return {
    eyebrow: text(source.eyebrow, fallback.eyebrow),
    title: text(source.title, fallback.title),
    subtitle: text(source.subtitle, fallback.subtitle),
  };
}

function media(raw: unknown, fallback: WgMediaField): WgMediaField {
  if (raw === undefined || raw === null) {
    return { ...fallback };
  }
  return normalizeWgMedia(raw, { src: '', alt: '' });
}

function link(raw: unknown, fallback: WgLinkField): WgLinkField {
  if (!isPlainObject(raw)) {
    return { ...fallback };
  }
  const label = text(raw.label, fallback.label);
  const hrefCandidate = text(raw.href, fallback.href).trim();
  const href =
    hrefCandidate && isCleanNavigationPath(hrefCandidate) ? hrefCandidate : '';
  const result: WgLinkField = {
    label,
    href,
    visible: raw.visible !== false,
  };
  if (typeof raw.openInNewTab === 'boolean') {
    result.openInNewTab = raw.openInNewTab;
  } else if (typeof fallback.openInNewTab === 'boolean') {
    result.openInNewTab = fallback.openInNewTab;
  }
  return result;
}

function approachItems(
  raw: unknown,
  fallback: WgAboutUsApproachItem[]
): WgAboutUsApproachItem[] {
  if (!Array.isArray(raw)) {
    return fallback.map(item => ({ ...item }));
  }
  return raw.filter(isPlainObject).map((item, index) => ({
    id: text(item.id, `approach-${index + 1}`).trim() || `approach-${index + 1}`,
    title: text(item.title),
    description: text(item.description),
    visible: item.visible !== false,
  }));
}

function teamMembers(raw: unknown): WgAboutUsTeamMember[] {
  if (!Array.isArray(raw)) {
    return [];
  }
  return raw.filter(isPlainObject).map((item, index) => ({
    id: text(item.id, `member-${index + 1}`).trim() || `member-${index + 1}`,
    name: text(item.name),
    role: text(item.role),
    bio: text(item.bio),
    portrait: media(item.portrait, { src: '', alt: '' }),
    visible: item.visible !== false,
  }));
}

export function aboutUsConfig(value: unknown): WgAboutUsConfig {
  const data = section(value);
  const defaults = DEFAULT_WG_ABOUT_US_CONFIG;
  const hero = section(data.hero);
  const philosophy = section(data.philosophy);
  const approach = section(data.approach);
  const affiliation = section(data.affiliation);
  const team = section(data.team);
  const closing = section(data.closing);

  return {
    hero: {
      heading: heading(hero.heading, defaults.hero.heading),
      heroImage: media(hero.heroImage, defaults.hero.heroImage),
    },
    philosophy: {
      visible: sectionVisible(data.philosophy),
      heading: heading(philosophy.heading, defaults.philosophy.heading),
      body: text(philosophy.body, defaults.philosophy.body),
    },
    approach: {
      visible: sectionVisible(data.approach),
      heading: heading(approach.heading, defaults.approach.heading),
      body: text(approach.body, defaults.approach.body),
      items: approachItems(approach.items, defaults.approach.items),
    },
    affiliation: {
      visible: sectionVisible(data.affiliation),
      heading: heading(affiliation.heading, defaults.affiliation.heading),
      body: text(affiliation.body, defaults.affiliation.body),
      link: link(affiliation.link, defaults.affiliation.link),
    },
    team: {
      visible: sectionVisible(data.team),
      heading: heading(team.heading, defaults.team.heading),
      emptyMessage: text(team.emptyMessage, defaults.team.emptyMessage),
      members: teamMembers(team.members),
    },
    closing: {
      visible: sectionVisible(data.closing),
      heading: heading(closing.heading, defaults.closing.heading),
      projectsCta: link(closing.projectsCta, defaults.closing.projectsCta),
      consultationCta: link(closing.consultationCta, defaults.closing.consultationCta),
      image: media(closing.image, defaults.closing.image),
    },
  };
}

export type AboutUsConfig = ReturnType<typeof aboutUsConfig>;
