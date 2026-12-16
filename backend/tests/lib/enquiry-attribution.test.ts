import { enquiryRequestLog } from '../../src/lib/enquiry-request-log';
import { beforeEach, expect, it, vi } from 'vitest';
import express from 'express';
import request from 'supertest';
import { parseAttribution } from '../../src/lib/enquiry-attribution';
const m = vi.hoisted(() => ({
  create: vi.fn(),
  find: vi.fn(),
  quote: vi.fn(),
  user: vi.fn(),
  otp: vi.fn(),
  sync: vi.fn(),
  verify: vi.fn(),
}));
vi.mock('../../src/lib/prisma', () => ({
  default: {
    contactEnquiry: { create: m.create, findUnique: m.find },
    quoteRequest: { create: m.quote },
    user: { findUnique: m.user },
    otpCode: { findFirst: m.otp },
    searchQueryLog: { update: vi.fn() },
  },
}));
vi.mock('../../src/services/spreadsheet.service', () => ({ syncToSpreadsheet: m.sync }));
vi.mock('../../src/middleware/upload.middleware', () => ({
  uploadResume: { single: () => (_: unknown, __: unknown, next: () => void) => next() },
}));
vi.mock('../../src/middleware/rate-limit.middleware', () => ({
  inquiryLimiter: (_: unknown, __: unknown, next: () => void) => next(),
  otpLimiter: (_: unknown, __: unknown, next: () => void) => next(),
}));
vi.mock('../../src/middleware/auth.middleware', () => ({
  verifyToken: (req: any, __: unknown, next: () => void) => { req.user = { id: Number(req.headers['x-test-user'] || 1) }; next(); },
}));
vi.mock('../../src/lib/session-token', () => ({ verifySessionToken: m.verify, assertSessionRole: vi.fn() }));
it('logs only method and route for enquiry requests', () => {
  for (const path of [
    '/api/contact',
    '/api/contact/quote',
    '/api/contact/send-quote-otp',
    '/api/inquiries',
  ]) {
    expect(enquiryRequestLog('POST', path + '?email=private&token=secret')).toEqual({
      method: 'POST',
      url: path,
    });
  }
  expect(enquiryRequestLog('GET', '/api/pages')).toBeUndefined();
});

import contact from '../../src/routes/contact.routes';
import inquiries from '../../src/routes/inquiries.routes';
const app = express();
app.use(express.json());
app.use('/contact', contact);
app.use('/inquiries', inquiries);
const ctx = {
  site: 'wondergarten',
  page: '/design-planning',
  action: 'quote',
  campaign: { utm_source: 'school fair' },
};
const valid = { name: 'Test', email: 'test@example.com', phone: '9876543210', message: 'Hello' };
beforeEach(() => {
  vi.resetAllMocks();
  m.create.mockResolvedValue({ id: 1, createdAt: new Date() });
  m.quote.mockResolvedValue({ id: 2, createdAt: new Date() });
  m.sync.mockResolvedValue(undefined);
  m.verify.mockReturnValue({ id: 1 });
  m.user.mockResolvedValue({ email: 'test@example.com', emailVerified: true });
});
it('validates context and accepts legacy payloads', () => {
  expect(parseAttribution(undefined)).toBeUndefined();
  expect(parseAttribution(ctx)).toEqual(ctx);
  for (const value of [
    null,
    { ...ctx, page: '//evil' },
    { ...ctx, page: '/hello?email=x' },
    { ...ctx, campaign: { utm_source: 'invalid@address' } },
    { ...ctx, site: 'unknown' },
    { ...ctx, extra: 'x' },
  ])
    expect(() => parseAttribution(value)).toThrow();
});
it('persists context and accepts historical contact', async () => {
  expect(
    (
      await request(app)
        .post('/contact')
        .send({ ...valid, attribution: ctx })
    ).status,
  ).toBe(201);
  expect(m.create.mock.calls[0][0].data.attribution).toEqual(ctx);
  expect((await request(app).post('/contact').send(valid)).status).toBe(201);
  expect(m.create.mock.calls[1][0].data).not.toHaveProperty('attribution');
});
it('rejects invalid attribution before side effects', async () => {
  for (const endpoint of ['/inquiries', '/contact', '/contact/quote'])
    expect(
      (
        await request(app)
          .post(endpoint)
          .send({ ...valid, pincode: '110001', attribution: { ...ctx, site: 'bad' } })
      ).status,
    ).toBe(400);
  expect(m.create).not.toHaveBeenCalled();
  expect(m.user).not.toHaveBeenCalled();
  expect(m.otp).not.toHaveBeenCalled();
  expect(m.quote).not.toHaveBeenCalled();
  expect(m.sync).not.toHaveBeenCalled();
});
it('persists context for quote and consultation', async () => {
  expect(
    (
      await request(app)
        .post('/contact/quote')
        .set('Authorization', 'Bearer x')
        .send({ ...valid, pincode: '110001', attribution: ctx })
    ).status,
  ).toBe(201);
  expect(m.quote.mock.calls[0][0].data.attribution).toEqual(ctx);
  expect(
    (
      await request(app)
        .post('/inquiries')
        .send({ ...valid, attribution: ctx })
    ).status,
  ).toBe(201);
  expect(m.create.mock.calls[0][0].data.attribution).toEqual(ctx);
});

