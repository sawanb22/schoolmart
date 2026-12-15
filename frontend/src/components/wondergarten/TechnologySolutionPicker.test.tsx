import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { expect, it, vi } from 'vitest';
import { TechnologySolutionPicker } from './TechnologySolutionPicker';

const choices = [
  { id: 'panels', title: 'Panels', description: 'First' },
  { id: 'walls', title: 'Walls', description: 'Second', ageGuidance: 'Example guidance' },
];

it('passes the selected solution and falls back when removed without submitting the outer form', () => {
  const onDemo = vi.fn();
  const submit = vi.fn(e => e.preventDefault());
  const view = (solutions: typeof choices) => (
    <MemoryRouter><form onSubmit={submit}>
      <TechnologySolutionPicker solutions={solutions} onDemo={onDemo} />
    </form></MemoryRouter>
  );
  const { rerender } = render(view(choices));
  expect(screen.getByRole('radio', { name: /Panels/ })).toBeChecked();
  fireEvent.click(screen.getByRole('radio', { name: /Walls.*Example guidance/ }));
  fireEvent.click(screen.getByRole('button'));
  expect(onDemo).toHaveBeenLastCalledWith('walls');
  rerender(view(choices.slice(0, 1)));
  fireEvent.click(screen.getByRole('button'));
  expect(onDemo).toHaveBeenLastCalledWith('panels');
  expect(submit).not.toHaveBeenCalled();
  rerender(view([]));
  expect(screen.getByRole('button')).toBeDisabled();
  expect(screen.queryByRole('radio')).toBeNull();
});
