import { approvedProjectStudies } from '../lib/wondergarten-projects';
import roomHeroes from '../lib/room-hero-defaults.json';
import helmet from 'helmet';
import { readFile } from 'node:fs/promises';
import type { RequestHandler } from 'express';
import { isRoomDraft, canonicalUrl, wondergartenSlug } from '../lib/site-pages';
import { parsePageData } from '../lib/page-data';
import prisma from '../lib/prisma';
import { logger } from '../lib/logger';
import { escapeXml } from './sitemap.service';

const proxyPrefix = '/_sites/wondergarten';
const documentPolicy = helmet.contentSecurityPolicy({ directives: {
  defaultSrc: ["'self'"], connectSrc: ["'self'", 'https://api.schoolmart.in'],
  imgSrc: ["'self'", 'https:', 'data:'], frameAncestors: ["'none'"],
  styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
  fontSrc: ["'self'", 'https://fonts.gstatic.com', 'data:'],
  frameSrc: ['https://www.youtube.com', 'https://www.google.com'],
} });
const shared = /^\/(?:login|register|registration|my-account|request-quote|admin|furniture|contact-us|product|completed-projects|catalogues|guides|shop|wishlist)(?:\/|$)/;
const text = (...values: unknown[]) => values.map(value =>
  typeof value === 'string' ? value.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim() : ''
).find(Boolean) || '';

function record(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {};
}

function mediaSource(value: unknown): string {
  const source = typeof value === 'string' ? value : record(value).src;
  if (typeof source !== 'string') return '';
  const cleaned = source.replace(/[\u0000-\u001f\u007f]/g, '').trim();
  return /^(javascript|vbscript):/i.test(cleaned) || /^data:(?!image\/)/i.test(cleaned) ? '' : cleaned;
}

// Public defaults mirror the corresponding CMS templates for partially filled drafts.
const pageHeroes: Record<string, [string, string, string, string]> = {
  'wondergarten-page-projects': ['wondergartenProjects', 'Completed Projects & Case Studies.',
    'Explore approved early-years environments delivered with Schoolmart—review spatial briefs, design concepts, scopes of work, and finished photography.', 'home/transform-after.jpg'],
  'wondergarten-page-learning-resources': ['wondergartenLearningResources', 'Hands-On Learning Resources for Early Curiosity.',
    'Montessori manipulatives, STEM discovery kits, sensory tools, and open-ended activity sets grouped cleanly around classroom learning outcomes.', 'home/room-discovery.jpg'],
  'wondergarten-page-play-solutions': ['wondergartenPlaySolutions', 'Indoor, Outdoor, Sensory & Soft Play.',
    'Explore four purpose-planned play categories engineered around early childhood movement, tactile curiosity, and clear campus zoning.', 'play-solutions/outdoor-play.jpg'],
  'wondergarten-page-age-wise-solutions': ['wondergartenAgeWise', 'Age-Wise Learning Solutions.',
    'Explore tailored environments for Toddler / Playgroup (2–3 Years), Nursery (3–4 Years), LKG (4–5 Years), and UKG (5–6 Years) connecting spatial rooms, furniture groups, and hands-on learning resources.', 'home/room-wonder.jpg'],
  'wondergarten-page-resources': ['wondergartenResources', 'Resources & Guides for Early-Years Spaces.',
    'Practical planning guides, clear answers and downloadable brochures for kindergarten teams.', 'home/room-discovery.jpg'],
  'wondergarten-page-complete-setup': ['wondergartenCompleteSetup', 'From Empty Shell to Launch-Ready Kindergarten.',
    'A coordinated eight-stage delivery journey combining spatial planning, bespoke learning environments, age-graded furniture, and calm handover under one team.', 'home/hero-wonder-world.jpg'],
  'wondergarten-page-contact': ['wondergartenContact', 'Speak With Our Kindergarten Specialists.',
    'Plan a new preschool campus, refresh existing classrooms, or request ergonomic kindergarten furniture guidance directly from the Schoolmart team.', 'home/room-wonder.jpg'],
  'wondergarten-page-about-us': ['wondergartenAboutUs', 'Spaces Designed for the Way Young Children Learn.',
    'Wondergarten is the kindergarten design and setup brand of Schoolmart. We bring curriculum-led spatial design, child-scaled furniture, learning technology and turnkey setup together for early-years campuses.', 'home/hero-wonder-world.jpg'],
};

