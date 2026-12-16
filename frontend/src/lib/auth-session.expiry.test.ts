import { afterEach, describe, expect, it, vi } from 'vitest';
import { isAdminSession, isUserLoggedIn, setUserSession, watchSessionExpiry } from './auth-session';

const user = { id: 1, name: 'Admin', email: 'admin@example.com', role: 'admin' };
const token = (exp: number) => `header.${btoa(JSON.stringify({ exp }))}.signature`;

afterEach(() => { localStorage.clear(); sessionStorage.clear(); vi.useRealTimers(); });

describe('session expiry watcher', () => {
  it('clears an expired session and notifies listeners', () => {
    vi.useFakeTimers();
    const expires = Math.floor(Date.now() / 1000) + 5;
    setUserSession(token(expires), user);
    const stop = watchSessionExpiry();
    const changed = vi.fn();
    window.addEventListener('cm_auth_changed', changed);
    vi.advanceTimersByTime(expires * 1000 - Date.now());
    expect(localStorage.getItem('cm_token')).toBeNull();
    expect(sessionStorage.getItem('cm_admin_token')).toBeNull();
    expect(isAdminSession()).toBe(false);
    expect(changed).toHaveBeenCalled();
    window.removeEventListener('cm_auth_changed', changed);
    stop();
  });

  it('caps old seven-day administrator tokens but honors versioned expiry', () => {
    const now = Math.floor(Date.now() / 1000);
    const iat = now - 9 * 3600;
    const jwt = (versioned: boolean) => `header.${btoa(JSON.stringify({ iat, exp: iat + 7 * 86400, ...(versioned ? { sessionVersion: 2 } : {}) }))}.signature`;
    setUserSession(jwt(false), user);
    expect(isUserLoggedIn()).toBe(false);
    setUserSession(jwt(true), user);
    expect(isUserLoggedIn()).toBe(true);
  });

  it('reschedules after a new login', () => {
    vi.useFakeTimers();
    const now = Math.floor(Date.now() / 1000);
    setUserSession(token(now + 5), user);
    const stop = watchSessionExpiry();
    setUserSession(token(now + 60), user);
    vi.advanceTimersByTime(6000);
    expect(localStorage.getItem('cm_token')).toBe(token(now + 60));
    stop();
  });
});
