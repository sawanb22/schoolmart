import { SEVEN_HOMEPAGE_LEARNING_SPACE_KEYS, roomKeyToPath } from './learningSpacesConfig';
import type { ReactElement } from 'react';
import { beforeEach, describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';
import { http, HttpResponse } from 'msw';
import { server } from '@/test/msw/server';
import type { SiteContext } from '@/lib/site-routing';
import { WondergartenLearningSpacesIndexPage } from './WondergartenLearningSpacesIndexPage';

const TEST_SITE_CONTEXT: SiteContext = {
  site: 'wondergarten',
  mainOrigin: 'https://schoolmart.in',
  basename: '',
};

function renderIndexPage(ui: ReactElement) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: 0 } },
  });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={['/learning-spaces']}>{ui}</MemoryRouter>
    </QueryClientProvider>
  );
}

describe('WondergartenLearningSpacesIndexPage', () => {
  beforeEach(() => {
    server.use(
      http.get('*/api/pages/wondergarten/navigation', () =>
        HttpResponse.json({
          pageData: {},
          publishedPaths: [],
        })
      )
    );
  });

  it('renders all seven homepage learning spaces with clean /learning-spaces/<key> links and filters', async () => {
    const user = userEvent.setup();
    const { container } = renderIndexPage(
      <WondergartenLearningSpacesIndexPage siteContext={TEST_SITE_CONTEXT} publishedPaths={new Set(SEVEN_HOMEPAGE_LEARNING_SPACE_KEYS.map(roomKeyToPath))} />
    );

    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    expect(
      screen.getByRole('heading', { level: 1, name: /Signature Rooms Designed to Inspire Little Wonders/i })
    ).toBeInTheDocument();

    for (const roomName of [
      'Wonder Room',
      'Art & Creativity Studio',
      'Rumpus Room',
      'Maker Space',
      'Story Room',
      'Sensorial Room',
      'Discovery Room',
    ]) {
      expect(screen.getByRole('heading', { level: 3, name: roomName })).toBeInTheDocument();
    }

    const exploreLinks = screen.getAllByRole('link', { name: 'Explore Space' });
    expect(exploreLinks).toHaveLength(7);
    expect(exploreLinks[0]).toHaveAttribute('href', '/learning-spaces/wonder-room');
    for (const anchor of container.querySelectorAll('a')) {
      expect(anchor.getAttribute('href') || '').not.toContain('/p/');
    }

    await user.click(screen.getByRole('button', { name: 'Inquiry & STEM' }));
    expect(screen.getByText(/Showing 2 of 7 spaces/i)).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 3, name: 'Maker Space' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 3, name: 'Discovery Room' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { level: 3, name: 'Wonder Room' })).not.toBeInTheDocument();
  });

  it('hides unpublished rooms, preserves missing media placeholders, and renders empty state', () => {
    renderIndexPage(
      <WondergartenLearningSpacesIndexPage
        siteContext={TEST_SITE_CONTEXT}
        pageData={{
          wondergartenLearningSpacesIndex: {
            hero: {
              heroMedia: { src: '', alt: 'Missing hero' },
            },
            spacesSection: {
              spaces: [
                {
                  id: 'unpublished-wonder',
                  key: 'wonder-room',
                  title: 'Wonder Room',
                  categoryTag: 'Flagship & Multi-Zone',
                  image: '',
                  published: false,
                  visible: true,
                },
              ],
            },
          },
        }}
      />
    );

    expect(screen.getByText(/Learning spaces showcase image pending/i)).toBeInTheDocument();
    expect(screen.queryByRole('heading', { level: 3, name: 'Wonder Room' })).not.toBeInTheDocument();
    expect(screen.getByText(/No published learning spaces available/i)).toBeInTheDocument();
  });
});
