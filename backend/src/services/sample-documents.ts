import fs from 'fs';
import path from 'path';
import { Prisma, PrismaClient } from '@prisma/client';
import { parsePageData } from '../lib/page-data';
import { UPLOADS_DIR } from '../lib/uploads-dir';

export const SAMPLE_DOCUMENTS_DIR = path.resolve(__dirname, '../../sample-documents');

export type SampleDocumentPageSlug = 'catalogues' | 'guides';

export interface SampleDocumentDefinition {
  pageSlug: SampleDocumentPageSlug;
  slug: string;
  title: string;
  summary: string;
  badge: string;
  category: string;
  imageUrl: string;
  sourceFile: string;
  uploadFolder: 'catalogues' | 'documents';
  uploadFile: string;
  sortOrder: number;
}

export const SAMPLE_DOCUMENTS: SampleDocumentDefinition[] = [
  {
    pageSlug: 'catalogues',
    slug: 'classroom-furniture-catalogue-2026',
    title: 'Classroom & Campus Furniture Catalogue 2026 (Sample)',
    summary: 'Sample catalogue covering agile classroom desks, ergonomic seating, teacher podiums and institutional storage. Illustrative specifications for demonstration.',
    badge: 'Sample PDF',
    category: 'Furniture',
    imageUrl: '/images/hero_furniture.webp',
    sourceFile: 'catalogues/schoolmart-classroom-furniture-catalogue-2026-sample.pdf',
    uploadFolder: 'catalogues',
    uploadFile: 'schoolmart-classroom-furniture-catalogue-2026-sample.pdf',
    sortOrder: 0,
  },
  {
    pageSlug: 'catalogues',
    slug: 'stem-labs-catalogue-2026',
    title: 'STEM & Science Laboratories Catalogue 2026 (Sample)',
    summary: 'Sample catalogue of chemistry, physics and biology benches, fume extraction, safety fixtures and maker-space workstations.',
    badge: 'Sample PDF',
    category: 'STEM & Labs',
    imageUrl: '/images/hero_science.webp',
    sourceFile: 'catalogues/schoolmart-stem-labs-catalogue-2026-sample.pdf',
    uploadFolder: 'catalogues',
    uploadFile: 'schoolmart-stem-labs-catalogue-2026-sample.pdf',
    sortOrder: 1,
  },
  {
    pageSlug: 'catalogues',
    slug: 'smart-classrooms-catalogue-2026',
    title: 'Smart Classrooms & Digital Learning Catalogue 2026 (Sample)',
    summary: 'Sample catalogue of interactive flat panels, teaching podiums, classroom audio, acoustic treatment and network readiness notes.',
    badge: 'Sample PDF',
    category: 'Smart Classrooms',
    imageUrl: '/images/hero_digital.webp',
    sourceFile: 'catalogues/schoolmart-smart-classrooms-catalogue-2026-sample.pdf',
    uploadFolder: 'catalogues',
    uploadFile: 'schoolmart-smart-classrooms-catalogue-2026-sample.pdf',
    sortOrder: 2,
  },
  {
    pageSlug: 'guides',
    slug: 'school-launch-planning-guide',
    title: 'School Launch & Campus Planning Guide (Sample)',
    summary: 'Sample planning guide with an eight-phase launch roadmap, indicative space zoning benchmarks and an affiliation readiness checklist.',
    badge: 'Sample Guide',
    category: 'Planning',
    imageUrl: '/images/hero_architecture.webp',
    sourceFile: 'guides/schoolmart-school-launch-planning-guide-sample.pdf',
    uploadFolder: 'documents',
    uploadFile: 'schoolmart-school-launch-planning-guide-sample.pdf',
    sortOrder: 0,
  },
  {
    pageSlug: 'guides',
    slug: 'stem-lab-safety-layout-guide',
    title: 'STEM Lab Safety & Layout Checklist (Sample)',
    summary: 'Sample walkthrough for science coordinators: clearances, chemical storage, ventilation, utilities and emergency readiness checks.',
    badge: 'Sample Guide',
    category: 'STEM & Labs',
    imageUrl: '/images/card_physics_lab.webp',
    sourceFile: 'guides/schoolmart-stem-lab-safety-layout-guide-sample.pdf',
    uploadFolder: 'documents',
    uploadFile: 'schoolmart-stem-lab-safety-layout-guide-sample.pdf',
    sortOrder: 1,
  },
  {
    pageSlug: 'guides',
    slug: 'smart-classroom-readiness-guide',
    title: 'Smart Classroom Readiness Guide (Sample)',
    summary: 'Sample pre-installation checklist covering power, network, display sightlines, lighting, acoustics, device management and teacher enablement.',
    badge: 'Sample Guide',
    category: 'Smart Classrooms',
    imageUrl: '/images/discovery-pod.webp',
    sourceFile: 'guides/schoolmart-smart-classroom-readiness-guide-sample.pdf',
    uploadFolder: 'documents',
    uploadFile: 'schoolmart-smart-classroom-readiness-guide-sample.pdf',
    sortOrder: 2,
  },
];

