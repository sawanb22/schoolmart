import jwt from 'jsonwebtoken';

export interface SessionClaims { id: number; email: string; role: string; iat: number }

function lifetime(role: string): number {
    const name = role === 'admin' ? 'JWT_ADMIN_SESSION_HOURS' : 'JWT_CUSTOMER_SESSION_HOURS';
    const raw = process.env[name];
    const hours = raw === undefined ? (role === 'admin' ? 8 : 24) : Number(raw);
    if (!Number.isSafeInteger(hours * 3600) || hours <= 0) throw new Error(`Invalid ${name}`);
    return hours * 3600;
}

export function signSessionToken(user: { id: number; email: string; role: string }): string {
    return jwt.sign({ id: user.id, email: user.email, role: user.role, sessionVersion: 2 }, process.env.JWT_SECRET!, { expiresIn: lifetime(user.role) });
}

export function verifySessionToken(token: string): SessionClaims {
    const claims = jwt.verify(token, process.env.JWT_SECRET!);
    if (typeof claims === 'string' || typeof claims.id !== 'number' || typeof claims.email !== 'string' ||
        typeof claims.role !== 'string' || typeof claims.iat !== 'number' || !Number.isFinite(claims.iat)) {
        throw new Error('Invalid session claims');
    }
    const now = Math.floor(Date.now() / 1000);
    if (claims.iat > now || now >= claims.iat + lifetime(claims.role)) throw new Error('Session expired');
    return claims as SessionClaims;
}

export function assertSessionRole(claims: SessionClaims, role: string | null): void {
    if (claims.role !== (role || 'user')) throw new Error('Session role changed');
}