function structuredHero(data: Record<string, unknown>, slug?: string) {
  if (slug && Object.prototype.hasOwnProperty.call(pageHeroes, slug)) {
    const [field, title, subtitle, image] = pageHeroes[slug];
    const hero = record(record(data[field]).hero);
    const heading = field === 'wondergartenProjects' && !hero.heading ? hero : record(hero.heading);
    const resources = field === 'wondergartenLearningResources' || field === 'wondergartenResources';
    if ((resources || ['wondergartenAgeWise', 'wondergartenCompleteSetup', 'wondergartenContact'].includes(field)) && hero.visible === false) return {};
    return {
      title: text(heading.title, field === 'wondergartenAboutUs' && typeof heading.title === 'string' ? 'About Wondergarten' : title),
      description: resources ? text(heading.subtitle, subtitle) : typeof heading.subtitle === 'string' ? heading.subtitle : subtitle,
      image: hero.heroImage === undefined || (resources && !mediaSource(hero.heroImage))
        ? '/images/wondergarten/' + image : mediaSource(hero.heroImage),
    };
  }
  if (slug === 'wondergarten-page-kindergarten-planner') {
    const intro = record(record(data.wondergartenKindergartenPlanner).intro);
    if (intro.visible === false) return {};
    const heading = record(intro.heading);
    return {
      title: text(heading.title, 'Plan Your Early-Years Campus.'),
      description: typeof heading.subtitle === 'string' ? heading.subtitle :
        'Select your project scope, student capacity, floor area, classrooms, required rooms, and budget range to assemble a reviewable planning brief for our specialists.',
      image: mediaSource(intro.previewImage === undefined ? '/images/wondergarten/home/transform-after.jpg' : intro.previewImage),
    };
  }
  if (slug === 'wondergarten-page-technology') {
    const hero = record(record(data.wondergartenTechnology).hero);
    const heading = record(hero.heading);
    // Match the visible CMS defaults when a newly provisioned draft has only partial data.
    return {
      title: text(heading.title, 'Classroom technology'),
      description: typeof heading.subtitle === 'string' ? heading.subtitle :
        'Purposeful screen and wall technology recessed cleanly into warm cabinetry so digital discovery complements hands-on play.',
      image: mediaSource(hero.heroImage ?? '/images/wondergarten/home/tech-interactive-learning.jpg'),
    };
  }
  if (slug === 'wondergarten-wonder-room' || slug?.startsWith('wondergarten-room-')) {
    const content = record(data.wondergartenLearningSpace ?? data.learningSpaceLayout ?? data);
    const hero = record(content.roomOverview);
    const heading = record(hero.heading);
    const key = text(content.key, slug === 'wondergarten-wonder-room' ? 'wonder-room' : slug.slice('wondergarten-room-'.length)).toLowerCase();
    const aliases = new Map([['active-play', 'rumpus-room'], ['creative-zone', 'art-creativity-studio'],
      ['reading-corner', 'story-room'], ['discovery-lab', 'discovery-room'], ['sensory-room', 'sensorial-room']]);
    const preset = aliases.get(key) || key;
    const defaults = Object.prototype.hasOwnProperty.call(roomHeroes, preset)
      ? roomHeroes[preset as keyof typeof roomHeroes] : roomHeroes['wonder-room'];
    return { title: text(heading.title, defaults.title), description: text(heading.subtitle, defaults.description),
      image: hero.heroImage && typeof hero.heroImage === 'object' ? mediaSource(hero.heroImage) : defaults.image };
  }
  if (slug === 'wondergarten-page-learning-spaces' || slug === 'wondergarten-furniture' || slug === 'wondergarten-home') {
    const index = slug === 'wondergarten-page-learning-spaces';
    const furniture = slug === 'wondergarten-furniture';
    const content = index ? data.wondergartenLearningSpacesIndex ?? data.learningSpacesIndex
      : furniture ? data.wondergartenFurnitureCatalogue ?? data.furnitureCatalogue : data.wondergartenHome;
    const hero = record(record(content ?? data).hero);
    if (hero.visible === false) return {};
    const heading = record(hero.heading);
    if (index) return {
      title: text(heading.title, 'Signature Rooms Designed to Inspire Little Wonders.'),
      description: text(heading.subtitle, 'Explore seven purpose-built early-years environments—each complete with architectural floor zoning, child-scaled birch furniture, and curriculum-mapped activities.'),
      image: hero.heroMedia && typeof hero.heroMedia === 'object' ? mediaSource(hero.heroMedia) : '/images/wondergarten/home/room-wonder.jpg',
    };
    const slides = !furniture && Array.isArray(hero.heroSlides) ? hero.heroSlides : [];
    return {
      title: text(heading.title, data.heroTitle, furniture ? 'Furniture Made for Growing Minds.' : 'Where Little Minds Find a World of Wonder.'),
      description: text(heading.subtitle, data.heroSubtitle, furniture
        ? 'Height-graded rounded birchwood chairs, classroom tables, Montessori open shelving, reading nooks, and modular soft play engineered for early childhood learning spaces.'
        : 'We design, furnish and equip inspiring Kindergarten environments through curriculum-based architecture, innovative furniture, learning technology and experiential play.'),
      image: slides.map(mediaSource).find(Boolean) || mediaSource((furniture ? hero.heroImage : hero.heroMedia) ?? data.heroImage)
        || (furniture ? '/images/wondergarten/home/room-wonder.jpg' : '/images/wondergarten/home/hero-wonder-world.jpg'),
    };
  }
  if (slug === 'kindergarten-design') {
    const hero = record(record(data.kindergartenLayout).hero);
    return { title: text(hero.headlineLine1, 'Play. Learn.') + ' ' + text(hero.headlineAccentWord, 'Grow'),
      description: text(hero.subtitle, 'Beautiful, engaging and thoughtfully designed kindergarten spaces — by Schoolmart.'),
      image: mediaSource(hero.image) || '/images/kindergarten/hero-child.jpg' };
  }
  return {};
}

