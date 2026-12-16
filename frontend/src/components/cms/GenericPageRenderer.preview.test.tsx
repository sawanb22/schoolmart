import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import GenericPageRenderer from './GenericPageRenderer';

vi.mock('./KindergartenPage', () => ({ default: () => <article>Kindergarten content</article> }));
vi.mock('gsap', () => ({ default: { registerPlugin: vi.fn(), context: () => ({ revert: vi.fn() }) } }));
vi.mock('gsap/ScrollTrigger', () => ({ ScrollTrigger: {} }));

describe('CMS preview metadata isolation', () => {
  it.each([
    ['kindergarten-design', 'article'],
    ['wondergarten-page-article', 'article'],
    ['wondergarten-page-grid', 'grid'],
  ])('renders %s within the editor without changing its metadata', async (slug, template) => {
    document.title = 'CMS editor';
    const page = { slug, title: 'Draft private title', template };
    const { container, rerender } = render(<MemoryRouter><GenericPageRenderer page={page} pageData={{ heroTitle: 'Private draft heading', body: 'Draft body' }} site="wondergarten" renderSeo={false} /></MemoryRouter>);
    expect(container.querySelector('main')).toBeNull();
    expect(document.title).toBe('CMS editor');
    expect(document.head.querySelector('meta[property="og:title"]')).toBeNull();
    expect(document.head.querySelector('link[rel="canonical"]')).toBeNull();
    expect(document.head.querySelector('script[type="application/ld+json"]')).toBeNull();
    rerender(<MemoryRouter><GenericPageRenderer page={page} pageData={{ heroTitle: 'Published title', body: 'Public body' }} site="wondergarten" canonicalPath="/design-planning" /></MemoryRouter>);
    await waitFor(() => expect(document.title).toBe(slug === 'kindergarten-design' ? 'Play. Learn. Grow | SchoolMart' : 'Published title | SchoolMart'));
    expect(document.head.querySelector('link[rel="canonical"]')).toHaveAttribute('href', 'https://wondergarten.schoolmart.in/design-planning');
    expect(screen.queryByText('Draft body')).not.toBeInTheDocument();
  });
});

it('paginates thirteen grid cards without repeating the featured card', () => {
  const cards = Array.from({ length: 13 }, (_, i) => ({ description: "Card summary", title: `Grid card ${i + 1}`, href: `/card-${i + 1}` }));
  const scroll = vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
  render(<MemoryRouter><GenericPageRenderer page={{ slug: 'grid-test', title: 'Grid', template: 'grid' }} pageData={{ cards }} site="wondergarten" renderSeo={false} /></MemoryRouter>);
  expect(screen.getAllByText('Grid card 1')).toHaveLength(1);
  expect(screen.getByText('Grid card 12')).toBeInTheDocument();
  expect(screen.queryByText('Grid card 13')).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Page 2' }));
  expect(screen.getByText('Grid card 13')).toBeInTheDocument();
  expect(screen.queryByText('Grid card 1')).not.toBeInTheDocument();
  expect(screen.queryByText('Grid card 12')).not.toBeInTheDocument();
  scroll.mockRestore();
});
