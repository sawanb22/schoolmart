// @vitest-environment jsdom
// @vitest-environment-options {"url":"https://wondergarten.schoolmart.in/planner"}
import { render, fireEvent, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, expect, it, vi } from 'vitest';
import Login from '@/pages/login';
import api from '@/api/client';
import { useWondergartenEnquiry } from './useWondergartenEnquiry';

beforeEach(() => {
  vi.restoreAllMocks();
  sessionStorage.clear();
  localStorage.clear();
});

it.each(['new', 'unverified'])('keeps %s buyers on the enquiry origin through verification', async kind => {
  const post = vi.spyOn(api, 'post');
  const { container } = render(<MemoryRouter><Form /></MemoryRouter>);
  fireEvent.click(screen.getByText('idle'));
  if (kind === 'new') {
    post.mockResolvedValueOnce({}).mockResolvedValueOnce({});
    fireEvent.click(await screen.findByText('Sign up'));
    await screen.findByText('Sign in', {}, { timeout: 5000 });
  } else {
    post.mockRejectedValueOnce({ response: { status: 403, data: { code: 'EMAIL_NOT_VERIFIED' } } });
  }
  fireEvent.change(container.querySelector('input[type=email]')!, { target: { value: 'buyer@example.org' } });
  fireEvent.change(container.querySelector('input[type=password]')!, { target: { value: 'example' } });
  fireEvent.submit(container.querySelector('form')!);
  if (kind === 'unverified') fireEvent.click(await screen.findByText('Enter Verification Code'));
  post.mockResolvedValueOnce({}).mockResolvedValueOnce({ data: { accessToken: 'test', user: { id: 3, role: 'user' } } });
  fireEvent.change(await screen.findByPlaceholderText('Enter 6-digit OTP'), { target: { value: '123456' } });
  fireEvent.submit(container.querySelector('form')!);
  await screen.findByText('idle');
  expect(post.mock.calls.at(-1)?.[0]).toBe('/auth/login');
  expect(location.href).toBe('https://wondergarten.schoolmart.in/planner');
});

function Form() {
  const form = useWondergartenEnquiry({ intent: 'quote' }, {
    name: 'Buyer', phone: '9876543210', email: 'buyer@example.org',
    consent: true, institutionName: '', message: 'A classroom',
  });
  if (form.status === 'auth-required') return <Login onAuthenticated={form.onAuthenticated} />;
  return <button onClick={form.submit}>{form.status}</button>;
}

it('signs in on the enquiry origin and lets the user confirm their retained enquiry', async () => {
  sessionStorage.clear();
  localStorage.clear();
  const post = vi.spyOn(api, 'post')
    .mockResolvedValueOnce({ data: { accessToken: 'test', user: { id: 3, role: 'user' } } })
    .mockResolvedValueOnce({ data: { success: true } });
  const { container } = render(<MemoryRouter><Form /></MemoryRouter>);
  fireEvent.click(screen.getByText('idle'));
  fireEvent.change(await screen.findByPlaceholderText('you@example.com'), { target: { value: 'buyer@example.org' } });
  fireEvent.change(container.querySelector('input[type=password]')!, { target: { value: 'example' } });
  fireEvent.submit(container.querySelector('form')!);
  fireEvent.click(await screen.findByText('idle'));
  await waitFor(() => expect(screen.getByText('success')).toBeTruthy());
  expect(post.mock.calls.map(call => call[0])).toEqual(['/auth/login', '/inquiries']);
  expect(post.mock.calls[1][1]).toMatchObject({ message: expect.stringContaining('A classroom'), attribution: { site: 'wondergarten' } });
  expect(location.href).toBe('https://wondergarten.schoolmart.in/planner');
});


it('provides accessible inline sign-in controls and announces errors', async () => {
  vi.spyOn(api, 'post').mockRejectedValueOnce(new Error('offline'));
  render(<MemoryRouter><main><h1>Enquiry</h1><Login onAuthenticated={() => {}} /></main></MemoryRouter>);
  expect(screen.getAllByRole('main')).toHaveLength(1);
  expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
  const email = screen.getByLabelText('Email Address');
  expect(email).toHaveFocus();
  fireEvent.change(email, { target: { value: 'buyer@example.org' } });
  fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'secret' } });
  fireEvent.click(screen.getByRole('button', { name: 'Show password' }));
  expect(screen.getByLabelText('Password')).toHaveAttribute('type', 'text');
  expect(screen.getByRole('button', { name: 'Hide password' })).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: 'Sign In' }));
  expect(await screen.findByRole('alert')).toHaveTextContent('Cannot reach server');
});

it('keeps inline signup in the existing enquiry landmark', async () => {
  render(<MemoryRouter><main><h1>Enquiry</h1><Login onAuthenticated={() => {}} /></main></MemoryRouter>);
  fireEvent.click(screen.getByRole('button', { name: 'Sign up' }));
  expect(await screen.findByLabelText(/Full Name/)).toHaveFocus();
  expect(screen.getAllByRole('main')).toHaveLength(1);
  expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
  expect(screen.getByRole('button', { name: 'Show password' })).toBeInTheDocument();
});
