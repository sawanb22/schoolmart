import type { ReactElement } from 'react';
import { beforeEach, describe, expect, it } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';
import { http, HttpResponse } from 'msw';
import { server } from '@/test/msw/server';
import type { SiteContext } from '@/lib/site-routing';
import {
  MOCK_ART_STUDIO_ROOM_RECORD,
  MOCK_WONDER_ROOM_RECORD,
} from './learningSpacesConfig';
import { WondergartenLearningSpacePage } from './WondergartenLearningSpacePage';

const TEST_SITE_CONTEXT: SiteContext = {
  site: 'wondergarten',
  mainOrigin: 'https://schoolmart.in',
  basename: '',
};

function renderRoomPage(ui: ReactElement, initialPath = '/learning-spaces/wonder-room') {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: 0 } },
  });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[initialPath]}>{ui}</MemoryRouter>
    </QueryClientProvider>
  );
}

describe('WondergartenLearningSpacePage (Wireframe E.2)', () => {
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

  it('renders Wireframe E.2 sections, keyboard gallery, and first mocked record (Wonder Room)', async () => {
    const user = userEvent.setup();
    const { container } = renderRoomPage(
      <WondergartenLearningSpacePage
        roomKey="wonder-room"
        pageData={{ wondergartenLearningSpace: MOCK_WONDER_ROOM_RECORD }}
        siteContext={TEST_SITE_CONTEXT}
      />
    );

    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    expect(
      screen.getByRole('heading', { level: 1, name: /Wonder Room — A World of Imagination/i })
    ).toBeInTheDocument();

    const jumpNav = screen.getByRole('navigation', { name: 'Learning space sections' });
    for (const label of [
      'Why This Room Matters',
      'Explore the Room',
      'Room Planning',
      'Products in This Room',
      'Activities & Experiences',
    ]) {
      expect(within(jumpNav).getByRole('link', { name: label })).toBeInTheDocument();
    }

    expect(screen.getByText(/heart of a modern kindergarten campus/i)).toBeInTheDocument();
    expect(screen.getByAltText(/Annotated 2D architectural floor plan of Wonder Room/i)).toBeInTheDocument();
    expect(screen.getByText('Wonder Curve Group Table')).toBeInTheDocument();
    expect(screen.getByText('Morning Community & Rhythm Circle')).toBeInTheDocument();

    // Keyboard & button gallery navigation
    const secondThumb = screen.getByRole('button', { name: /View slide 2:/i });
    secondThumb.focus();
    fireEvent.keyDown(secondThumb, { key: 'ArrowRight' });
    expect(screen.getByText('3 / 3')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Previous room view' }));
    expect(screen.getByText('2 / 3')).toBeInTheDocument();

    for (const anchor of container.querySelectorAll('a')) {
      expect(anchor.getAttribute('href') || '').not.toContain('/p/');
    }
  });

  it('renders second distinct mocked record (Art & Creativity Studio) via CMS data', () => {
    renderRoomPage(
      <WondergartenLearningSpacePage
        roomKey="art-creativity-studio"
        pageData={{ wondergartenLearningSpace: MOCK_ART_STUDIO_ROOM_RECORD }}
        siteContext={TEST_SITE_CONTEXT}
      />,
      '/learning-spaces/art-creativity-studio'
    );

    expect(
      screen.getByRole('heading', { level: 1, name: /Art & Creativity Studio/i })
    ).toBeInTheDocument();
    expect(screen.getByText(/Reggio Emilia philosophy/i)).toBeInTheDocument();
    expect(screen.getByText('Twin Birch Studio Easel')).toBeInTheDocument();
    expect(screen.getByText('Color Mixing at the Vertical Easel')).toBeInTheDocument();
    expect(screen.queryByText('Wonder Curve Group Table')).not.toBeInTheDocument();
  });

  it('handles missing media, empty collections, and product quick-inspect gracefully', async () => {
    const user = userEvent.setup();
    renderRoomPage(
      <WondergartenLearningSpacePage
        roomKey="custom-studio"
        pageData={{
          wondergartenLearningSpace: {
            key: 'custom-studio',
            published: true,
            roomOverview: {
              heading: { title: 'Custom Lab Room' },
              purpose: 'Tailored sensory inquiry studio.',
              heroImage: { src: '', alt: 'Missing hero' },
              outcomePillars: [],
            },
            galleryAndPlan: {
              gallery: [],
              floorPlan: { src: '', alt: 'Missing plan' },
              floorPlanNotes: '',
              spatialZones: [],
            },
            inventoryAndActivities: {
              inventory: [
                {
                  id: 'custom-prod',
                  title: 'Sensory Light Table',
                  code: 'WG-CST-01',
                  image: '',
                  summary: 'Diffused LED tabletop without external product link.',
                },
              ],
              activities: [],
              experiences: [],
            },
          },
        }}
        siteContext={TEST_SITE_CONTEXT}
      />,
      '/learning-spaces/custom-studio'
    );

    expect(screen.getByText(/Custom Lab Room hero visual pending/i)).toBeInTheDocument();
    expect(screen.getByText(/No room gallery views configured yet/i)).toBeInTheDocument();
    expect(screen.getByText(/Annotated floor plan unavailable/i)).toBeInTheDocument();
    expect(screen.getByText(/Activities schedule not configured yet/i)).toBeInTheDocument();

    // Product without href opens DetailDialog quick inspect
    await user.click(screen.getByRole('button', { name: /Sensory Light Table/i }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByText('SKU Code: WG-CST-01')).toBeInTheDocument();
  });

  it('blocks unpublished room content publicly while showing draft preview when isPreview is true', () => {
    const unpublishedPayload = {
      wondergartenLearningSpace: {
        ...MOCK_WONDER_ROOM_RECORD,
        published: false,
      },
    };

    const { rerender } = renderRoomPage(
      <WondergartenLearningSpacePage
        roomKey="wonder-room"
        pageData={unpublishedPayload}
        siteContext={TEST_SITE_CONTEXT}
        isPreview={false}
      />
    );

    expect(screen.getByText(/This learning space is not published yet/i)).toBeInTheDocument();
    expect(screen.queryByRole('navigation', { name: 'Learning space sections' })).not.toBeInTheDocument();

    rerender(
      <QueryClientProvider
        client={new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } })}
      >
        <MemoryRouter initialEntries={['/learning-spaces/wonder-room']}>
          <WondergartenLearningSpacePage
            roomKey="wonder-room"
            pageData={unpublishedPayload}
            siteContext={TEST_SITE_CONTEXT}
            isPreview
          />
        </MemoryRouter>
      </QueryClientProvider>
    );

    expect(screen.getByText(/Draft preview/i)).toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: 'Learning space sections' })).toBeInTheDocument();
  });
});