function documentHead(url: string, pageTitle: string, data: Record<string, unknown>, slug: string) {
  const hero = structuredHero(data, slug);
  const name = text(data.seoTitle, hero.title, data.heroTitle, data.title, data.pageTitle, pageTitle, 'SchoolMart');
  const formattedTitle = /schoolmart/i.test(name) ? name : name + ' | SchoolMart';
  const title = escapeXml(formattedTitle);
  const rawDescription = text(data.seoDescription, hero.description, data.heroSubtitle, data.summary, data.description,
    slug === 'kindergarten-design' ? 'Beautiful, engaging and thoughtfully designed kindergarten spaces — by Schoolmart.' : undefined);
  const candidate = rawDescription.slice(0, 157);
  const lastSpace = candidate.lastIndexOf(' ');
  const description = rawDescription.length > 160
    ? (lastSpace > 0 ? candidate.slice(0, lastSpace) : candidate).trim() + '...' : rawDescription;
  const head = [
    '<title data-wg-head>' + title + '</title>',
    '<link data-wg-head rel="canonical" href="' + escapeXml(url) + '">',
    '<meta data-wg-head property="og:url" content="' + escapeXml(url) + '">',
    '<meta data-wg-head property="og:title" content="' + title + '">',
    '<meta data-wg-head property="og:type" content="website">',
  ];
  if (description) {
    head.push('<meta data-wg-head name="description" content="' + escapeXml(description) + '">',
      '<meta data-wg-head property="og:description" content="' + escapeXml(description) + '">');
  }
  const image = text(data.ogImage, hero.image, data.heroImage, data.featuredImage, data.image);
  if (image) {
    try {
      const src = new URL(image, 'https://schoolmart.in');
      if (src.protocol === 'https:' && !src.username && !src.password &&
          !image.startsWith('//') && !image.includes('\\') &&
          !/(^|\.)(localhost|vercel\.app|onrender\.com)$/.test(src.hostname)) {
        head.push('<meta data-wg-head property="og:image" content="' + escapeXml(src.href) + '">');
      }
    } catch { /* An invalid optional image does not invalidate the page. */ }
  }
  if (data.noindex) head.push('<meta data-wg-head name="robots" content="noindex">');
  else {
    const facts = { '@context': 'https://schema.org', '@type': 'WebPage', name: formattedTitle, url, description: description || undefined };
    head.push('<script data-wg-head type="application/ld+json">' + JSON.stringify(facts).replace(/</g, '\\u003c') + '</script>');
  }
  return head.join('\n');
}

