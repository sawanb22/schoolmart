import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { http, HttpResponse } from 'msw';
import { expect, it, vi } from 'vitest';
import { server } from '@/test/msw/server';
import UnifiedPageEditor from './UnifiedPageEditor';

it('sends the page version and retains the editor on conflict', async () => {
  vi.spyOn(window, 'alert').mockImplementation(() => {});
  const page = { id: 912, slug: 'wondergarten-home', title: 'Wondergarten',
    contentModel: 'document', template: 'article', version: 4, published: false, pageData: JSON.stringify({ wondergartenHome: { hero: { heroSlides: [{ src: '/slide.jpg', alt: 'Room' }] } }, wondergartenFooterLinks: [{ label: 'Studio', href: '/studio' }] }) };
  let sent: { version?: number; pageData: string } = { pageData: "" };
  server.use(
    http.get('*/api/pages', () => HttpResponse.json([page])),
    http.put('*/api/pages/912', async ({ request }) => {
      sent = await request.json() as typeof sent;
      return HttpResponse.json({ error: 'conflict' }, { status: 409 });
    }),
  );
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(<QueryClientProvider client={client}><MemoryRouter><UnifiedPageEditor page={page} isStandalone /></MemoryRouter></QueryClientProvider>);
  expect(screen.queryByText('Layout Structure')).toBeNull();
  fireEvent.change(screen.getByLabelText(/Hero Headline/i), { target: { value: 'Our studio' } });
  fireEvent.click(screen.getByText('Add wondergarten navigation link'));
  fireEvent.change(screen.getByLabelText('Wondergarten navigation label 1'), { target: { value: 'Design' } });
  fireEvent.change(screen.getByLabelText('Wondergarten navigation path 1'), { target: { value: '/design-planning' } });
  fireEvent.change(screen.getByDisplayValue('Spaces & Planning'), { target: { value: 'Explore our spaces' } });
  fireEvent.click(screen.getByText(/Save Page Changes/i));
  await waitFor(() => expect(sent?.version).toBe(4));
  expect(await screen.findByText(/This page changed since you opened it/)).toBeInTheDocument();
  const saved = JSON.parse(sent.pageData);
  expect(saved.wondergartenHome.hero.heading.title).toBe('Our studio');
  expect(saved.wondergartenHome.hero.heroSlides[0].src).toBe('/slide.jpg');
  expect(saved.wondergartenFooterLinks).toEqual([]);
  expect(saved.wondergartenFooter.groups[0].label).toBe('Explore our spaces');
  expect(saved.wondergartenFooter.groups.flatMap((group: { items: unknown[] }) => group.items))
    .toContainEqual({ label: 'Studio', href: '/studio' });
  expect(screen.getByLabelText('Wondergarten navigation label 1')).toHaveValue('Design');
  expect(screen.getByDisplayValue('Explore our spaces')).toBeInTheDocument();
  expect(screen.queryByRole('link', { name: /View Live/ })).not.toBeInTheDocument();
});
