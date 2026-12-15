import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { AttributionDetails } from './Enquiries';

describe('enquiry attribution', () => {
  it('shows the original campaign and the page which generated the enquiry', () => {
    render(
      <AttributionDetails
        attribution={{
          site: 'wondergarten',
          page: '/design-planning',
          action: 'consultation',
          campaign: { utm_source: 'exhibition', utm_campaign: 'launch' },
        }}
      />,
    );
    expect(screen.getByText('Wondergarten')).toBeInTheDocument();
    expect(screen.getByText('/design-planning')).toBeInTheDocument();
    expect(screen.getByText('consultation')).toBeInTheDocument();
    expect(screen.getByText('exhibition')).toBeInTheDocument();
    expect(screen.getByText('launch')).toBeInTheDocument();
  });
  it('keeps historical enquiries without attribution unchanged', () => {
    const { container } = render(<AttributionDetails attribution={null} />);
    expect(container).toBeEmptyDOMElement();
  });
});
