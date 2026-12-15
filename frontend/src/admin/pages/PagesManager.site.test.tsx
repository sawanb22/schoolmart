import { cleanup, render, screen, fireEvent, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, expect, it, vi } from 'vitest';
import PagesManager from './PagesManager';
import api from '../api/client';

vi.mock('../api/client', () => ({ default: { get: vi.fn(), put: vi.fn(), post: vi.fn() } }));
vi.mock('../components/UnifiedPageEditor', () => ({
  default: () => <div>Page editor</div>, parsePageData: JSON.parse,
}));
vi.mock('@/components/cms/GenericPageRenderer', () => ({
  default: ({ pageData, site, renderSeo }: { pageData: {heroTitle: string}, site?: string, renderSeo?: boolean }) => <div data-testid="saved-preview" data-site={site} data-render-seo={String(renderSeo)}>{pageData.heroTitle}</div>,
}));

const home = { id: 1, slug: 'home', title: 'Schoolmart home', published: true, version: 2 };
const design = { id: 2, slug: 'kindergarten-design', title: 'Garden Design', published: false, version: 4, pageData: '{"heroTitle":"Private design"}' };

beforeEach(async () => {
  Element.prototype.scrollIntoView = vi.fn();
  vi.mocked(api.get).mockResolvedValue({ data: [home, design] });
  render(<MemoryRouter><PagesManager /></MemoryRouter>);
  await screen.findByText(design.title);
});

function selectSite(value: string) {
  fireEvent.change(screen.getByLabelText('Website'), { target: { value } });
}

it('filters by website and previews the saved draft without public navigation', async () => {
  selectSite('main');
  expect(screen.queryByText(design.title)).toBeNull();
  expect(screen.getByTitle('View live page in new tab')).toHaveAttribute('href', '/');
  selectSite('wondergarten');
  expect(screen.queryByText(home.title)).toBeNull();
  expect(screen.queryByTitle('View live page in new tab')).toBeNull();
  fireEvent.click(screen.getByText('Quick Edit'));
  fireEvent.click(screen.getByText('Preview saved content'));
  expect(await screen.findByText('Private design')).toBeInTheDocument();
  expect(screen.getByTestId('saved-preview')).toHaveAttribute('data-site', 'wondergarten');
  expect(screen.getByTestId('saved-preview')).toHaveAttribute('data-render-seo', 'false');
});

it('offers only unoccupied Wondergarten paths and creates a draft', async () => {
  selectSite('wondergarten');
  fireEvent.click(screen.getByText('New Page'));
  const selector = screen.getByLabelText('Wondergarten address');
  expect(within(selector).queryByText('/design-planning')).toBeNull();
  vi.mocked(api.post).mockResolvedValue({ data: { ...design, slug: 'wondergarten-home', id: 3 } });
  fireEvent.change(screen.getByPlaceholderText('e.g. Student Exchange Program'), { target: { value: 'Garden home' } });
  fireEvent.click(screen.getByText('Create draft'));
  await waitFor(() => expect(api.post).toHaveBeenCalledWith('/pages', expect.objectContaining({
    published: false, slug: 'wondergarten-home', template: 'article',
    pageData: expect.stringContaining('Where Little Minds Find a World of Wonder.'),
  })));
  expect(await screen.findByText('Page editor')).toBeInTheDocument();
});

it.each(['sensory-room', 'maker-space'])('creates and previews the saved %s learning room draft', async key => {
  selectSite('wondergarten');
  fireEvent.click(screen.getByText('New Page'));
  fireEvent.change(screen.getByLabelText('Wondergarten address'), { target: { value: 'room' } });
  fireEvent.change(screen.getByPlaceholderText('e.g. Student Exchange Program'), { target: { value: 'My room' } });
  const input = screen.getByPlaceholderText('learning-resources');
  fireEvent.change(input, { target: { value: 'wonder-room' } });
  expect(screen.getByText('Create draft')).toBeDisabled();
  fireEvent.change(input, { target: { value: key } });
  vi.mocked(api.post).mockResolvedValue({ data: { ...design, slug: 'wondergarten-room-' + key, title: 'My room', id: 3, pageData: JSON.stringify({ heroTitle: key }) } });
  fireEvent.click(screen.getByText('Create draft'));
  await waitFor(() => expect(api.post).toHaveBeenCalledWith('/pages', expect.objectContaining({
    slug: 'wondergarten-room-' + key, published: false,
  })));
  fireEvent.click(await screen.findByText('Preview saved content'));
  expect(await screen.findByText(key)).toBeInTheDocument();
});

it('creates a custom draft with a clean public address and rejects reserved routes', async () => {
  selectSite('wondergarten');
  fireEvent.click(screen.getByText('New Page'));
  fireEvent.change(screen.getByLabelText('Wondergarten address'), { target: { value: 'custom' } });
  fireEvent.change(screen.getByPlaceholderText('e.g. Student Exchange Program'), { target: { value: 'Learning resources' } });
  const input = screen.getByPlaceholderText('learning-resources');
  fireEvent.change(input, { target: { value: 'admin' } });
  expect(screen.getByText('Create draft')).toBeDisabled();
  fireEvent.change(input, { target: { value: 'learning-resources' } });
  const slug = 'wondergarten-page-learning-resources';
  vi.mocked(api.post).mockResolvedValue({ data: { ...design, slug, id: 3 } });
  fireEvent.click(screen.getByText('Create draft'));
  await waitFor(() => expect(api.post).toHaveBeenCalledWith('/pages', expect.objectContaining({ slug, published: false })));
});

it('passes the saved version when publishing and uses the registered address', async () => {
  selectSite('wondergarten');
  vi.mocked(api.put).mockResolvedValue({ data: { ...design, version: 5, published: true } });
  fireEvent.click(screen.getByText('Draft'));
  expect(api.put).toHaveBeenCalledWith('/pages/2', { version: 4, published: true });
  expect(await screen.findByTitle('View live page in new tab')).toHaveAttribute('href', expect.stringContaining('/design-planning'));
});


it.each([
  ['custom', 'learning-resources', 'wondergarten-page-learning-resources', false],
  ['room', 'sensory-room', 'wondergarten-room-sensory-room', true],
])('prevents an occupied %s address even when the existing page is filtered out', async (route, key, slug, published) => {
  cleanup();
  vi.mocked(api.post).mockClear();
  vi.mocked(api.get).mockResolvedValue({ data: [home, design, { ...design, id: 99, title: 'Existing page', slug, published }] });
  render(<MemoryRouter><PagesManager /></MemoryRouter>);
  await screen.findByText('Existing page');
  selectSite('wondergarten');
  fireEvent.change(screen.getByPlaceholderText(/search pages/i), { target: { value: 'unrelated query' } });
  fireEvent.click(screen.getByText('New Page'));
  fireEvent.change(screen.getByLabelText('Wondergarten address'), { target: { value: route } });
  fireEvent.change(screen.getByPlaceholderText('e.g. Student Exchange Program'), { target: { value: 'New page' } });
  fireEvent.change(screen.getByPlaceholderText('learning-resources'), { target: { value: key } });
  expect(screen.getByRole('alert')).toHaveTextContent('already used');
  expect(screen.getByText('Create draft')).toBeDisabled();
  fireEvent.click(screen.getByText('Create draft'));
  expect(api.post).not.toHaveBeenCalled();
  fireEvent.change(screen.getByLabelText('Wondergarten address'), { target: { value: route === 'room' ? 'custom' : 'room' } });
  expect(screen.queryByRole('alert')).toBeNull();
  expect(screen.getByText('Create draft')).toBeEnabled();
});
