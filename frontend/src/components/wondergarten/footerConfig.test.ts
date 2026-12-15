import { afterEach, describe, expect, it, vi } from 'vitest';
import * as brochureModule from '@/lib/brochure-handoff';
import type { SiteContext } from '@/lib/site-routing';
import {
  DEFAULT_WG_FOOTER_CONFIG,
  isLegalLinkPublished,
  isValidFooterContactHref,
  isValidSchoolmartReturnHref,
  resolveWgFooterConfig,
  resolveWgFooterDestination,
} from './footerConfig';

afterEach(() => {
  vi.restoreAllMocks();
});

describe('footerConfig & host resolution', () => {
  it('provides clean default footer config free of /p/ links and including login, catalogues, return link, and legal pages', () => {
    expect(DEFAULT_WG_FOOTER_CONFIG.groups.length).toBe(3);
    const allGroupHrefs = DEFAULT_WG_FOOTER_CONFIG.groups.flatMap((group) => [
      ...(group.href ? [group.href] : []),
      ...group.items.map((item) => item.href),
    ]);
    expect(allGroupHrefs).toContain('/login');
    expect(allGroupHrefs).toContain('/catalogues');
    expect(allGroupHrefs).toContain('/request-quote');
    for (const href of allGroupHrefs) {
      expect(href).not.toMatch(/^\/p(?:\/|$)/);
    }
    expect(DEFAULT_WG_FOOTER_CONFIG.schoolmartReturnLink.href).toBe('https://schoolmart.in/');
    expect(DEFAULT_WG_FOOTER_CONFIG.legalLinks.map((l) => l.href)).toEqual([
      '/privacy-policy',
      '/terms-of-use',
    ]);
  });

  it('prunes unpublished Wondergarten routes while keeping shared and main legal routes', () => {
    const published = new Set(['/', '/design-planning']);
    const resolved = resolveWgFooterConfig(undefined, { publishedPaths: published });

    const allResolvedHrefs = resolved.groups.flatMap((g) => g.items.map((i) => i.href));
    expect(allResolvedHrefs).toContain('/design-planning');
    expect(allResolvedHrefs).not.toContain('/furniture');
    expect(allResolvedHrefs).toContain('/catalogues');
    expect(allResolvedHrefs).toContain('/login');
    expect(allResolvedHrefs).not.toContain('/learning-spaces/wonder-room');
    expect(allResolvedHrefs).not.toContain('/age-wise-solutions');
    expect(resolved.legalLinks.map((l) => l.href)).toEqual(['/privacy-policy', '/terms-of-use']);
  });

  it('handles missing or empty groups gracefully when CMS wondergartenFooter is provided', () => {
    const partialFooter = {
      contacts: [{ id: 'email', label: 'Email', value: 'hello@schoolmart.in', href: 'mailto:hello@schoolmart.in' }],
      schoolmartReturnLink: { label: 'Schoolmart Home', href: '/' },
      legalLinks: [{ label: 'Privacy Policy', href: '/privacy-policy' }],
    };

    const resolved = resolveWgFooterConfig({ wondergartenFooter: partialFooter });
    expect(resolved.groups).toEqual([]);
    expect(resolved.contacts).toHaveLength(1);
    expect(resolved.schoolmartReturnLink.label).toBe('Schoolmart Home');
    expect(resolved.legalLinks).toHaveLength(1);
  });

  it('filters hidden groups, unsafe URLs, legacy /p/ paths, and keeps structured edits authoritative', () => {
    const resolved = resolveWgFooterConfig(
      {
        wondergartenFooter: {
          groups: [
            {
              id: 'hidden-group',
              label: 'Hidden Group',
              visible: false,
              items: [{ label: 'Design', href: '/design-planning' }],
            },
            {
              id: 'spaces',
              label: 'Spaces',
              items: [
                { label: 'Legacy', href: '/p/old-page' },
                { label: 'XSS', href: 'javascript:alert(1)' },
                { label: 'Wonder Room', href: '/learning-spaces/wonder-room' },
              ],
            },
          ],
          contacts: [
            { id: 'draft', label: 'Visit', value: 'Room', href: '/learning-spaces/draft' },
            { id: 'bad', label: 'Bad', value: 'x', href: 'javascript:alert(1)' },
            { id: 'tel', label: 'Phone', value: '+91 98765 43210', href: 'tel:+91 98765 43210' },
          ],
          schoolmartReturnLink: { label: 'Back', href: 'https://schoolmart.in/' },
          legalLinks: [
            { label: 'Draft Legal', href: '/unpublished-legal' },
            { label: 'Terms of Use', href: '/terms-of-use' },
          ],
        },
        wondergartenFooterLinks: [
          { label: 'Wonder Room Studio', href: '/learning-spaces/wonder-room' },
          { label: 'Play Ideas', href: '/play-solutions' },
          { label: 'Hidden', href: '/design-planning' },
          { label: 'Legacy Item', href: '/p/legacy' },
        ],
      },
      { publishedPaths: new Set(['/', '/learning-spaces/wonder-room', '/play-solutions']) }
    );

    expect(resolved.groups).toHaveLength(1);
    expect(resolved.groups[0].items).toEqual([{ label: 'Wonder Room', href: '/learning-spaces/wonder-room' }]);
    expect(resolved.contacts.find(c => c.id === 'draft')).toMatchObject({ value: 'Room' });
    expect(resolved.contacts.find(c => c.id === 'draft')?.href).toBeUndefined();
    expect(resolved.contacts.find((c) => c.id === 'bad')?.href).toBeUndefined();
    expect(resolved.contacts.find((c) => c.id === 'tel')?.href).toBe('tel:+91 98765 43210');
    expect(resolved.legalLinks.map((l) => l.href)).toEqual(['/terms-of-use']);
  });

  it('keeps legacy-only links and routes legal additions through the main legal section', () => {
    const data = { wondergartenFooterLinks: [
      { label: 'Shipping', href: '/shipping-policy' },
      { label: 'Studio', href: '/studio' },
    ] };
    const footer = resolveWgFooterConfig(data, { publishedPaths: new Set(['/studio']) });
    expect(footer.legalLinks.some(link => link.href === '/shipping-policy')).toBe(true);
    const items = footer.groups.flatMap(group => group.items);
    expect(items.some(link => link.href === '/shipping-policy')).toBe(false);
    expect(items.some(link => link.href === '/studio')).toBe(true);
  });

  it('routes /login, protected brochures via brochureHandoffUrl, legal fallback, and Schoolmart return links onto mainOrigin', () => {
    const spy = vi.spyOn(brochureModule, 'brochureHandoffUrl');
    const prodCtx: SiteContext = {
      site: 'wondergarten',
      mainOrigin: 'https://schoolmart.in',
      basename: '',
    };
    const previewCtx: SiteContext = {
      site: 'wondergarten',
      mainOrigin: 'https://schoolmart-preview.vercel.app',
      basename: '/preview/wondergarten',
    };

    // Login always routes to mainOrigin
    expect(resolveWgFooterDestination('/login', prodCtx)).toMatchObject({
      kind: 'anchor',
      href: 'https://schoolmart.in/login',
      isShared: true,
    });
    expect(resolveWgFooterDestination('/login', previewCtx)).toMatchObject({
      kind: 'anchor',
      href: 'https://schoolmart-preview.vercel.app/login',
      isShared: true,
    });

    // Protected brochure slug uses brochureHandoffUrl and resolves onto mainOrigin
    const brochureDest = resolveWgFooterDestination('/catalogues?brochure=early-learning', previewCtx);
    expect(spy).toHaveBeenCalledWith('early-learning');
    expect(brochureDest).toMatchObject({
      kind: 'anchor',
      href: 'https://schoolmart-preview.vercel.app/catalogues?brochure=early-learning',
      isShared: true,
    });

    // Invalid brochure slug degrades safely to mainOrigin /catalogues without throwing
    expect(resolveWgFooterDestination('/catalogues?brochure=../secret', prodCtx)).toMatchObject({
      kind: 'anchor',
      href: 'https://schoolmart.in/catalogues',
      isShared: true,
    });

    // Return link with '/' or 'https://schoolmart.in/' goes to mainOrigin root rather than Wondergarten '/'
    expect(resolveWgFooterDestination('/', previewCtx, { isReturnLink: true })).toMatchObject({
      kind: 'anchor',
      href: 'https://schoolmart-preview.vercel.app/',
      isShared: true,
    });
    expect(
      resolveWgFooterDestination('https://schoolmart.in/', previewCtx, { isReturnLink: true })
    ).toMatchObject({
      kind: 'anchor',
      href: 'https://schoolmart-preview.vercel.app/',
      isShared: true,
    });

    // Legal fallback routes to mainOrigin unless explicitly published on Wondergarten
    expect(
      resolveWgFooterDestination('/privacy-policy', prodCtx, {
        isLegalLink: true,
        publishedPaths: new Set(['/']),
      })
    ).toMatchObject({
      kind: 'anchor',
      href: 'https://schoolmart.in/privacy-policy',
      isShared: true,
    });
    expect(
      resolveWgFooterDestination('/privacy-policy', prodCtx, {
        isLegalLink: true,
        publishedPaths: new Set(['/', '/privacy-policy']),
      })
    ).toMatchObject({
      kind: 'router-link',
      href: '/privacy-policy',
      isShared: false,
    });
  });

  it('validates contact hrefs, return hrefs, and legal publication status accurately', () => {
    expect(isValidFooterContactHref('mailto:hello@schoolmart.in')).toBe(true);
    expect(isValidFooterContactHref('tel:+91 98765 43210')).toBe(true);
    expect(isValidFooterContactHref('/contact-us')).toBe(true);
    expect(isValidFooterContactHref('/p/legacy')).toBe(false);
    expect(isValidFooterContactHref('https://evil.test')).toBe(false);

    expect(isValidSchoolmartReturnHref('https://schoolmart.in/')).toBe(true);
    expect(isValidSchoolmartReturnHref('/')).toBe(true);
    expect(isValidSchoolmartReturnHref('https://evil.test/')).toBe(false);
    expect(isValidSchoolmartReturnHref('/p/legacy')).toBe(false);

    expect(isLegalLinkPublished('/privacy-policy', new Set(['/']))).toBe(true);
    expect(isLegalLinkPublished('/draft-policy', new Set(['/']))).toBe(false);
    expect(isLegalLinkPublished('/draft-policy', new Set(['/', '/draft-policy']))).toBe(true);
  });
});
