// @vitest-environment jsdom
// @vitest-environment-options {"url":"https://schoolmart-demo.vercel.app/preview/wondergarten/learning-resources"}
import { render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { WondergartenHeader } from './WondergartenHeader';

it('preserves Wondergarten page attribution in the main-site quote link', () => {
  render(<MemoryRouter><WondergartenHeader siteContext={{
    site: 'wondergarten', mainOrigin: 'https://schoolmart-demo.vercel.app', basename: '/preview/wondergarten',
  }} /></MemoryRouter>);
  const link = new URL(screen.getByRole('link', { name: 'Get a Quote' }).getAttribute('href')!);
  expect(link.origin + link.pathname).toBe('https://schoolmart-demo.vercel.app/request-quote');
  expect(new URLSearchParams(link.hash.slice(1)).get('wg-ref')).toBe('/learning-resources');
});
