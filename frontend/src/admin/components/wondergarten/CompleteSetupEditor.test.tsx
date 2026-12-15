import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { CompleteSetupEditor } from './CompleteSetupEditor';
import { completeSetupConfig } from '@/components/wondergarten/completeSetupConfig';

describe('CompleteSetupEditor', () => {
  it('reorders assessment-to-handover stages and updates hero fields cleanly', async () => {
    const onChange = vi.fn();
    const initial = completeSetupConfig(undefined);

    render(
      <MemoryRouter>
        <CompleteSetupEditor value={initial} onChange={onChange} />
      </MemoryRouter>
    );

    fireEvent.change(screen.getByLabelText(/Hero title/i), {
      target: { value: 'Turnkey Campus Setup Blueprint' },
    });
    expect(onChange).toHaveBeenLastCalledWith(
      expect.objectContaining({
        hero: expect.objectContaining({
          heading: expect.objectContaining({
            title: 'Turnkey Campus Setup Blueprint',
          }),
        }),
      })
    );

    fireEvent.click(screen.getByText('Assessment-to-Handover Stages'));
    fireEvent.click(
      await screen.findByRole('button', { name: /Move 01\. Site Assessment down/i })
    );
    const nextStages = onChange.mock.calls.at(-1)?.[0].journey.stages;
    expect(nextStages[0].id).toBe('proc-2');
    expect(nextStages[1].id).toBe('proc-1');
  });

  it('flags /p/ URLs and incomplete newly added packages cleanly', async () => {
    const onChange = vi.fn();
    const initial = completeSetupConfig(undefined);

    const { rerender } = render(
      <MemoryRouter>
        <CompleteSetupEditor value={initial} onChange={onChange} />
      </MemoryRouter>
    );

    const hrefInputs = screen.getAllByLabelText(/Destination URL/i);
    fireEvent.change(hrefInputs[0], { target: { value: '/p/legacy-setup' } });
    const withLegacyHref = onChange.mock.calls.at(-1)?.[0];

    rerender(
      <MemoryRouter>
        <CompleteSetupEditor value={withLegacyHref} onChange={onChange} />
      </MemoryRouter>
    );

    expect(screen.getByText(/Legacy \/p\/ URLs are not permitted/i)).toBeInTheDocument();

    fireEvent.click(screen.getByText('Packages & Comparison Matrix'));
    fireEvent.click(await screen.findByRole('button', { name: /Add package/i }));
    const withNewPackage = onChange.mock.calls.at(-1)?.[0];
    expect(withNewPackage.packagesSection.packages).toHaveLength(1);

    rerender(
      <MemoryRouter>
        <CompleteSetupEditor value={withNewPackage} onChange={onChange} />
      </MemoryRouter>
    );

    expect(await screen.findByText(/Incomplete package: missing/i)).toBeInTheDocument();
  });
});
