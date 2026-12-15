import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ProjectsEditor } from './ProjectsEditor';

describe('Projects editor approval', () => {
  it('creates a case study unpublished and hidden until approved', () => {
    const onChange = vi.fn();
    render(<ProjectsEditor value={{}} onChange={onChange} />);
    fireEvent.click(screen.getByRole('button', { name: /add case study/i }));
    expect(onChange).toHaveBeenCalledWith(expect.objectContaining({
      caseStudies: [expect.objectContaining({ published: false, visible: false })],
    }));
  });
});
