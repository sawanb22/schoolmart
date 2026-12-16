import fs from 'fs';
import os from 'os';
import path from 'path';
import type { PrismaClient } from '@prisma/client';
import { afterEach, describe, expect, it } from 'vitest';
import {
  SAMPLE_DOCUMENTS,
  SAMPLE_DOCUMENTS_DIR,
  SAMPLE_DOCUMENT_PAGES,
  assertSampleDocumentSeedAllowed,
  copySampleDocumentAssets,
  sampleDocumentCopyPlan,
  sampleDocumentItemsForPage,
  sampleDocumentUploadUrl,
  seedSampleDocuments,
} from '../../src/services/sample-documents';

const tempDirs: string[] = [];

function makeTempDir(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'schoolmart-sample-docs-'));
  tempDirs.push(dir);
  return dir;
}

afterEach(() => {
  while (tempDirs.length) {
    fs.rmSync(tempDirs.pop()!, { recursive: true, force: true });
  }
});

describe('sample document assets', () => {
  it('provides 2-3 realistic sample catalogue PDFs and sample guides', () => {
    const catalogues = sampleDocumentItemsForPage('catalogues');
    const guides = sampleDocumentItemsForPage('guides');

    expect(catalogues.length).toBeGreaterThanOrEqual(2);
    expect(catalogues.length).toBeLessThanOrEqual(3);
    expect(guides.length).toBeGreaterThanOrEqual(2);
    expect(new Set(SAMPLE_DOCUMENTS.map((doc) => `${doc.pageSlug}:${doc.slug}`)).size)
      .toBe(SAMPLE_DOCUMENTS.length);
  });

  it('marks every document as sample content and stores it in a protected upload bucket', () => {
    for (const doc of SAMPLE_DOCUMENTS) {
      expect(doc.title.toLowerCase()).toContain('sample');
      expect(doc.summary.toLowerCase()).toContain('sample');
      expect(doc.badge.toLowerCase()).toContain('sample');
      expect(['catalogues', 'documents']).toContain(doc.uploadFolder);
      expect(sampleDocumentUploadUrl(doc)).toMatch(/^\/uploads\/(catalogues|documents)\/.+\.pdf$/);
      expect(sampleDocumentUploadUrl(doc)).not.toContain('/frontend/public');
    }
  });

  it('ships real PDF files outside the public frontend directory', () => {
    for (const { sourcePath } of sampleDocumentCopyPlan()) {
      expect(sourcePath.startsWith(SAMPLE_DOCUMENTS_DIR)).toBe(true);
      expect(sourcePath.replace(/\\/g, '/')).not.toContain('/frontend/public/');
      expect(fs.existsSync(sourcePath)).toBe(true);
      const content = fs.readFileSync(sourcePath, 'latin1');
      expect(content.startsWith('%PDF-1.4')).toBe(true);
      expect(content).toContain('SAMPLE DOCUMENT');
      expect(content).toContain('%%EOF');
    }
  });

  it('copies sample assets idempotently into the uploads directory', () => {
    const uploadsDir = makeTempDir();
    expect(copySampleDocumentAssets(uploadsDir)).toBe(SAMPLE_DOCUMENTS.length);
    expect(copySampleDocumentAssets(uploadsDir)).toBe(0);

    for (const doc of SAMPLE_DOCUMENTS) {
      const target = path.join(uploadsDir, doc.uploadFolder, doc.uploadFile);
      expect(fs.existsSync(target)).toBe(true);
    }
  });

  it('defines structured CMS settings for both document pages', () => {
    expect(SAMPLE_DOCUMENT_PAGES.catalogues.template).toBe('catalogues');
    expect(SAMPLE_DOCUMENT_PAGES.guides.template).toBe('guides');
    expect(SAMPLE_DOCUMENT_PAGES.guides.title).toBe('Institutional Knowledge & Architectural Guides Hub');
    expect(String(SAMPLE_DOCUMENT_PAGES.guides.settings.heroTitle)).toContain('Guides');
  });
});

