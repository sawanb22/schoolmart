import { describe, expect, it } from 'vitest';
import { isProtectedUploadPdfPath } from '../../src/lib/protected-uploads';

describe('isProtectedUploadPdfPath', () => {
  it.each([
    '/catalogues/guide.pdf',
    '/documents/guide.pdf',
    '/catalogues/nested/guide.PDF',
    '/uploads/catalogues/guide.pdf',
    '/catalogues/guide%2Epdf',
    '/documents/%67uide%2e%70%64%66',
    '/catalogues/guide%252Epdf',
    '\\catalogues\\guide.pdf',
    '/images/../catalogues/guide.pdf',
  ])('protects private PDF path %s', (path) => {
    expect(isProtectedUploadPdfPath(path)).toBe(true);
  });

  it.each([
    '/catalogues/cover.jpg',
    '/documents/cover.png',
    '/media/brochure.pdf',
    '/images/../images/hero.png',
    '/catalogues/../images/hero.png',
    '/catalogues/guide.pdf.txt',
    '/catalogues.pdf',
    '',
    '   ',
    undefined,
  ])('leaves public or non-PDF path %s untouched', (path) => {
    expect(isProtectedUploadPdfPath(path)).toBe(false);
  });
});
