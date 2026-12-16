import { afterEach, describe, expect, it, vi } from 'vitest';
import jwt from 'jsonwebtoken';
import { assertSessionRole, signSessionToken, verifySessionToken } from '../../src/lib/session-token';

const secret = 'offline-test-secret';
const user = { id: 1, email: 'test@example.com', role: 'user' };

describe('session token lifetime', () => {
    afterEach(() => { vi.useRealTimers(); vi.unstubAllEnvs(); });
    it.each([['user', 24], ['admin', 8]])('expires new %s sessions after %i hours', (role, hours) => {
        vi.stubEnv('JWT_SECRET', secret);
        vi.useFakeTimers();
        const token = signSessionToken({ ...user, role });
        expect(verifySessionToken(token)).toMatchObject({ role, sessionVersion: 2 });
        vi.advanceTimersByTime(hours * 3600 * 1000);
        expect(() => verifySessionToken(token)).toThrow();
    });
    it('enforces the configured limit on older signed tokens', () => {
        vi.stubEnv('JWT_SECRET', secret);
        vi.stubEnv('JWT_ADMIN_SESSION_HOURS', '2');
        vi.useFakeTimers();
        const token = jwt.sign({ ...user, role: 'admin' }, secret, { expiresIn: '7d' });
        vi.advanceTimersByTime(2 * 3600 * 1000);
        expect(() => verifySessionToken(token)).toThrow();
    });
    it('rejects missing or future issued times and invalid configuration', () => {
        vi.stubEnv('JWT_SECRET', secret);
        const noIat = jwt.sign(user, secret, { noTimestamp: true });
        expect(() => verifySessionToken(noIat)).toThrow();
        const future = jwt.sign({ ...user, iat: Math.floor(Date.now() / 1000) + 60 }, secret);
        expect(() => verifySessionToken(future)).toThrow();
        vi.stubEnv('JWT_CUSTOMER_SESSION_HOURS', 'invalid');
        expect(() => signSessionToken(user)).toThrow();
    });
});

it('rejects role changes in either direction for a verified session', () => {
    vi.stubEnv('JWT_SECRET', secret);
    try {
        const customer = verifySessionToken(signSessionToken(user));
        const admin = verifySessionToken(signSessionToken({ ...user, role: 'admin' }));
        expect(() => assertSessionRole(customer, 'user')).not.toThrow();
        expect(() => assertSessionRole(customer, 'admin')).toThrow();
        expect(() => assertSessionRole(admin, 'user')).toThrow();
    } finally { vi.unstubAllEnvs(); }
});
