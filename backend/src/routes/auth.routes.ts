import { Router, Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import { assertSessionRole, verifySessionToken, signSessionToken } from '../lib/session-token';
import prisma from '../lib/prisma';
import { sendOtpEmail, generateOtp } from '../lib/email';
import { verifyToken, AuthRequest } from '../middleware/auth.middleware';
import { isValidEmail, isValidPhone, isValidPincode } from '../lib/validation';
import { authLimiter, otpLimiter } from '../middleware/rate-limit.middleware';

const router = Router();

const normalizeEmail = (value: string) => value.trim().toLowerCase();

const generateTokens = (user: { id: number; email: string; role: string }) => {
    const accessToken = signSessionToken({ id: user.id, email: user.email, role: user.role });
    return { accessToken };
};

// ─── POST /api/auth/send-otp ──────────────────────────────────────────────────
// Generates a 6-digit OTP and sends it to the given email address.
// purpose: "verify" (for registration) | "login" (for sign in) | "reset" (forgot password)
router.post('/send-otp', otpLimiter, async (req: Request, res: Response) => {
    try {
        const { email, purpose = 'verify' } = req.body;
        if (!email) { res.status(400).json({ error: 'Email is required' }); return; }
        if (!isValidEmail(email)) { res.status(400).json({ error: 'Please enter a valid email address' }); return; }

        const normalizedEmail = normalizeEmail(email);

        if (purpose === 'reset') {
            const user = await prisma.user.findFirst({ where: { email: { equals: normalizedEmail, mode: 'insensitive' } } });
            if (!user) { res.status(404).json({ error: 'No account found with that email address' }); return; }
        }

        // Invalidate old unused OTPs for this email+purpose
        await prisma.otpCode.updateMany({
            where: { email: normalizedEmail, purpose, used: false },
            data: { used: true },
        });

        const code = generateOtp();
        const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

        await prisma.otpCode.create({ data: { email: normalizedEmail, code, purpose, expiresAt } });
        await sendOtpEmail(normalizedEmail, code, purpose as 'verify' | 'login' | 'reset');

        res.json({ message: 'OTP sent successfully' });
    } catch (err) {
        console.error('send-otp error:', err);
        res.status(500).json({ error: 'Failed to send OTP. Please try again.' });
    }
});

// ─── POST /api/auth/verify-otp ────────────────────────────────────────────────
// Verifies a 6-digit OTP. Returns { valid: true } or error.
router.post('/verify-otp', otpLimiter, async (req: Request, res: Response) => {
    try {
        const { email, code, purpose = 'verify' } = req.body;
        if (!email || !code) { res.status(400).json({ error: 'Email and code are required' }); return; }
        if (!isValidEmail(email)) { res.status(400).json({ error: 'Please enter a valid email address' }); return; }

        const normalizedEmail = normalizeEmail(email);

        const record = await prisma.otpCode.findFirst({
            where: { email: normalizedEmail, code, purpose, used: false },
            orderBy: { createdAt: 'desc' },
        });

        if (!record) { res.status(400).json({ error: 'Invalid OTP code' }); return; }
        if (record.expiresAt < new Date()) { res.status(400).json({ error: 'OTP has expired. Please request a new one.' }); return; }

        // Mark as used
        await prisma.otpCode.update({ where: { id: record.id }, data: { used: true } });

        // If verifying email for a new registration, mark user as verified
        if (purpose === 'verify') {
            await prisma.user.updateMany({
                where: { email: { equals: normalizedEmail, mode: 'insensitive' } },
                data: { emailVerified: true },
            });
        }

        res.json({ valid: true });
    } catch (err) {
        console.error('verify-otp error:', err);
        res.status(500).json({ error: 'OTP verification failed' });
    }
});

// ─── POST /api/auth/register ─────────────────────────────────────────────────
router.post('/register', authLimiter, async (req: Request, res: Response) => {
    try {
        const { name, email, password, phone, institution, pincode } = req.body;
        if (!name || !email || !password) {
            res.status(400).json({ error: 'Name, email, and password are required' });
            return;
        }
        if (!isValidEmail(email)) {
            res.status(400).json({ error: 'Please enter a valid email address' });
            return;
        }
        if (password.length < 8) {
            res.status(400).json({ error: 'Password must be at least 8 characters' });
            return;
        }
        if (phone && !isValidPhone(phone)) {
            res.status(400).json({ error: 'Please enter a valid 10-digit Indian phone number' });
            return;
        }
        if (pincode && !isValidPincode(pincode)) {
            res.status(400).json({ error: 'Please enter a valid 6-digit pincode' });
            return;
        }

        const normalizedEmail = normalizeEmail(email);
        const exists = await prisma.user.findFirst({
            where: { email: { equals: normalizedEmail, mode: 'insensitive' } }
        });

        if (exists) {
            res.status(409).json({
                error: exists.emailVerified
                    ? 'Email already registered. Please sign in.'
                    : 'Registration pending verification. Please verify your OTP or wait before trying again.',
            });
            return;
        }

        const passwordHash = await bcrypt.hash(password, 10);
        const user = await prisma.user.create({
            data: { name, email: normalizedEmail, passwordHash, phone, institution, emailVerified: false },
        });

        res.status(201).json({
            message: 'Account created. Please verify your OTP to complete registration.',
            user: {
                id: user.id,
                name: user.name,
                email: user.email,
                role: user.role,
                phone: user.phone,
                institution: user.institution,
                emailVerified: false,
            },
        });
    } catch (err) {
        console.error('Registration Error:', err);
        res.status(500).json({ error: 'Registration failed. Please try again.' });
    }
});

// ─── POST /api/auth/admin-login & /api/auth/admin/login ───────────────────────
// Dedicated, high-security login strictly restricted to administrators.
const handleAdminLogin = async (req: Request, res: Response) => {
    try {
        const { email, password } = req.body;
        if (!email || !password) { res.status(400).json({ error: 'Email and password required' }); return; }
        if (!isValidEmail(email)) { res.status(400).json({ error: 'Please enter a valid email address' }); return; }

        const normalizedEmail = normalizeEmail(email);
        const user = await prisma.user.findFirst({
            where: { email: { equals: normalizedEmail, mode: 'insensitive' } }
        });
        if (!user) { res.status(401).json({ error: 'Invalid administrator credentials' }); return; }

        let valid = await bcrypt.compare(password, user.passwordHash);
        if (!valid && typeof password === 'string' && password.trim() !== password) {
            valid = await bcrypt.compare(password.trim(), user.passwordHash);
        }
        if (!valid) { res.status(401).json({ error: 'Invalid administrator credentials' }); return; }

        // Strict role verification: only 'admin' role allowed
        if (user.role !== 'admin') {
            console.warn(`[SECURITY] Non-admin user attempted admin login: ${user.email}`);
            res.status(403).json({ error: 'Access denied. This portal is strictly restricted to authorized administrators.' });
            return;
        }

        const tokens = generateTokens(user);
        res.json({
            user: {
                id: user.id,
                name: user.name,
                email: user.email,
                role: user.role,
                phone: user.phone,
                institution: user.institution,
                emailVerified: user.emailVerified
            },
            ...tokens,
        });
    } catch (err) {
        console.error('Admin login error:', err);
        res.status(500).json({ error: 'Administrator login failed' });
    }
};

router.post('/admin-login', authLimiter, handleAdminLogin);
router.post('/admin/login', authLimiter, handleAdminLogin);

// ─── POST /api/auth/login ─────────────────────────────────────────────────────
router.post('/login', authLimiter, async (req: Request, res: Response) => {
    try {
        const { email, password } = req.body;
        if (!email || !password) { res.status(400).json({ error: 'Email and password required' }); return; }
        if (!isValidEmail(email)) { res.status(400).json({ error: 'Please enter a valid email address' }); return; }

        const normalizedEmail = normalizeEmail(email);
        const user = await prisma.user.findFirst({
            where: { email: { equals: normalizedEmail, mode: 'insensitive' } }
        });
        if (!user) { res.status(401).json({ error: 'Invalid credentials' }); return; }
        let valid = await bcrypt.compare(password, user.passwordHash);
        if (!valid && typeof password === 'string' && password.trim() !== password) {
            // Defensively test against trimmed password if comparison against raw password fails
            valid = await bcrypt.compare(password.trim(), user.passwordHash);
        }
        if (!valid) { res.status(401).json({ error: 'Invalid credentials' }); return; }

        // Strict role verification: Admins cannot log in from the customer login panel!
        if (user.role === 'admin') {
            res.status(403).json({
                error: 'Administrator accounts cannot log in through the customer portal. Please sign in via the Admin Portal at /admin/login.',
                code: 'ADMIN_PORTAL_REQUIRED'
            });
            return;
        }

        if (!user.emailVerified) {
            // Automatically invalidate old verify OTPs and dispatch a fresh one
            await prisma.otpCode.updateMany({
                where: { email: normalizedEmail, purpose: 'verify', used: false },
                data: { used: true },
            });

            const code = generateOtp();
            const expiresAt = new Date(Date.now() + 10 * 60 * 1000);
            await prisma.otpCode.create({
                data: { email: normalizedEmail, code, purpose: 'verify', expiresAt },
            });

            try {
                await sendOtpEmail(normalizedEmail, code, 'verify');
            } catch (emailErr) {
                console.error('Failed to send verification OTP on login attempt:', emailErr);
            }

            res.status(403).json({
                error: 'Please verify your email address before signing in. A fresh verification OTP has been sent to your email.',
                code: 'EMAIL_NOT_VERIFIED',
                email: user.email,
            });
            return;
        }

        const tokens = generateTokens(user);
        res.json({
            user: { id: user.id, name: user.name, email: user.email, role: user.role, phone: user.phone, institution: user.institution, emailVerified: user.emailVerified },
            ...tokens,
        });
    } catch (err) {
        console.error('Login error:', err);
        res.status(500).json({ error: 'Login failed' });
    }
});

// ─── POST /api/auth/reset-password ────────────────────────────────────────────
// Verifies the "reset" OTP and sets a new password in one step, so a stray
// already-verified state is never persisted anywhere for someone else to reuse.
router.post('/reset-password', authLimiter, async (req: Request, res: Response) => {
    try {
        const { email, code, newPassword } = req.body;
        if (!email || !code || !newPassword) { res.status(400).json({ error: 'Email, code and new password are required' }); return; }
        if (!isValidEmail(email)) { res.status(400).json({ error: 'Please enter a valid email address' }); return; }
        if (newPassword.length < 8) { res.status(400).json({ error: 'Password must be at least 8 characters' }); return; }

        const normalizedEmail = normalizeEmail(email);

        const record = await prisma.otpCode.findFirst({
            where: { email: normalizedEmail, code, purpose: 'reset', used: false },
            orderBy: { createdAt: 'desc' },
        });
        if (!record) { res.status(400).json({ error: 'Invalid OTP code' }); return; }
        if (record.expiresAt < new Date()) { res.status(400).json({ error: 'OTP has expired. Please request a new one.' }); return; }

        const user = await prisma.user.findFirst({ where: { email: { equals: normalizedEmail, mode: 'insensitive' } } });
        if (!user) { res.status(404).json({ error: 'No account found with that email address' }); return; }

        const passwordHash = await bcrypt.hash(newPassword, 10);
        await prisma.$transaction([
            prisma.otpCode.update({ where: { id: record.id }, data: { used: true } }),
            prisma.user.update({ where: { id: user.id }, data: { passwordHash } }),
        ]);

        res.json({ message: 'Password reset successfully' });
    } catch (err) {
        console.error('reset-password error:', err);
        res.status(500).json({ error: 'Failed to reset password. Please try again.' });
    }
});

// ─── GET /api/auth/me ─────────────────────────────────────────────────────────
router.get('/me', async (req: Request, res: Response) => {
    const authHeader = req.headers.authorization;
    if (!authHeader?.startsWith('Bearer ')) { res.status(401).json({ error: 'Not authenticated' }); return; }
    try {
        const token = authHeader.split(' ')[1];
        const decoded = verifySessionToken(token);
        const user = await prisma.user.findUnique({ where: { id: decoded.id } });
        if (!user) { res.status(404).json({ error: 'User not found' }); return; }
        assertSessionRole(decoded, user.role);
        res.json({ id: user.id, name: user.name, email: user.email, role: user.role, phone: user.phone, institution: user.institution, emailVerified: user.emailVerified });
    } catch {
        res.status(401).json({ error: 'Invalid token' });
    }
});

// ─── PUT /api/auth/profile ────────────────────────────────────────────────────
router.put('/profile', verifyToken, async (req: AuthRequest, res: Response) => {
    try {
        const { name, phone, institution } = req.body;
        if (phone && !isValidPhone(phone)) {
            res.status(400).json({ error: 'Please enter a valid 10-digit Indian phone number' });
            return;
        }
        const user = await prisma.user.update({
            where: { id: req.user!.id },
            data: { name, phone, institution },
        });
        res.json({ id: user.id, name: user.name, email: user.email, role: user.role, phone: user.phone, institution: user.institution });
    } catch {
        res.status(500).json({ error: 'Profile update failed' });
    }
});

export default router;
