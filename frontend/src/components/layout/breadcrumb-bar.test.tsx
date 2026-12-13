import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import BreadcrumbBar from './breadcrumb-bar';

function CurrentPath(): React.ReactElement {
  return <output>{useLocation().pathname}</output>;
}

describe('shared breadcrumb navigation', () => {
  it.each([
    ['/p/kindergarten-design', 'Kindergarten Design', '/'],
    ['/p/how-it-works', 'How It Works', '/blog'],
    ['/labs/chemistry-lab', 'Chemistry Lab', '/labs'],
  ])('uses a navigable parent for %s', (path, title, parent) => {
    render(<MemoryRouter initialEntries={[path]}><BreadcrumbBar /><CurrentPath /></MemoryRouter>);
    expect(screen.queryByRole('link', { name: /^P$/ })).toBeNull();
    expect(screen.getByText(title)).toHaveAttribute('aria-current', 'page');
    expect(screen.getAllByRole('link').pop()).toHaveAttribute('href', parent);
    fireEvent.click(screen.getByRole('button', { name: 'Go to previous page' }));
    expect(screen.getByRole('status')).toHaveTextContent(new RegExp('^' + parent + '$'));
  });

  it('wraps breadcrumb items cleanly without a horizontal scroll container', () => {
    render(
      <MemoryRouter initialEntries={['/labs/chemistry-lab']}>
        <BreadcrumbBar />
      </MemoryRouter>,
    );

    const nav = screen.getByRole('navigation', { name: 'Breadcrumb' });
    const list = screen.getByRole('list');
    const current = screen.getByText('Chemistry Lab');

    expect(nav.querySelector('.overflow-x-auto')).toBeNull();
    expect(nav.querySelector('.no-scrollbar')).toBeNull();
    expect(list.className).toContain('flex-wrap');
    expect(list.className).toContain('min-w-0');
    expect(list.className).not.toContain('shrink-0');
    expect(current.className).not.toContain('truncate');
    expect(current).toHaveAttribute('aria-current', 'page');
  });
});