const requestId = '61bf7c2a-53c1-4c88-bbaf-01f43c270aa3';
it('requires consent for new Wondergarten requests and validates the request id', async () => {
  const missingConsent = await request(app).post('/inquiries').send({ ...valid, attribution: ctx, clientRequestId: requestId });
  expect(missingConsent.status).toBe(400);
  const invalidId = await request(app).post('/inquiries').send({ ...valid, attribution: ctx, clientRequestId: 'bad', consent: true });
  expect(invalidId.status).toBe(400);
  expect(m.create).not.toHaveBeenCalled();
  expect(m.sync).not.toHaveBeenCalled();
});
it('accepts old requests and saves normalized ids on new requests', async () => {
  expect((await request(app).post('/inquiries').send(valid)).status).toBe(201);
  expect(m.create.mock.calls[0][0].data).not.toHaveProperty('clientRequestId');
  const result = await request(app).post('/inquiries').send({ ...valid, attribution: ctx, consent: true, clientRequestId: requestId.toUpperCase() });
  expect(result.status).toBe(201);
  expect(m.create.mock.calls[1][0].data.clientRequestId).toBe(requestId);
});
it('returns generic success without a duplicate spreadsheet sync for a unique id conflict', async () => {
  const body = { ...valid, attribution: ctx, consent: true, clientRequestId: requestId };
  expect((await request(app).post('/inquiries').send(body)).status).toBe(201);
  m.find.mockResolvedValue({ requestFingerprint: m.create.mock.calls[0][0].data.requestFingerprint });
  m.sync.mockClear();
  m.create.mockRejectedValueOnce({ code: 'P2002', meta: { target: ['clientRequestId'] } });
  expect((await request(app).post('/inquiries').send({ ...body, message: 'changed' })).status).toBe(409);
  m.create.mockRejectedValueOnce({ code: 'P2002', meta: { target: ['clientRequestId'] } });
  expect((await request(app).post('/inquiries').set('x-test-user', '2').send(body)).status).toBe(409);
  m.create.mockRejectedValueOnce({ code: 'P2002', meta: { target: ['clientRequestId'] } });
  const result = await request(app).post('/inquiries').send({ ...valid, attribution: ctx, consent: true, clientRequestId: requestId });
  expect(result.status).toBe(200);
  expect(result.body).toEqual({ success: true, message: 'Consultation requirement submitted successfully' });
  expect(m.sync).not.toHaveBeenCalled();
});
it('does not swallow unrelated unique conflicts', async () => {
  m.create.mockRejectedValueOnce({ code: 'P2002', meta: { target: ['email'] } });
  const result = await request(app).post('/inquiries').send({ ...valid, attribution: ctx, consent: true, clientRequestId: requestId });
  expect(result.status).toBe(500);
  expect(m.sync).not.toHaveBeenCalled();
});
