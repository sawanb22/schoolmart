import { protectedFileUrl } from './protected-file-url';
import { describe, expect, it } from 'vitest';
import { isValidDocumentUrl } from './document-library';

it('keeps login credentials off external files and unrelated routes', () => {
  expect(protectedFileUrl('https://example.org/file.pdf', 'private')).toBe('https://example.org/file.pdf');
  expect(protectedFileUrl('/public/file.pdf', 'private')).not.toContain('private');
  expect(protectedFileUrl('/uploads/catalogues/file.pdf', 'private')).toContain('token=private');
});

describe('isValidDocumentUrl', () => {
  it('accepts uploaded and external document URLs', () => {
    expect(isValidDocumentUrl('/uploads/documents/guide.pdf')).toBe(true);
    expect(isValidDocumentUrl('https://example.com/brochure.pdf')).toBe(true);
  });

  it.each([
    undefined,
    null,
    '',
    '   ',
    '#',
    '/',
    'null',
    'undefined',
    'N/A',
    'none',
    'javascript:alert(1)',
    'data:text/html,hi',
    'vbscript:msgbox(1)',
    'file:///document.pdf',
    '//other.example/doc.pdf',
  ])('rejects unusable or executable URL %s', (url) => {
    expect(isValidDocumentUrl(url)).toBe(false);
  });
});