export const SAMPLE_DOCUMENT_PAGES: Record<
  SampleDocumentPageSlug,
  { title: string; template: string; settings: Record<string, unknown> }
> = {
  catalogues: {
    title: 'Catalogues & Product Brochures',
    template: 'catalogues',
    settings: {
      heroEyebrow: 'Downloads & Specifications',
      heroTitle: 'Product Catalogues & Specification Sheets',
      heroSubtitle: 'Browse 2026 SchoolMart catalogues for classrooms, laboratories and digital learning. Create a free account to download complete sample PDFs.',
      heroImage: '/images/hero_furniture.webp',
      section1Title: '2026 Catalogue Library',
      ctaTitle: 'Need a specification pack for your next campus project?',
      ctaSubtitle: 'Our team can prepare tailored product schedules, finish samples and technical documentation for your project.',
      ctaButtonLabel: 'Request Custom Catalogue',
      ctaSecondaryLabel: 'Contact Sales',
      ctaSecondaryHref: '/contact-us',
      seoTitle: 'SchoolMart Catalogues & Product Brochures',
      seoDescription: 'Browse SchoolMart product catalogues for classroom furniture, STEM laboratories and smart classrooms. Sign in to download sample PDFs.',
      hideHero: false,
      hideCards: false,
      hideCaseStudies: false,
      hideCta: false,
    },
  },
  guides: {
    title: 'Institutional Knowledge & Architectural Guides Hub',
    template: 'guides',
    settings: {
      heroEyebrow: 'Knowledge Repository',
      heroTitle: 'Strategic Guides & Educational Blueprints',
      heroSubtitle: 'Browse practical planning guides for school leaders, architects and facility teams. Create a free account to unlock the downloadable PDFs.',
      heroImage: '/images/hero_architecture.webp',
      section1Title: 'Downloadable Planning Guides',
      ctaTitle: 'Need a tailored planning pack for your campus?',
      ctaSubtitle: 'Talk to our advisory team for feasibility studies, room-by-room planning briefs and implementation support.',
      ctaButtonLabel: 'Request an Advisory Session',
      ctaHref: '/contact-us',
      seoTitle: 'Institutional Knowledge & Architectural Guides Hub | SchoolMart',
      seoDescription: 'Browse SchoolMart planning guides for school launches, STEM lab safety and smart classroom readiness. Sign in to download sample PDFs.',
      hideHero: false,
      hideCards: false,
      hideCta: false,
    },
  },
};

export function sampleDocumentUploadUrl(document: SampleDocumentDefinition): string {
  return `/uploads/${document.uploadFolder}/${document.uploadFile}`;
}

export function sampleDocumentItemsForPage(pageSlug: SampleDocumentPageSlug): SampleDocumentDefinition[] {
  return SAMPLE_DOCUMENTS
    .filter((document) => document.pageSlug === pageSlug)
    .sort((a, b) => a.sortOrder - b.sortOrder);
}

export function sampleDocumentCopyPlan(uploadsDir: string = UPLOADS_DIR) {
  return SAMPLE_DOCUMENTS.map((document) => ({
    sourcePath: path.join(SAMPLE_DOCUMENTS_DIR, document.sourceFile),
    targetPath: path.join(uploadsDir, document.uploadFolder, document.uploadFile),
  }));
}

