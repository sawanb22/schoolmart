import { describe, expect, it } from 'vitest';
import { isValidDocumentUrl } from './document-library';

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
  ])('rejects unusable or executable URL %s', (url) => {
    expect(isValidDocumentUrl(url)).toBe(false);
  });
});
