import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { WishlistProvider } from '@/contexts/WishlistContext';
import { AccountActions, ProductHeart, WondergartenAccount } from './WondergartenAccount';

const api = vi.hoisted(() => ({ get: vi.fn(), post: vi.fn(), delete: vi.fn() }));
vi.mock('@/api/client', () => ({ default: api }));
const item = { id: 8, productId: 12, product: { name: 'Oak chair', id: 12 } };
function Location() {
  const location = useLocation();
  return <output>{location.pathname + location.search}</output>;
}
function setup() {
  render(<MemoryRouter initialEntries={['/furniture?room=art']}>
    <WishlistProvider><WondergartenAccount>
      <AccountActions onOpen={() => {}} />
      <ProductHeart id={12} name="Oak chair" />
      <Location />
    </WondergartenAccount></WishlistProvider>
  </MemoryRouter>);
}
beforeEach(() => {
  sessionStorage.clear();
  localStorage.clear();
  vi.resetAllMocks();
  Object.defineProperties(HTMLDialogElement.prototype, {
    showModal: { configurable: true, value() { this.open = true; } },
    close: { configurable: true, value() { this.open = false; } },
  });
  api.get.mockResolvedValue({ data: [] });
  api.post.mockImplementation(async (path: string) => ({
    data: path === '/auth/login' ? { accessToken: 'customer', user: { id: 4, name: 'Teacher', role: 'user', email: 'teacher@example.org' } } : item,
  }));
  api.delete.mockResolvedValue({});
});
afterEach(() => { sessionStorage.clear(); localStorage.clear(); });
const button = (name: string) => screen.getByRole('button', { name });
async function login() {
  fireEvent.change(await screen.findByPlaceholderText('Your password'), { target: { value: 'sample-test' } });
  fireEvent.change(screen.getByRole('textbox'), { target: { value: 'teacher@example.org' } });
  fireEvent.click(button('Sign In'));
  await screen.findByRole('button', { name: 'Account' });
}
it('switches forms in place and discards a cancelled save', async () => {
  setup();
  expect(screen.queryByRole('button', { name: /Wishlist,/ })).toBeNull();
  fireEvent.click(button('Save Oak chair to wishlist'));
  fireEvent.click(within(screen.getByRole('group', { name: 'Account access' })).getByText('Sign up'));
  await screen.findByText('Create your account');
  fireEvent.click(button('Close account dialog'));
  fireEvent.click(button('Login'));
  await login();
  expect(api.post).toHaveBeenCalledTimes(1);
  expect(screen.getByText('/furniture?room=art')).toBeInTheDocument();
});
it('saves once after login, shows the count, removes and logs out in place', async () => {
  setup();
  fireEvent.click(button('Save Oak chair to wishlist'));
  await login();
  fireEvent.click(await screen.findByRole('button', { name: 'Wishlist, 1 saved' }));
  expect(api.post).toHaveBeenCalledWith('/wishlist', { productId: 12, quantity: 1 });
  expect(api.post).toHaveBeenCalledTimes(2);
  fireEvent.click(button('Remove Oak chair'));
  await screen.findByText(/Choose a heart/);
  expect(api.delete).toHaveBeenCalledWith('/wishlist/12');
  fireEvent.click(button('Close account dialog'));
  fireEvent.keyDown(button('Account'), { key: 'Enter' });
  fireEvent.click(await screen.findByRole('menuitem', { name: 'My profile' }));
  expect(screen.getByText('Teacher')).toBeInTheDocument();
  fireEvent.click(button('Log out'));
  expect(button('Login')).toBeInTheDocument();
  expect(screen.getByText('/furniture?room=art')).toBeInTheDocument();
});
it('respects a previously saved quantity when signing in', async () => {
  api.get.mockResolvedValue({ data: [{ ...item, quantity: 5 }] });
  setup();
  fireEvent.click(button('Save Oak chair to wishlist'));
  await login();
  await waitFor(() => expect(button('Save Oak chair to wishlist')).toHaveAttribute('aria-pressed', 'true'));
  expect(api.post).toHaveBeenCalledTimes(1);
});

it('continues a guest save through registration, verification and login', async () => {
  setup();
  fireEvent.click(button('Save Oak chair to wishlist'));
  fireEvent.click(within(screen.getByRole('group', { name: 'Account access' })).getByText('Sign up'));
  fireEvent.change(await screen.findByPlaceholderText('e.g. Priya Sharma'), { target: { value: 'Teacher' } });
  fireEvent.change(screen.getByPlaceholderText('you@example.com'), { target: { value: 'teacher@example.org' } });
  fireEvent.change(screen.getByPlaceholderText('Min. 8 characters'), { target: { value: 'sample-test' } });
  fireEvent.click(button('Create Account'));
  fireEvent.change(await screen.findByLabelText('Verification code'), { target: { value: '123456' } });
  fireEvent.click(button('Verify & Continue'));
  await screen.findByRole('button', { name: 'Wishlist, 1 saved' });
  expect(api.post.mock.calls.map(call => call[0])).toEqual([
    '/auth/register', '/auth/send-otp', '/auth/verify-otp', '/auth/login', '/wishlist',
  ]);
  expect(screen.getByText('/furniture?room=art')).toBeInTheDocument();
});

it('does not save after login when the wishlist refresh fails', async () => {
  api.get.mockRejectedValue(new Error('offline'));
  setup();
  fireEvent.click(button('Save Oak chair to wishlist'));
  await login();
  await screen.findByText('Could not load your wishlist. Please try again.');
  api.get.mockResolvedValueOnce({ data: [{ ...item, quantity: 5 }] });
  fireEvent.click(button('Save Oak chair to wishlist'));
  await waitFor(() => expect(button('Save Oak chair to wishlist')).toHaveAttribute('aria-pressed', 'true'));
  expect(api.get).toHaveBeenCalledTimes(2);
  expect(api.post).not.toHaveBeenCalledWith('/wishlist', expect.anything());
});
