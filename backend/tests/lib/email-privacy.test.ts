import { expect, it, vi } from 'vitest';

const sendMail = vi.hoisted(() => vi.fn());
vi.mock('nodemailer', () => ({
    default: { createTransport: () => ({ verify: vi.fn(), sendMail }) },
}));
import { sendOtpEmail } from '../../src/lib/email';

it('keeps codes and full addresses out of logs and propagated SMTP errors', async () => {
    const email = 'sample@example.invalid';
    const otp = '123456';
    const logs = (['log', 'warn', 'error'] as const).map(key => vi.spyOn(console, key).mockImplementation(() => {}));
    try {
        await sendOtpEmail(email, otp, 'verify');
        expect(sendMail).toHaveBeenCalledWith(expect.objectContaining({ to: email, text: expect.stringContaining(otp) }));
        sendMail.mockRejectedValue(new Error(email + otp));
        await expect(sendOtpEmail(email, otp, 'verify')).rejects.toThrow(/^OTP email delivery failed$/);
        expect(sendMail).toHaveBeenCalledTimes(3);
        const output = logs.flatMap(log => log.mock.calls).join(' ');
        expect(output).not.toContain(email);
        expect(output).not.toContain(otp);
    } finally {
        vi.restoreAllMocks();
    }
});
