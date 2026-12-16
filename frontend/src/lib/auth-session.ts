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
export const isUserLoggedIn = (): boolean => {
  const token = getUserToken();
  if (!token || !getUserSession()) return false;
  const parts = token.split('.');
  if (parts.length === 1) return true; // Legacy opaque sessions
  if (parts.length !== 3) return false;
  try {
    const payload = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const { exp } = JSON.parse(atob(payload));
    return typeof exp === 'number' && exp * 1000 > Date.now();
  } catch {
    return false;
  }
};

/**
 * Returns true if an authenticated administrator session is active.
 */
export const isAdminSession = (): boolean => {
  const user = getUserSession();
  const token = getUserToken();
  const adminToken = sessionStorage.getItem('cm_admin_token') || localStorage.getItem('cm_admin_token');
  return Boolean(user && user.role === 'admin' && (token || adminToken));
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
