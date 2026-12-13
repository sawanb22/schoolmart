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
    contentModel: 'document', template: 'article', version: 4, published: false, pageData: '{}' };
  let sent: any;
  server.use(
    http.get('*/api/pages', () => HttpResponse.json([page])),
    http.put('*/api/pages/912', async ({ request }) => {
      sent = await request.json();
      return HttpResponse.json({ error: 'conflict' }, { status: 409 });
    }),
  );
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(<QueryClientProvider client={client}><MemoryRouter><UnifiedPageEditor page={page as any} isStandalone /></MemoryRouter></QueryClientProvider>);
  fireEvent.click(screen.getByRole('button', { name: 'Add wondergarten navigation link' }));
  fireEvent.change(screen.getByLabelText('Wondergarten navigation label 1'), { target: { value: 'Design' } });
  fireEvent.change(screen.getByLabelText('Wondergarten navigation path 1'), { target: { value: '/design-planning' } });
  fireEvent.click(screen.getByRole('button', { name: 'Add wondergarten footer link' }));
  fireEvent.change(screen.getByLabelText('Wondergarten footer label 1'), { target: { value: 'Contact' } });
  fireEvent.change(screen.getByLabelText('Wondergarten footer path 1'), { target: { value: '/contact-us' } });
  fireEvent.click(screen.getByRole('button', { name: /Save Page Changes/i }));
  await waitFor(() => expect(sent?.version).toBe(4));
  expect(await screen.findByText(/This page changed since you opened it/)).toBeInTheDocument();
  expect(JSON.parse(sent.pageData).wondergartenFooterLinks).toEqual([{ label: 'Contact', href: '/contact-us' }]);
  expect(screen.getByLabelText('Wondergarten navigation label 1')).toHaveValue('Design');
  expect(screen.getByLabelText('Wondergarten footer label 1')).toHaveValue('Contact');
  expect(screen.queryByRole('link', { name: /View Live/ })).not.toBeInTheDocument();
});