function createInMemoryPrisma() {
  const pages = new Map<string, any>();
  const items: any[] = [];
  let nextPageId = 1;
  let nextItemId = 1;

  const client = {
    page: {
      findUnique: async ({ where }: any) => (where.slug ? pages.get(where.slug) ?? null : null),
      create: async ({ data }: any) => {
        const page = { ...data, id: nextPageId++ };
        pages.set(data.slug, page);
        return page;
      },
      update: async ({ where, data }: any) => {
        const page = Array.from(pages.values()).find((candidate) => candidate.id === where.id);
        if (!page) throw new Error('Page not found');
        Object.assign(page, data);
        return page;
      },
    },
    pageItem: {
      aggregate: async ({ where }: any) => {
        const relevant = items.filter(
          (item) => item.pageId === where.pageId && item.collection === where.collection
        );
        return {
          _max: {
            sortOrder: relevant.length ? Math.max(...relevant.map((item) => item.sortOrder)) : null,
          },
        };
      },
      findUnique: async ({ where }: any) =>
        items.find(
          (item) =>
            item.pageId === where.pageId_slug.pageId && item.slug === where.pageId_slug.slug
        ) ?? null,
      create: async ({ data }: any) => {
        const item = { ...data, id: nextItemId++ };
        items.push(item);
        return item;
      },
    },
  };

  return { client: client as unknown as PrismaClient, pages, items };
}

describe('seedSampleDocuments', () => {
  it('creates structured pages and document cards once and is idempotent on rerun', async () => {
    const uploadsDir = makeTempDir();
    const db = createInMemoryPrisma();

    const first = await seedSampleDocuments(db.client, { uploadsDir });
    expect(first.pages).toEqual(['catalogues', 'guides']);
    expect(first.createdItems).toBe(SAMPLE_DOCUMENTS.length);
    expect(first.existingItems).toBe(0);
    expect(db.pages.get('catalogues').contentModel).toBe('structured');
    expect(db.pages.get('guides').template).toBe('guides');
    expect(db.items).toHaveLength(SAMPLE_DOCUMENTS.length);
    expect(db.items.map((item) => item.data.downloadLink)).toEqual(
      SAMPLE_DOCUMENTS.map(sampleDocumentUploadUrl)
    );
    expect(db.items.every((item) => item.data.seo?.noindex === true)).toBe(true);
    expect(db.items.every((item) => item.badge.toLowerCase().includes('sample'))).toBe(true);

    const second = await seedSampleDocuments(db.client, { uploadsDir });
    expect(second.copiedFiles).toBe(0);
    expect(second.createdItems).toBe(0);
    expect(second.existingItems).toBe(SAMPLE_DOCUMENTS.length);
    expect(db.items).toHaveLength(SAMPLE_DOCUMENTS.length);
  });

  it('upgrades an empty document Guides page to structured without replacing existing settings', async () => {
    const uploadsDir = makeTempDir();
    const db = createInMemoryPrisma();
    db.pages.set('guides', {
      id: 42,
      slug: 'guides',
      title: 'Institutional Knowledge & Architectural Guides Hub',
      template: 'guides',
      contentModel: 'document',
      published: true,
      pageData: { heroTitle: 'Existing Guides Hero' },
    });

    const result = await seedSampleDocuments(db.client, { uploadsDir });
    expect(result.createdItems).toBe(SAMPLE_DOCUMENTS.length);
    const guidesPage = db.pages.get('guides');
    expect(guidesPage.contentModel).toBe('structured');
    expect(guidesPage.pageData).toEqual({ heroTitle: 'Existing Guides Hero' });
    expect(db.items.filter((item) => item.pageId === 42)).toHaveLength(
      sampleDocumentItemsForPage('guides').length
    );
  });
});

describe('assertSampleDocumentSeedAllowed', () => {
  const baseEnv = {
    NODE_ENV: 'development',
    DATABASE_URL: 'postgresql://user:pass@localhost:5432/schoolmart_dev',
    SAMPLE_DOCUMENTS_SEED_CONFIRM: 'yes',
  };

  it('allows an explicitly confirmed non-production local seed', () => {
    expect(() => assertSampleDocumentSeedAllowed(baseEnv)).not.toThrow();
  });

  it.each([
    ['production NODE_ENV', { ...baseEnv, NODE_ENV: 'production' }],
    ['production Vercel environment', { ...baseEnv, VERCEL_ENV: 'production' }],
    ['production Neon branch', { ...baseEnv, NEON_BRANCH: 'production' }],
    ['missing confirmation', { ...baseEnv, SAMPLE_DOCUMENTS_SEED_CONFIRM: '' }],
    ['missing database URL', { ...baseEnv, DATABASE_URL: '' }],
  ])('rejects %s', (_label, env) => {
    expect(() => assertSampleDocumentSeedAllowed(env)).toThrow();
  });
});
