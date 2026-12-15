import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { expect, it, vi } from 'vitest';
import { PlaySolutionsCategoryPicker } from './PlaySolutionsCategoryPicker';
import { playSolutionsConfig } from './playSolutionsConfig';

const categories = playSolutionsConfig(undefined).categories;

it('switches play categories via click and keyboard arrows and falls back cleanly without submitting an outer form', () => {
  const onQuote = vi.fn();
  const submit = vi.fn((event: React.FormEvent) => event.preventDefault());

  const renderPicker = (items: typeof categories) => (
    <MemoryRouter>
      <form onSubmit={submit}>
        <PlaySolutionsCategoryPicker categories={items} onQuote={onQuote} />
      </form>
    </MemoryRouter>
  );

  const { rerender } = render(renderPicker(categories));

  const indoorTab = screen.getByRole('tab', { name: /Indoor Play/ });
  const outdoorTab = screen.getByRole('tab', { name: /Outdoor Play/ });
  const softPlayTab = screen.getByRole('tab', { name: /Soft Play/ });

  expect(indoorTab).toHaveAttribute('aria-selected', 'true');

  // ArrowRight transitions focus and active selection cleanly from Indoor Play -> Outdoor Play
  fireEvent.keyDown(indoorTab, { key: 'ArrowRight' });
  expect(outdoorTab).toHaveAttribute('aria-selected', 'true');
  expect(screen.getByRole('tabpanel')).toHaveTextContent('Outdoor Play');

  // End jumps to last visible category (Soft Play)
  fireEvent.keyDown(outdoorTab, { key: 'End' });
  expect(softPlayTab).toHaveAttribute('aria-selected', 'true');

  // Click transitions back to Outdoor Play and quote CTA preserves it
  fireEvent.click(outdoorTab);
  fireEvent.click(screen.getByRole('button', { name: /Request a quote — Outdoor Play/ }));
  expect(onQuote).toHaveBeenLastCalledWith('outdoor');

  // Removing selected category falls back cleanly to first remaining item
  rerender(renderPicker(categories.slice(0, 1)));
  expect(screen.getByRole('tab', { name: /Indoor Play/ })).toHaveAttribute('aria-selected', 'true');
  fireEvent.click(screen.getByRole('button', { name: /Request a quote — Indoor Play/ }));
  expect(onQuote).toHaveBeenLastCalledWith('indoor');
  expect(submit).not.toHaveBeenCalled();

  // Empty categories disable quote action and show empty state
  rerender(renderPicker([]));
  expect(screen.getByText(/No play categories are published yet/i)).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Request a quote' })).toBeDisabled();
});
