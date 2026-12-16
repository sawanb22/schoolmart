import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import CategoryBar from './category-bar';
import {
  DEFAULT_CATEGORIES,
  homepageCategories,
  resolveCategoryIcon,
  resolveHomepageCategories,
} from './homepage-categories';

const items = ['sports', 'mathematics', 'science', 'labs'].map((label) => ({
  icon: 'Circle',
  label,
  href: '/' + label,
  active: true,
}));

let mockHomeCategories: unknown = [...items, { label: 'Invalid', href: 'javascript:void(0)', icon: 'Circle' }];

vi.mock('@/contexts/SiteContentContext', () => ({
  useSiteContent: () => ({ content: { home_categories: mockHomeCategories }, loading: false }),
}));

beforeEach(() => {
  mockHomeCategories = [...items, { label: 'Invalid', href: 'javascript:void(0)', icon: 'Circle' }];
});

afterEach(() => vi.unstubAllGlobals());

it('uses two existing slots and respects saved edits and hidden subjects', () => {
  const upgraded = homepageCategories(items);
  expect(upgraded.map((item) => item.label)).toEqual(['sports', 'Science & Maths', 'Kindergarten', 'labs']);
  const edited = upgraded.map((item) => ({ ...item, label: item.label + '!' }));
  expect(homepageCategories(edited)).toEqual(edited);
  const custom = items.map((item) => ({ ...item, label: 'Custom ' + item.label }));
  expect(homepageCategories(custom)).toEqual(custom);
  const direct = items.map((item) => ({ ...item, subjects: false }));
  expect(homepageCategories(direct)).toEqual(direct);
  const hidden = items.map((item) => ({ ...item, active: item.label !== 'science' }));
  expect(homepageCategories(hidden)).toEqual(hidden);
  expect(homepageCategories(items.slice(2))).toEqual(items.slice(2));
});

it('upgrades legacy seeded /gamified-math-labs and /science-is-fun entries too', () => {
  const legacySeeded = [
    { icon: 'Armchair', label: 'FURNITURE', href: '/furniture', active: true },
    { icon: 'Calculator', label: 'MATHEMATICS', href: '/gamified-math-labs', active: true },
    { icon: 'FlaskConical', label: 'SCIENCE', href: '/science-is-fun', active: true },
  ];
  const upgraded = homepageCategories(legacySeeded);
  expect(upgraded[1]).toMatchObject({ label: 'Science & Maths', subjects: true });
  expect(upgraded[2]).toMatchObject({
    label: 'Kindergarten',
    icon: 'Blocks',
    href: 'https://wondergarten.schoolmart.in/',
  });
});

it('adds Innovation once to the legacy nine-tile homepage', () => {
  const links = ['/furniture', '/school-building-design', '/digital', '/design', '/libraries', '/sports', '/labs'];
  const original = [...links.map(href => ({ label: href.slice(1), icon: 'Circle', href })), ...items.slice(1, 3)];
  const updated = homepageCategories(original);
  expect(updated.filter(item => item.href === '/innovation')).toHaveLength(1);
  expect(homepageCategories(updated)).toEqual(updated);
});

it('keeps the CMS subject destinations and a single existing Kindergarten', () => {
  mockHomeCategories = [
    { label: 'Maths', href: '/gamified-math-labs', icon: 'Calculator' },
    { label: 'Science', href: '/science-is-fun', icon: 'Atom' },
    { label: 'Kindergarten', href: 'https://wondergarten.schoolmart.in/', icon: 'Blocks' },
  ];
  vi.stubGlobal('matchMedia', () => ({ matches: true }));
  render(<MemoryRouter><CategoryBar /></MemoryRouter>);
  expect(screen.getAllByRole('link', { name: 'Kindergarten' })).toHaveLength(1);
  fireEvent.click(screen.getByRole('button', { name: 'Science & Maths' }));
  expect(screen.getByRole('link', { name: 'Science' })).toHaveAttribute('href', '/science-is-fun');
  expect(screen.getByRole('link', { name: 'Mathematics' })).toHaveAttribute('href', '/gamified-math-labs');
});

it('falls back to default categories including Science & Maths, Kindergarten, and Innovation', () => {
  mockHomeCategories = undefined;
  vi.stubGlobal('matchMedia', () => ({ matches: true }));
  render(<MemoryRouter><CategoryBar /></MemoryRouter>);
  expect(DEFAULT_CATEGORIES.some((c) => c.label === 'Science & Maths' && c.subjects)).toBe(true);
  expect(DEFAULT_CATEGORIES.some((c) => c.label === 'Kindergarten' && c.href.includes('wondergarten.schoolmart.in'))).toBe(true);
  expect(DEFAULT_CATEGORIES.some((c) => c.label === 'Innovation' && c.icon === 'Rocket')).toBe(true);
  expect(screen.getByRole('button', { name: 'Science & Maths' })).toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Kindergarten' }).getAttribute('href')).toContain('wondergarten.');
  expect(screen.getByRole('link', { name: 'Innovation' })).toHaveAttribute('href', '/innovation');
});

it('resolves an appropriate icon for Innovation and preserves explicit CMS visibility & empty lists', () => {
  expect(resolveCategoryIcon({ icon: '', label: 'Innovation', href: '/innovation' }).displayName).toBe('Rocket');
  expect(resolveCategoryIcon({ icon: 'Circle', label: 'Innovation', href: '/innovation' }).displayName).toBe('Rocket');
  expect(resolveCategoryIcon({ icon: 'Rocket', label: 'Innovation', href: '/innovation' }).displayName).toBe('Rocket');
  expect(resolveHomepageCategories([])).toEqual([]);
  expect(
    resolveHomepageCategories([
      { icon: 'Lightbulb', label: 'Innovation', href: '/innovation', active: false },
      { icon: 'Armchair', label: 'Furniture', href: '/furniture', active: true },
    ]).map((c) => c.label)
  ).toEqual(['Furniture']);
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
