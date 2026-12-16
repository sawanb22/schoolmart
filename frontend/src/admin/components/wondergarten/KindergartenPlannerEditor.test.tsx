import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { KindergartenPlannerEditor } from './KindergartenPlannerEditor';

describe('KindergartenPlannerEditor', () => {
  it('edits headline, editable brief toggle, options and resets defaults', async () => {
    const onChange = vi.fn();

    render(
      <MemoryRouter>
        <KindergartenPlannerEditor value={undefined} onChange={onChange} />
      </MemoryRouter>
    );

    fireEvent.change(screen.getByLabelText(/Planner Headline/i), {
      target: { value: 'Design Your New Preschool Campus.' },
    });

    expect(onChange).toHaveBeenLastCalledWith(
      expect.objectContaining({
        intro: expect.objectContaining({
          heading: expect.objectContaining({
            title: 'Design Your New Preschool Campus.',
          }),
        }),
      })
    );

    const submissionSummary = screen.getByText('Editable Brief & Submission Feedback');
    fireEvent.click(submissionSummary);

    const toggle = await screen.findByLabelText(/Allow Editable Summary Brief/i);
    fireEvent.click(toggle);
    expect(onChange).toHaveBeenLastCalledWith(
      expect.objectContaining({
        submission: expect.objectContaining({
          allowEditableBrief: false,
        }),
      })
    );

    fireEvent.click(screen.getByRole('button', { name: /Reset defaults/i }));
    expect(onChange).toHaveBeenLastCalledWith(
      expect.objectContaining({
        intro: expect.objectContaining({
          heading: expect.objectContaining({
            title: 'Plan Your Early-Years Campus.',
          }),
        }),
      })
    );
  });

  it('surfaces inline validation for legacy /p/ fallback URLs and bad package slugs', async () => {
    const onChange = vi.fn();

    render(
      <MemoryRouter>
        <KindergartenPlannerEditor
          value={{
            plannerInputs: {
              packageLabels: [{ slug: '/p/legacy-pkg', label: 'Legacy' }],
            },
            submission: {
              fallbackCta: { label: 'Contact', href: '/p/old-contact', visible: true },
            },
          }}
          onChange={onChange}
        />
      </MemoryRouter>
    );

    expect(
      screen.getByText(/Legacy \/p\/ URLs are not permitted/i)
    ).toBeInTheDocument();

    fireEvent.click(screen.getByText('Planner Input Options'));
    expect(
      await screen.findByText(/Legacy \/p\/ paths are not allowed as package slugs/i)
    ).toBeInTheDocument();
  });
});
