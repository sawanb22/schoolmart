import { beforeEach, describe, expect, it, vi } from 'vitest';
import jwt from 'jsonwebtoken';
import { optionalAuth, verifyToken, verifyTokenFromQueryOrHeader } from '../../src/middleware/auth.middleware';

const db = vi.hoisted(() => ({ findUnique: vi.fn() }));
vi.mock('../../src/lib/prisma', () => ({ default: { user: db } }));

describe('session role changes', () => {
    beforeEach(() => { vi.stubEnv('JWT_SECRET', 'test-secret'); db.findUnique.mockReset(); });
    it.each([verifyToken, verifyTokenFromQueryOrHeader, optionalAuth])('does not authenticate a promoted user', async (middleware) => {
        const token = jwt.sign({ id: 1, email: 'a@example.com', role: 'user' }, 'test-secret', { expiresIn: '7d' });
        db.findUnique.mockResolvedValue({ id: 1, email: 'a@example.com', role: 'admin', emailVerified: true });
        const req: any = { headers: { authorization: `Bearer ${token}` }, query: {} };
        const res: any = { status: vi.fn().mockReturnThis(), json: vi.fn() };
        const next = vi.fn();
        await middleware(req, res, next);
        expect(req.user).toBeUndefined();
        if (middleware === optionalAuth) expect(next).toHaveBeenCalled();
        else expect(res.status).toHaveBeenCalledWith(401);
    });
});
