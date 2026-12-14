import { beforeEach, expect, it, vi } from 'vitest';
import api from '@/api/client';
import { attributionFor, mainSiteLink, recordVisit } from './enquiry-attribution';

const garden = (path: string) => new URL(path, 'https://wondergarten.schoolmart.in');
const main = (path: string) => new URL(path, 'https://schoolmart.in');
beforeEach(() => {
  sessionStorage.clear();
  window.history.replaceState({}, '', '/');
});

it('preserves first campaign and last page through a real subdomain handoff without copying unrelated fields', () => {
  recordVisit(garden('/?utm_source=school&utm_campaign=Spring+2027&email=private&token=secret'));
  const room = garden('/learning-spaces/wonder-room?utm_source=later&phone=1234567890');
  recordVisit(room);
  const link = new URL(mainSiteLink('/request-quote?fromWishlist=true#items', room));
  expect(link.origin + link.pathname + link.search).toBe(
    'https://schoolmart.in/request-quote?fromWishlist=true',
  );
  expect(link.href).not.toMatch(/private|secret|phone|later/);
  expect(recordVisit(link)).toBe('#items');
  const form = main('/request-quote');
  recordVisit(form);
  expect(attributionFor('/contact/quote', form)).toEqual({
    site: 'wondergarten',
    page: '/learning-spaces/wonder-room',
    action: 'quote',
    campaign: { utm_source: 'school', utm_campaign: 'Spring 2027' },
  });
  recordVisit(main('/labs'));
  expect(attributionFor('/contact', main('/labs'))).toEqual({
    site: 'main',
    page: '/labs',
    action: 'contact',
  });
});

it.each(['/login', '/registration', '/register'])(
  'keeps a pending handoff through %s only for the original form',
  (auth) => {
    const start = garden('/design-planning?utm_source=expo');
    recordVisit(start);
    const form = main('/request-quote');
    recordVisit(new URL(mainSiteLink('/request-quote', start)));
    recordVisit(main(auth + '?redirect=%2Frequest-quote'));
    recordVisit(form);
    expect(attributionFor('/contact/quote', form)).toEqual({
      site: 'wondergarten',
      page: '/design-planning',
      action: 'quote',
      campaign: { utm_source: 'expo' },
    });
    recordVisit(main('/labs'));
    recordVisit(form);
    expect(attributionFor('/contact/quote', form)).toEqual({ site: 'main', page: '/labs', action: 'quote' });
  },
);

it('keeps preview sites separate and preserves the prior page through a shared route', () => {
  const preview = 'https://review.vercel.app';
  recordVisit(new URL(preview + '/?utm_medium=main'));
  recordVisit(new URL(preview + '/preview/wondergarten/design-planning?utm_medium=garden'));
  const shared = new URL(preview + '/preview/wondergarten/contact-us');
  recordVisit(shared);
  const destination = new URL(mainSiteLink('/contact-us', shared));
  expect(destination.pathname).toBe('/contact-us');
  recordVisit(destination);
  expect(attributionFor('/contact', destination)).toEqual({
    site: 'wondergarten',
    page: '/design-planning',
    action: 'contact',
    campaign: { utm_medium: 'garden' },
  });
  expect(mainSiteLink('/login?next=products', shared)).toBe(preview + '/login?next=products');
});

it('ignores personal-looking and malformed fields, supports untagged and direct consultation visits', () => {
  const url = main('/find-solutions?utm_source=me@example.com&utm_campaign=1234567890&utm_content=%3Ctag%3E');
  recordVisit(url);
  expect(attributionFor('/inquiries', url)).toEqual({
    site: 'main',
    page: '/find-solutions',
    action: 'consultation',
  });
  expect(attributionFor('/contact/send-quote-otp', url)).toBeUndefined();
  expect(attributionFor('/contact', url, 'demo')?.action).toBe('demo');
});

it('adds the same attribution to both attempts through the shared API client', async () => {
  recordVisit(main('/science-tech-labs?utm_term=tools'));
  window.history.replaceState({}, '', '/request-quote');
  recordVisit(new URL(window.location.href));
  const attempts: unknown[] = [];
  const adapter = vi.fn(async (config) => {
    attempts.push(JSON.parse(config.data));
    if (attempts.length === 1) throw new Error('offline');
    return { status: 201, data: {}, statusText: 'OK', headers: {}, config };
  });
  const payload = { message: 'request' };
  await expect(api.post('/contact/quote', payload, { adapter })).rejects.toThrow('offline');
  await api.post('/contact/quote', payload, { adapter });
  expect(attempts[1]).toEqual(attempts[0]);
  expect(attempts[0]).toMatchObject({
    attribution: {
      site: 'main',
      page: '/science-tech-labs',
      action: 'quote',
      campaign: { utm_term: 'tools' },
    },
  });
  expect(payload).not.toHaveProperty('attribution');
  await api.post('/contact/send-quote-otp', payload, { adapter });
  expect(attempts[2]).toEqual(payload);
});
