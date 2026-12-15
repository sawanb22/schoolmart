import { render, screen, fireEvent, waitFor } from '@testing-library/react';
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

it('closes the Schoolmart form and hides creation and deletion in Wondergarten', () => {
  selectSite('main');
  fireEvent.click(screen.getByText('New Page'));
  expect(screen.getByText('Create Article Page')).toBeDisabled();
  selectSite('wondergarten');
  expect(screen.queryByText('New Page')).toBeNull();
  expect(screen.queryByText('Create Article Page')).toBeNull();
  expect(screen.queryByTitle('Delete page')).toBeNull();
  expect(screen.getByText(design.title)).toBeInTheDocument();
});

it('still creates a Schoolmart article', async () => {
  selectSite('main');
  fireEvent.click(screen.getByText('New Page'));
  fireEvent.change(screen.getByPlaceholderText('e.g. Student Exchange Program'), { target: { value: 'Campus news' } });
  vi.mocked(api.post).mockResolvedValue({ data: { ...home, id: 3, slug: 'campus-news', pageData: '{}' } });
  fireEvent.click(screen.getByText('Create Article Page'));
  await waitFor(() => expect(api.post).toHaveBeenCalledWith('/pages', expect.objectContaining({
    slug: 'campus-news', template: 'article', published: true,
  })));
});

it('passes the saved version when publishing and uses the registered address', async () => {
  selectSite('wondergarten');
  vi.mocked(api.put).mockResolvedValue({ data: { ...design, version: 5, published: true } });
  fireEvent.click(screen.getByText('Draft'));
  expect(api.put).toHaveBeenCalledWith('/pages/2', { version: 4, published: true });
  expect(await screen.findByTitle('View live page in new tab')).toHaveAttribute('href', expect.stringContaining('/design-planning'));
});