function renderDocument(shell: string, head: string): string {
  return shell.replace(/<title>[^<]*<\/title>/i, '')
    .replace(/<meta\s+name="description"[^>]*>/i, '').replace('</head>', () => head + '</head>');
}

// Read publication state on every document request, independently of the SPA's API cache.
export function wondergartenDocuments(shellPath: string): RequestHandler {
  return async (req, res, next) => {
    const proxy = req.path.startsWith(proxyPrefix + '/');
    if ((!proxy && req.hostname.toLowerCase() !== 'wondergarten.schoolmart.in') ||
        !['GET', 'HEAD'].includes(req.method)) return next();
    const path = (proxy ? req.path.slice(proxyPrefix.length) : req.path).replace(/\/$/, '') || '/';
    if (!proxy && (/^\/(?:api|uploads|assets)\//.test(path) || /^\/[^/]+\.(?:ico|png|webmanifest)$/.test(path))) return next();
    res.set('Cache-Control', 'no-store');
    if (path === '/robots.txt') {
      res.type('text').send('User-agent: *\nAllow: /\nSitemap: ' + canonicalUrl('wondergarten', '/sitemap.xml') + '\n');
      return;
    }
    if (path !== '/furniture' && shared.test(path)) {
      res.redirect(302, canonicalUrl('main', path) + req.url.slice(req.path.length));
      return;
    }
    try {
      if (path === '/find-solutions') {
        const head = [
          '<title data-wg-head>Find Solutions | SchoolMart</title>',
          '<meta data-wg-head name="robots" content="noindex">',
        ].join('\n');
        const html = renderDocument(await readFile(shellPath, 'utf8'), head);
        res.set('X-Robots-Tag', 'noindex');
        documentPolicy(req, res, err => err ? next(err) : res.type('html').send(html));
        return;
      }
      const projectMatch = /^\/projects\/([a-z0-9]+(?:-[a-z0-9]+)*)$/.exec(path);
      const slug = projectMatch ? 'wondergarten-page-projects' : wondergartenSlug(path);
      const page = slug && await prisma.page.findFirst({
        where: { slug, published: true }, select: { title: true, pageData: true },
      });
      if (!slug || !page || isRoomDraft(slug, page.pageData)) {
        res.status(404).set('X-Robots-Tag', 'noindex').type('text').send('Page not found');
        return;
      }
      const data = parsePageData(page.pageData);
      if (projectMatch) {
        const project = approvedProjectStudies(data).find(item => item.slug === projectMatch[1]);
        if (!project) { res.status(404).set('X-Robots-Tag', 'noindex').type('text').send('Page not found'); return; }
        data.seoTitle = project.title;
        data.seoDescription = text(project.brief, project.concept);
        data.ogImage = record(project.heroImage).src;
        if (project.noindex === true || record(project.seo).noindex === true) data.noindex = true;
      }
      if (data.noindex || (data.settings as { noindex?: boolean })?.noindex === true ||
          (data.seo as { noindex?: boolean })?.noindex === true) {
        data.noindex = true;
        res.set('X-Robots-Tag', 'noindex');
      }
      const head = documentHead(canonicalUrl('wondergarten', path), page.title, data, slug);
      const shell = await readFile(shellPath, 'utf8');
      const html = renderDocument(shell, head);
      documentPolicy(req, res, err => err ? next(err) : res.type('html').send(html));
    } catch (err) {
      logger.error({ err }, 'Wondergarten document unavailable');
      res.status(503).set('Retry-After', '60').type('text').send('Temporarily unavailable');
    }
  };
}
