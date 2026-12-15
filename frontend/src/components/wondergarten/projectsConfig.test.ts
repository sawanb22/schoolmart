import { describe, expect, it } from 'vitest';
import type { WondergartenProject } from '@/hooks/useWondergartenProjects';
import {
  buildProjectConsultationParams,
  buildProjectDetailPath,
  isCleanProjectsHref,
  mergePublishedProjectsAndCaseStudies,
  projectsConfig,
  resolveProjectCaseStudyBySlug,
  resolvePublishedProjectsHref,
} from './projectsConfig';

const sharedSample: WondergartenProject[] = [
  {
    title: 'Sample Preschool Campus',
    slug: 'sample-preschool-campus',
    category: 'Preschool Fit-out',
    description: 'Approved shared description of timber furniture installation.',
    images: ['/images/wondergarten/home/transform-after.jpg'],
    href: 'https://schoolmart.in/completed-projects/sample-preschool-campus',
  },
  {
    title: 'Hidden Draft Campus',
    slug: 'hidden-draft-campus',
    category: 'Sensory Rooms',
    description: 'Draft project awaiting final client approval.',
    images: [],
    href: 'https://schoolmart.in/completed-projects/hidden-draft-campus',
  },
];

describe('projectsConfig', () => {
  it('defaults with zero fabricated projects or school names and clean URLs', () => {
    const config = projectsConfig(undefined);
    expect(config.caseStudies).toEqual([]);
    expect(config.hero.primaryCta.href).toBe('/request-quote');
    expect(buildProjectDetailPath('Wonder Wing')).toBe('/projects/wonder-wing');
    expect(buildProjectDetailPath('Wonder Wing')).not.toContain('/p/');
  });

  it('rejects /p/ and unsafe hrefs while accepting clean internal routes and https links', () => {
    expect(isCleanProjectsHref('/p/old-project')).toBe(false);
    expect(resolvePublishedProjectsHref('/p/old-project', undefined)).toBe('');
    expect(isCleanProjectsHref('javascript:alert(1)')).toBe(false);
    expect(isCleanProjectsHref('/projects')).toBe(true);
    expect(isCleanProjectsHref('/request-quote')).toBe(true);
    expect(isCleanProjectsHref('https://schoolmart.in/')).toBe(true);
  });

  it('builds consultation handoff params preserving project title and approved location', () => {
    const params = buildProjectConsultationParams('North Wing Preschool', 'Bengaluru');
    expect(params.get('ref_sol')).toBe('North Wing Preschool (Bengaluru)');
    expect(params.get('ref_intent')).toBe('Project case study enquiry');

    const galleryParams = buildProjectConsultationParams();
    expect(galleryParams.get('ref_sol')).toBe('Wondergarten Project Consultation');
    expect(galleryParams.get('ref_intent')).toBe('Project gallery consultation');
  });

  it('merges shared published projects with CMS enrichments and excludes unpublished items in live mode', () => {
    const config = projectsConfig({
      caseStudies: [
        {
          id: 'cs-1',
          slug: 'sample-preschool-campus',
          title: 'Sample Preschool Campus',
          schoolName: 'Permitted Public Preschool Name',
          location: 'Pune',
          brief: 'Turnkey fit-out for four early-years rooms.',
          concept: 'Daylit birchwood activity corners with clear supervision lines.',
          scopeOfWork: ['Custom storage walls', 'Sensory nook carpentry'],
          published: true,
        },
        {
          id: 'cs-2',
          slug: 'hidden-draft-campus',
          title: 'Hidden Draft Campus',
          location: '',
          published: false,
        },
      ],
    });

    const liveEntries = mergePublishedProjectsAndCaseStudies(
      sharedSample,
      config.caseStudies,
      false
    );
    expect(liveEntries).toHaveLength(1);
    expect(liveEntries[0].slug).toBe('sample-preschool-campus');
    expect(liveEntries[0].schoolName).toBe('Permitted Public Preschool Name');
    expect(liveEntries[0].location).toBe('Pune');
    expect(liveEntries[0].detailHref).toBe('/projects/sample-preschool-campus');
    expect(liveEntries[0].gallery).toHaveLength(1);

    const previewEntries = mergePublishedProjectsAndCaseStudies(
      sharedSample,
      config.caseStudies,
      true
    );
    expect(previewEntries).toHaveLength(2);
    expect(previewEntries[1].published).toBe(false);

    const resolvedUnpublished = resolveProjectCaseStudyBySlug(
      'hidden-draft-campus',
      sharedSample,
      config.caseStudies,
      false
    );
    expect(resolvedUnpublished.status).toBe('unpublished');

    const resolvedMissing = resolveProjectCaseStudyBySlug(
      'unknown-campus',
      sharedSample,
      config.caseStudies,
      false
    );
    expect(resolvedMissing.status).toBe('not-found');
  });
});

it('requires explicit Wondergarten approval even for active shared records', () => {
  expect(mergePublishedProjectsAndCaseStudies(sharedSample, [])).toEqual([]);
  expect(resolveProjectCaseStudyBySlug(sharedSample[0].slug, sharedSample, []).entry).toBeNull();
  const { caseStudies } = projectsConfig({ caseStudies: [{ slug: sharedSample[0].slug, title: 'Private' }] });
  expect(mergePublishedProjectsAndCaseStudies(sharedSample, caseStudies)).toEqual([]);
  expect(resolveProjectCaseStudyBySlug(sharedSample[0].slug, sharedSample, caseStudies).entry).toBeNull();
});
