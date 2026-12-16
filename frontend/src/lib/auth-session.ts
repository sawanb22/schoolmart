export interface UserSession {
  id: number;
  name: string;
  email: string;
  role: string;
  phone?: string | null;
  institution?: string | null;
  emailVerified?: boolean;
  [key: string]: unknown;
}

const parseUser = (raw: string | null): UserSession | null => {
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
};

/**
 * Returns the currently authenticated user from sessionStorage or localStorage.
 * Checks standard customer user keys, falling back to administrator user keys
 * so administrators are recognized across the public store, TopBar, and MyAccount.
 */
export const getUserSession = (): UserSession | null => {
  return (
    parseUser(sessionStorage.getItem('cm_user')) ||
    parseUser(localStorage.getItem('cm_user')) ||
    parseUser(sessionStorage.getItem('cm_admin_user')) ||
    parseUser(localStorage.getItem('cm_admin_user'))
  );
};

/**
 * Returns the current JWT access token from sessionStorage or localStorage.
 * Checks standard token keys, falling back to administrator token keys.
 */
export const getUserToken = (): string | null => {
  return (
    sessionStorage.getItem('cm_token') ||
    localStorage.getItem('cm_token') ||
    sessionStorage.getItem('cm_admin_token') ||
    localStorage.getItem('cm_admin_token')
  );
};

/**
 * Check expiry for the UI only. The server verifies the token on protected requests.
 */
const tokenExpiry = (token: string): number | null => {
  if (token.split('.').length === 1) return null; // Legacy opaque sessions
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return 0;
    const payload = JSON.parse(atob(parts[1].replace(/-/g, '+').replace(/_/g, '/')));
    if (typeof payload.exp !== 'number') return 0;
    let expires = payload.exp;
    // Before sessionVersion, the server issued seven-day tokens. Apply the
    // current default maximum age to those already in browsers.
    if (payload.sessionVersion == null && typeof payload.iat === 'number' && payload.exp - payload.iat === 7 * 24 * 60 * 60) {
      expires = Math.min(expires, payload.iat + (getUserSession()?.role === 'admin' ? 8 : 24) * 60 * 60);
    }
    return expires * 1000;
  } catch { return 0; }
};

export const isUserLoggedIn = (): boolean => {
  const token = getUserToken();
  if (!token || !getUserSession()) return false;
  const expires = tokenExpiry(token);
  return expires === null || expires > Date.now();
};

/**
 * Returns true if an authenticated administrator session is active.
 */
export const isAdminSession = (): boolean => {
  const user = getUserSession();
  const token = getUserToken();
  const adminToken = sessionStorage.getItem('cm_admin_token') || localStorage.getItem('cm_admin_token');
  return Boolean(user && user.role === 'admin' && (token || adminToken) && isUserLoggedIn());
};

/**
 * Saves authenticated user credentials across storages adhering to role requirements.
 * Atomically synchronizes credentials across both localStorage and sessionStorage.
 */
export const setUserSession = (token: string, user: UserSession): void => {
  const userStr = JSON.stringify(user);
  localStorage.setItem('cm_token', token);
  localStorage.setItem('cm_user', userStr);
  sessionStorage.setItem('cm_token', token);
  sessionStorage.setItem('cm_user', userStr);

  if (user.role === 'admin') {
    localStorage.setItem('cm_admin_token', token);
    sessionStorage.setItem('cm_admin_token', token);
    localStorage.setItem('cm_admin_user', userStr);
    sessionStorage.setItem('cm_admin_user', userStr);
  } else {
    // If regular user, eliminate any stale admin tokens to prevent privilege elevation
    localStorage.removeItem('cm_admin_token');
    sessionStorage.removeItem('cm_admin_token');
    localStorage.removeItem('cm_admin_user');
    sessionStorage.removeItem('cm_admin_user');
  }

  if (typeof window !== 'undefined') {
    try {
      window.dispatchEvent(new Event('cm_auth_changed'));
    } catch {
      // Ignore errors in non-browser or mock environments
    }
  }
};

/**
 * Complete, unified teardown of all authentication session keys across both
 * localStorage and sessionStorage to eradicate stale or orphaned tokens.
 */
export const clearUserSession = (): void => {
  localStorage.removeItem('cm_token');
  localStorage.removeItem('cm_user');
  localStorage.removeItem('cm_admin_token');
  localStorage.removeItem('cm_admin_user');

  sessionStorage.removeItem('cm_token');
  sessionStorage.removeItem('cm_user');
  sessionStorage.removeItem('cm_admin_token');
  sessionStorage.removeItem('cm_admin_user');

  if (typeof window !== 'undefined') {
    try {
      window.dispatchEvent(new Event('cm_auth_changed'));
    } catch {
      // Ignore errors in non-browser or mock environments
    }
  }
};

/** Keep open tabs in sync when the JWT expires or another tab changes session. */
export const watchSessionExpiry = (): (() => void) => {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const sync = () => {
    if (timer) clearTimeout(timer);
    const token = getUserToken();
    if (!token) return;
    const expires = tokenExpiry(token);
    if (expires === null) return;
    const remaining = expires - Date.now();
    if (remaining <= 0) { clearUserSession(); return; }
    timer = setTimeout(sync, Math.min(remaining, 2147483647));
  };
  const storage = (event: StorageEvent) => {
    if (event.storageArea !== localStorage || (event.key && !event.key.startsWith('cm_'))) return;
    // Storage events are delivered after the other tab has completed its writes.
    for (const key of ['cm_token', 'cm_user', 'cm_admin_token', 'cm_admin_user']) {
      const value = localStorage.getItem(key);
      if (value === null) sessionStorage.removeItem(key);
      else sessionStorage.setItem(key, value);
    }
    window.dispatchEvent(new Event('cm_auth_changed'));
  };
  window.addEventListener('cm_auth_changed', sync);
  window.addEventListener('storage', storage);
  window.addEventListener('focus', sync);
  sync();
  return () => {
    if (timer) clearTimeout(timer);
    window.removeEventListener('cm_auth_changed', sync);
    window.removeEventListener('storage', storage);
    window.removeEventListener('focus', sync);
  };
};
