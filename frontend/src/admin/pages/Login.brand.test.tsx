import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { expect, it } from 'vitest';
import AdminLogin from './Login';

it('uses the SchoolMart name throughout the administrator sign-in page', () => {
    render(<MemoryRouter><AdminLogin /></MemoryRouter>);
    expect(screen.getByText('SchoolMart Admin Portal')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Return to SchoolMart Store' })).toBeInTheDocument();
    expect(document.body).not.toHaveTextContent(/campus\s?mart|compu\s?smart/i);
});
