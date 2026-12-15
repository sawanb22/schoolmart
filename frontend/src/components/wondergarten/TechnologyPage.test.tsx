import usePageSeo from '@/hooks/usePageSeo';
import { fireEvent, render, renderHook, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { TechnologyEditor } from '@/admin/components/wondergarten/TechnologyEditor';
import { TechnologyPage } from './TechnologyPage';
import { technologyConfig } from './technologyConfig';

it('edits existing solutions and previews saved CMS data without leaving the editor', () => {
  const change = vi.fn();
  const config = technologyConfig(undefined);
  expect(config.solutions).toHaveLength(6);
  expect(config.solutions.every(item => !item.ageGuidance)).toBe(true);
  const { rerender } = render(<MemoryRouter><TechnologyEditor value={config} onChange={change} /></MemoryRouter>);
  fireEvent.change(screen.getByLabelText('Page heading'), { target: { value: 'Edited title' } });
  const edited = change.mock.calls[0][0];
  rerender(<MemoryRouter><TechnologyEditor value={edited} onChange={change} /></MemoryRouter>);
  fireEvent.click(screen.getByLabelText('Show Interactive Flat Panels section'));
  const saved = JSON.parse(JSON.stringify(change.mock.calls[1][0]));
  rerender(<MemoryRouter><TechnologyPage isPreview value={saved} /></MemoryRouter>);
  expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Edited title');
  expect(screen.queryByText('Interactive Flat Panels')).toBeNull();
  expect(screen.getAllByRole('radio')).toHaveLength(5);
  expect(screen.getByRole('button', { name: 'Request a demo' })).toBeDisabled();
});

it('respects explicit empty lists and missing media', () => {
  render(<MemoryRouter><TechnologyPage isPreview={false} value={{ solutions: [], hero: { heroImage: {} } }} /></MemoryRouter>);
  expect(screen.queryByRole('img')).toBeNull();
  expect(screen.queryByRole('radio')).toBeNull();
  expect(screen.getByRole('button')).toBeDisabled();
});

it('uses visible defaults for incomplete drafts and respects SEO overrides', () => {
  const { result } = renderHook(() => usePageSeo({}, 'Draft', '', '/technology', 'wondergarten-page-technology'));
  expect(result.current.title).toBe('Classroom technology');
  expect(result.current.description).toContain('Purposeful screen and wall technology');
  expect(result.current.image).toContain('tech-interactive-learning.jpg');
  const custom = renderHook(() => usePageSeo({ seoTitle: 'Approved metadata' }, 'Draft', '', '/technology', 'wondergarten-page-technology'));
  expect(custom.result.current.title).toBe('Approved metadata');
});
