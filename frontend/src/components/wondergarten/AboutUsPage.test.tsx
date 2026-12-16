import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { AboutUsEditor } from '@/admin/components/wondergarten/AboutUsEditor';
import { AboutUsPage } from './AboutUsPage';
import { aboutUsConfig } from './aboutUsConfig';

const paths = vi.hoisted(() => new Set(['/']));
vi.mock('@/hooks/useWondergartenNavigation', () => ({
  useWondergartenNavigation: () => ({ publishedPaths: paths }),
}));

describe('AboutUsPage', () => {
  it('prefers published local projects for the default CTA and respects explicit links', () => {
    paths.add('/projects');
    try {
      const { rerender } = render(<MemoryRouter><AboutUsPage value={undefined} /></MemoryRouter>);
      expect(screen.getByRole('link', { name: /View Projects/i })).toHaveAttribute('href', '/projects');
      rerender(<MemoryRouter><AboutUsPage value={{ closing: { projectsCta: { label: 'All work', href: '/completed-projects' } } }} /></MemoryRouter>);
      expect(screen.getByRole('link', { name: /All work/i })).toHaveAttribute('href', expect.stringContaining('/completed-projects'));
    } finally {
      paths.delete('/projects');
    }
  });

  it('hides links to unpublished Wondergarten pages', () => {
    render(<MemoryRouter><AboutUsPage value={{ closing: {
      projectsCta: { label: 'Draft projects', href: '/projects', visible: true },
    } }} /></MemoryRouter>);
    expect(screen.queryByRole('link', { name: 'Draft projects' })).toBeNull();
  });

  it('renders the approved factual sections with one H1 and clean project and consultation links', () => {
    const { container } = render(
      <MemoryRouter>
        <AboutUsPage value={undefined} isPreview={false} />
      </MemoryRouter>
    );

    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    expect(
      screen.getByRole('heading', {
        level: 1,
        name: /Spaces Designed for the Way Young Children Learn/i,
      })
    ).toBeInTheDocument();

    expect(
      screen.getByRole('heading', { level: 2, name: /The Environment as a Partner in Learning/i })
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { level: 2, name: /Curriculum-Led Spaces With Room to Explore/i })
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { level: 2, name: /Built on the Schoolmart Approach/i })
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { level: 2, name: /The People Behind Wondergarten/i })
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { level: 2, name: /See Our Projects or Plan Your Kindergarten/i })
    ).toBeInTheDocument();

    expect(screen.getByAltText(/Sunlit Scandinavian-inspired Wondergarten/i)).toBeInTheDocument();
    expect(screen.getByText('Team profiles have not been published yet.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'View Projects' })).toHaveAttribute(
      'href',
      '/completed-projects'
    );
    expect(screen.getByRole('link', { name: 'Book a Design Consultation' })).toHaveAttribute(
      'href',
      '/request-quote'
    );
    expect(screen.getByRole('link', { name: 'Visit Schoolmart.in' })).toHaveAttribute(
      'href',
      'https://schoolmart.in/'
    );

    container.querySelectorAll('a').forEach(anchor => {
      expect(anchor.getAttribute('href') || '').not.toContain('/p/');
    });
  });

  it('edits content, toggles a section, and previews saved CMS data', () => {
    const change = vi.fn();
    const config = aboutUsConfig(undefined);
    const { rerender } = render(
      <MemoryRouter>
        <AboutUsEditor value={config} onChange={change} />
      </MemoryRouter>
    );

    fireEvent.change(screen.getByLabelText('Hero heading'), {
      target: { value: 'Edited heading' },
    });
    const edited = change.mock.calls[0][0];
    rerender(
      <MemoryRouter>
        <AboutUsEditor value={edited} onChange={change} />
      </MemoryRouter>
    );

    fireEvent.click(screen.getByLabelText('Show Brand philosophy section'));
    const saved = change.mock.calls[1][0];
    rerender(
      <MemoryRouter>
        <AboutUsPage isPreview value={saved} />
      </MemoryRouter>
    );

    expect(screen.getByRole('heading', { level: 1, name: 'Edited heading' })).toBeInTheDocument();
    expect(screen.queryByRole('link')).toBeNull();
    expect(screen.getByRole('status')).toHaveTextContent(/Preview mode/i);
    expect(
      screen.queryByRole('heading', { name: /The Environment as a Partner in Learning/i })
    ).toBeNull();
  });

  it('renders optional team profiles with initials when a portrait is missing', () => {
    const config = aboutUsConfig({
      team: {
        members: [
          {
            id: 'member-asha',
            name: 'Asha Sharma',
            role: 'Design Lead',
            bio: 'Leads spatial planning.',
          },
          {
            id: 'member-ravi',
            name: 'Ravi Menon',
            role: 'Project Advisor',
            portrait: { src: '/uploads/ravi.jpg', alt: 'Ravi Menon portrait' },
          },
          {
            id: 'member-hidden',
            name: 'Hidden Member',
            visible: false,
          },
        ],
      },
    });

    render(
      <MemoryRouter>
        <AboutUsPage value={config} isPreview={false} />
      </MemoryRouter>
    );

    const ashaCard = screen
      .getByRole('heading', { level: 3, name: 'Asha Sharma' })
      .closest('article');
    expect(ashaCard).not.toBeNull();
    expect(within(ashaCard!).getByText('AS')).toBeInTheDocument();
    expect(within(ashaCard!).queryByRole('img')).toBeNull();
    expect(within(ashaCard!).getByText('Design Lead')).toBeInTheDocument();

    const raviCard = screen
      .getByRole('heading', { level: 3, name: 'Ravi Menon' })
      .closest('article');
    expect(raviCard).not.toBeNull();
    expect(
      within(raviCard!).getByRole('img', { name: 'Ravi Menon portrait' })
    ).toBeInTheDocument();
    expect(screen.queryByText('Hidden Member')).toBeNull();
    expect(screen.queryByText('Team profiles have not been published yet.')).toBeNull();
  });

  it('adds a team profile from the editor and preserves missing portrait handling', () => {
    const change = vi.fn();
    const initial = aboutUsConfig(undefined);
    const { rerender } = render(
      <MemoryRouter>
        <AboutUsEditor value={initial} onChange={change} />
      </MemoryRouter>
    );

    fireEvent.click(screen.getByRole('button', { name: 'Add team member' }));
    const withMember = change.mock.calls[0][0];
    expect(withMember.team.members).toHaveLength(1);

    rerender(
      <MemoryRouter>
        <AboutUsEditor value={withMember} onChange={change} />
      </MemoryRouter>
    );

    fireEvent.change(screen.getByLabelText('Team member name'), {
      target: { value: 'Asha Sharma' },
    });
    const named = change.mock.calls[1][0];

    rerender(
      <MemoryRouter>
        <AboutUsPage value={named} isPreview={false} />
      </MemoryRouter>
    );

    expect(
      screen.getByRole('heading', { level: 3, name: 'Asha Sharma' })
    ).toBeInTheDocument();
    expect(screen.getByText('AS')).toBeInTheDocument();
  });

  it('respects explicit empty lists, missing media, and invalid legacy links', () => {
    render(
      <MemoryRouter>
        <AboutUsPage
          isPreview={false}
          value={{
            hero: { heroImage: {} },
            approach: { items: [] },
            team: { members: [] },
            closing: {
              image: {},
              projectsCta: { label: 'Legacy projects', href: '/p/legacy' },
              consultationCta: { label: 'Hidden consultation', visible: false },
            },
          }}
        />
      </MemoryRouter>
    );

    expect(screen.queryByAltText(/Sunlit Scandinavian-inspired Wondergarten/i)).toBeNull();
    expect(screen.queryByRole('heading', { level: 3 })).toBeNull();
    expect(screen.getByText('Team profiles have not been published yet.')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Legacy projects' })).toBeNull();
    expect(screen.queryByRole('link', { name: 'Hidden consultation' })).toBeNull();
    expect(
      screen.getByRole('heading', { level: 1, name: /Spaces Designed for the Way/i })
    ).toBeInTheDocument();
  });
});
