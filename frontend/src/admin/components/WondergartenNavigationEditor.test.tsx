import { fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
vi.mock('@/lib/cms-site', () => ({
  isNavigationHref: (href: string) => href.startsWith('/') && !href.startsWith('//'),
}));
import WondergartenNavigationEditor, { validWondergartenNavigation, type WondergartenNavigationItem } from './WondergartenNavigationEditor';

describe('Wondergarten navigation editor', () => {
  it('validates local paths and allows a cleared menu', () => {
    expect(validWondergartenNavigation([])).toBe(true);
    expect(validWondergartenNavigation([{ label: 'Design', href: '/design-planning' }])).toBe(true);
    expect(validWondergartenNavigation([{ label: 'Bad', href: '//other.example' }])).toBe(false);
    expect(validWondergartenNavigation([{ label: '', href: '/' }])).toBe(false);
    expect(validWondergartenNavigation(Array.from({ length: 21 }, () => ({ label: 'A', href: '/' })))).toBe(false);
  });

  it('edits, reorders and removes links', () => {
    function Harness() {
      const [items, setItems] = useState<WondergartenNavigationItem[]>([
        { label: 'First', href: '/first' }, { label: 'Second', href: '/second' },
      ]);
      return <WondergartenNavigationEditor value={items} onChange={setItems} />;
    }
    render(<Harness />);
    fireEvent.click(screen.getAllByText('Move up')[1]);
    expect(screen.getByLabelText('Label 1')).toHaveValue('Second');
    fireEvent.change(screen.getByLabelText('Path 1'), { target: { value: '/new' } });
    expect(screen.getByLabelText('Path 1')).toHaveValue('/new');
    fireEvent.click(screen.getAllByText('Remove')[0]);
    expect(screen.getByLabelText('Label 1')).toHaveValue('First');
  });
});
