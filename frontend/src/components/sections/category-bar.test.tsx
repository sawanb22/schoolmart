import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, expect, it, vi } from 'vitest';
import CategoryBar from './category-bar';
import { homepageCategories } from './homepage-categories';

const items = ['sports', 'mathematics', 'science', 'labs'].map(label => ({
  icon: 'Circle', label, href: '/' + label, active: true,
}));
vi.mock('@/contexts/SiteContentContext', () => ({
  useSiteContent: () => ({ content: { home_categories: [...items, { label: 'Invalid', href: 'javascript:void(0)', icon: 'Circle' }] }, loading: false }),
}));
afterEach(() => vi.unstubAllGlobals());

it('uses two existing slots and respects saved edits and hidden subjects', () => {
  const upgraded = homepageCategories(items);
  expect(upgraded.map(item => item.label)).toEqual(['sports', 'Science & Maths', 'Kindergarten', 'labs']);
  const edited = upgraded.map(item => ({ ...item, label: item.label + '!' }));
  expect(homepageCategories(edited)).toEqual(edited);
  const custom = items.map(item => ({ ...item, label: 'Custom ' + item.label }));
  expect(homepageCategories(custom)).toEqual(custom);
  const direct = items.map(item => ({ ...item, subjects: false }));
  expect(homepageCategories(direct)).toEqual(direct);
  const hidden = items.map(item => ({ ...item, active: item.label !== 'science' }));
  expect(homepageCategories(hidden)).toEqual(hidden);
  expect(homepageCategories(items.slice(2))).toEqual(items.slice(2));
});

it('opens both subject destinations and dismisses with Escape or outside press', () => {
  vi.stubGlobal('matchMedia', () => ({ matches: true }));
  render(<MemoryRouter><CategoryBar /></MemoryRouter>);
  expect(screen.queryByText('Invalid')).toBeNull();
  const button = screen.getByRole('button', { name: 'Science & Maths' });
  expect(screen.getByRole('link', { name: 'Kindergarten' }).getAttribute('href')).toContain('wondergarten.');
  expect(button).toHaveAttribute('aria-expanded', 'false');
  fireEvent.click(button);
  const science = screen.getByRole('link', { name: 'Science' });
  expect(science).toHaveAttribute('href', '/science');
  expect(screen.getByRole('link', { name: 'Mathematics' })).toHaveAttribute('href', '/mathematics');
  science.focus();
  fireEvent.keyDown(science, { key: 'Escape' });
  expect(button).toHaveFocus();
  fireEvent.click(button);
  fireEvent.pointerDown(document.body);
  expect(button).toHaveAttribute('aria-expanded', 'false');
});
