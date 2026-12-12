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
});

