import { describe, expect, it } from 'vitest';
import type { SiteContext } from '@/lib/site-routing';
import {
  DEFAULT_LEARNING_SPACES_CATALOG,
  DEFAULT_LEARNING_SPACES_INDEX_CONFIG,
  MOCK_ART_STUDIO_ROOM_RECORD,
  MOCK_LEARNING_SPACE_RECORDS,
  MOCK_WONDER_ROOM_RECORD,
  SEVEN_HOMEPAGE_LEARNING_SPACE_KEYS,
  extractRoomKeyFromSlugOrPath,
  isCleanLearningSpaceHref,
  isLearningSpaceDestinationPublished,
  isLearningSpacePublished,
  normalizeLearningSpaceKey,
  resolveLearningSpaceDestination,
  resolveLearningSpaceRoomConfig,
  resolveLearningSpacesIndexConfig,
  roomKeyToPath,
  roomKeyToSlug,
} from './learningSpacesConfig';

const WG_CONTEXT: SiteContext = {
  site: 'wondergarten',
  mainOrigin: 'https://schoolmart.in',
  basename: '',
};

describe('learningSpacesConfig', () => {
  it('supports all seven homepage learning spaces with clean routes and original assets', () => {
    expect(DEFAULT_LEARNING_SPACES_CATALOG).toHaveLength(7);
    expect(DEFAULT_LEARNING_SPACES_CATALOG.map((room) => room.key)).toEqual([
      ...SEVEN_HOMEPAGE_LEARNING_SPACE_KEYS,
    ]);
    expect(DEFAULT_LEARNING_SPACES_INDEX_CONFIG.spacesSection.spaces).toHaveLength(7);

    for (const room of DEFAULT_LEARNING_SPACES_CATALOG) {
      const path = roomKeyToPath(room.key);
      expect(path).toBe(`/learning-spaces/${room.key}`);
      expect(path).not.toContain('/p/');
      expect(room.roomOverview.heroImage.src).toContain('/images/wondergarten/');
      expect(room.roomOverview.heroImage.src).not.toContain('/images/kindergarten/');
      expect(room.galleryAndPlan.floorPlan.src).toContain('/images/wondergarten/learning-spaces/');
    }

    expect(roomKeyToSlug('wonder-room')).toBe('wondergarten-wonder-room');
    expect(roomKeyToSlug('art-creativity-studio')).toBe('wondergarten-room-art-creativity-studio');
    expect(extractRoomKeyFromSlugOrPath('wondergarten-room-maker-space')).toBe('maker-space');
    expect(extractRoomKeyFromSlugOrPath('/learning-spaces/discovery-room')).toBe('discovery-room');
    expect(normalizeLearningSpaceKey(' /learning-spaces/Story Room/ ')).toBe('story-room');
  });

  it('exports two distinct mocked room records with separate curricula and plans', () => {
    expect(MOCK_LEARNING_SPACE_RECORDS).toHaveLength(2);
    expect(MOCK_WONDER_ROOM_RECORD.key).toBe('wonder-room');
    expect(MOCK_ART_STUDIO_ROOM_RECORD.key).toBe('art-creativity-studio');
    expect(MOCK_WONDER_ROOM_RECORD.roomOverview.heading.title).not.toBe(
      MOCK_ART_STUDIO_ROOM_RECORD.roomOverview.heading.title
    );
    expect(MOCK_WONDER_ROOM_RECORD.galleryAndPlan.floorPlan.src).not.toBe(
      MOCK_ART_STUDIO_ROOM_RECORD.galleryAndPlan.floorPlan.src
    );
    expect(MOCK_WONDER_ROOM_RECORD.inventoryAndActivities.inventory[0].title).not.toBe(
      MOCK_ART_STUDIO_ROOM_RECORD.inventoryAndActivities.inventory[0].title
    );
  });

  it('excludes links to unpublished rooms even when the menu is empty', () => {
    expect(resolveLearningSpacesIndexConfig({}, { publishedPaths: new Set() }).spacesSection.spaces).toEqual([]);
    const rooms = resolveLearningSpacesIndexConfig({ wondergartenLearningSpacesIndex: { spacesSection: {
      spaces: [{ key: 'wonder-room', title: 'Wonder Room', href: '/learning-spaces/hidden' }],
    } } }, { publishedPaths: new Set(['/learning-spaces/wonder-room']) });
    expect(rooms.spacesSection.spaces).toEqual([]);
  });

  it('rejects /p/ URLs and unsafe protocols while keeping enquiry attribution clean', () => {
    expect(isCleanLearningSpaceHref('/learning-spaces/wonder-room')).toBe(true);
    expect(isCleanLearningSpaceHref('#room-planning')).toBe(true);
    expect(isCleanLearningSpaceHref('/p/wonder-room')).toBe(false);
    expect(isCleanLearningSpaceHref('javascript:alert(1)')).toBe(false);

    const quoteDest = resolveLearningSpaceDestination('/request-quote', WG_CONTEXT);
    expect(quoteDest?.href).toContain('https://schoolmart.in/request-quote');

    expect(
      isLearningSpaceDestinationPublished(
        '/learning-spaces/story-room',
        new Set(['/learning-spaces/wonder-room'])
      )
    ).toBe(false);
    expect(
      isLearningSpaceDestinationPublished(
        '/learning-spaces/wonder-room',
        new Set(['/learning-spaces/wonder-room'])
      )
    ).toBe(true);
  });

  it('preserves explicit empty states, missing media, and unpublished status in CMS resolution', () => {
    const resolved = resolveLearningSpaceRoomConfig(
      {
        wondergartenLearningSpace: {
          key: 'discovery-room',
          published: false,
          roomOverview: {
            heading: { title: 'Draft Discovery Lab' },
            purpose: '',
            heroImage: { src: '', alt: '' },
            outcomePillars: [],
          },
          galleryAndPlan: {
            gallery: [],
            floorPlan: { src: '', alt: '' },
            floorPlanNotes: '',
            spatialZones: [],
          },
          inventoryAndActivities: {
            inventory: [],
            activities: [],
            experiences: [],
          },
        },
      },
      { roomKey: 'discovery-room' }
    );

    expect(resolved.key).toBe('discovery-room');
    expect(resolved.published).toBe(false);
    expect(resolved.roomOverview.heroImage.src).toBe('');
    expect(resolved.galleryAndPlan.floorPlan.src).toBe('');
    expect(resolved.galleryAndPlan.gallery).toEqual([]);
    expect(resolved.inventoryAndActivities.inventory).toEqual([]);
    expect(resolved.inventoryAndActivities.activities).toEqual([]);
    expect(isLearningSpacePublished(resolved, undefined, false)).toBe(false);
    expect(isLearningSpacePublished(resolved, undefined, true)).toBe(true);
  });

  it('hides unpublished rooms from index configuration unless preview mode is active', () => {
    const publishedSet = new Set([
      '/learning-spaces/wonder-room',
      '/learning-spaces/story-room',
    ]);
    const liveIndex = resolveLearningSpacesIndexConfig(undefined, {
      publishedPaths: publishedSet,
      isPreview: false,
    });
    expect(liveIndex.spacesSection.spaces.map((s) => s.key)).toEqual([
      'wonder-room',
      'story-room',
    ]);

    const previewIndex = resolveLearningSpacesIndexConfig(undefined, {
      publishedPaths: publishedSet,
      isPreview: true,
    });
    expect(previewIndex.spacesSection.spaces).toHaveLength(7);
  });
});