export function copySampleDocumentAssets(uploadsDir: string = UPLOADS_DIR): number {
  let copied = 0;
  for (const { sourcePath, targetPath } of sampleDocumentCopyPlan(uploadsDir)) {
    if (!fs.existsSync(sourcePath)) {
      throw new Error(`Missing sample document asset: ${sourcePath}`);
    }
    const source = fs.readFileSync(sourcePath);
    const unchanged = fs.existsSync(targetPath) && fs.readFileSync(targetPath).equals(source);
    if (unchanged) continue;
    fs.mkdirSync(path.dirname(targetPath), { recursive: true });
    fs.writeFileSync(targetPath, source);
    copied += 1;
  }
  return copied;
}

export function assertSampleDocumentSeedAllowed(env: NodeJS.ProcessEnv = process.env): void {
  if (env.NODE_ENV === 'production' || env.VERCEL_ENV === 'production') {
    throw new Error('Refusing to seed sample documents in production.');
  }
  if ((env.NEON_BRANCH || '').trim().toLowerCase() === 'production') {
    throw new Error('Refusing to seed sample documents against the production Neon branch.');
  }
  if (env.SAMPLE_DOCUMENTS_SEED_CONFIRM !== 'yes') {
    throw new Error('Set SAMPLE_DOCUMENTS_SEED_CONFIRM=yes to seed sample documents into an isolated development database.');
  }
  if (!env.DATABASE_URL || !env.DATABASE_URL.trim()) {
    throw new Error('DATABASE_URL is not set.');
  }
}

async function ensureStructuredPage(client: PrismaClient, pageSlug: SampleDocumentPageSlug) {
  const config = SAMPLE_DOCUMENT_PAGES[pageSlug];
  const existing = await client.page.findUnique({ where: { slug: pageSlug } });

  if (!existing) {
    return client.page.create({
      data: {
        title: config.title,
        slug: pageSlug,
        template: config.template,
        published: true,
        contentModel: 'structured',
        pageData: config.settings as Prisma.InputJsonValue,
        version: 1,
      },
    });
  }

  const parsed = parsePageData(existing.pageData);
  if (existing.contentModel !== 'structured' && Array.isArray(parsed.cards) && parsed.cards.length > 0) {
    throw new Error(`Page "${pageSlug}" already contains legacy card data. Migrate it before seeding sample documents.`);
  }

  const updateData: Prisma.PageUpdateInput = {};
  if (existing.contentModel !== 'structured') updateData.contentModel = 'structured';
  if (!existing.template) updateData.template = config.template;
  if (Object.keys(parsed).length === 0) updateData.pageData = config.settings as Prisma.InputJsonValue;

  if (Object.keys(updateData).length === 0) return existing;
  return client.page.update({ where: { id: existing.id }, data: updateData });
}

export interface SeedSampleDocumentsResult {
  copiedFiles: number;
  pages: string[];
  createdItems: number;
  existingItems: number;
}

export async function seedSampleDocuments(
  client: PrismaClient,
  options?: { uploadsDir?: string }
): Promise<SeedSampleDocumentsResult> {
  const copiedFiles = copySampleDocumentAssets(options?.uploadsDir);
  const pages: string[] = [];
  let createdItems = 0;
  let existingItems = 0;

  for (const pageSlug of ['catalogues', 'guides'] as const) {
    const page = await ensureStructuredPage(client, pageSlug);
    pages.push(page.slug);

    const maxOrder = await client.pageItem.aggregate({
      where: { pageId: page.id, collection: 'cards' },
      _max: { sortOrder: true },
    });
    const baseSortOrder = (maxOrder._max.sortOrder ?? -1) + 1;

    for (const document of sampleDocumentItemsForPage(pageSlug)) {
      const existing = await client.pageItem.findUnique({
        where: { pageId_slug: { pageId: page.id, slug: document.slug } },
      });
      if (existing) {
        existingItems += 1;
        continue;
      }

      await client.pageItem.create({
        data: {
          pageId: page.id,
          collection: 'cards',
          slug: document.slug,
          title: document.title,
          summary: document.summary,
          imageUrl: document.imageUrl,
          badge: document.badge,
          sortOrder: baseSortOrder + document.sortOrder,
          published: true,
          version: 1,
          data: {
            downloadLink: sampleDocumentUploadUrl(document),
            category: document.category,
            seo: { noindex: true },
          } as Prisma.InputJsonValue,
        },
      });
      createdItems += 1;
    }
  }

  return { copiedFiles, pages, createdItems, existingItems };
}
