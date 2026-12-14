import { Router, Response } from 'express';
import { createHash } from 'node:crypto';
import prisma from '../lib/prisma';
import { isValidEmail, isValidPhone } from '../lib/validation';
import { syncToSpreadsheet } from '../services/spreadsheet.service';
import { inquiryLimiter } from '../middleware/rate-limit.middleware';
import { verifyToken, type AuthRequest } from '../middleware/auth.middleware';
import { parseAttribution, attributionData } from '../lib/enquiry-attribution';

const router = Router();

// POST /api/inquiries - Submit Institutional Consultation & Scope Request
router.post('/', inquiryLimiter, verifyToken, async (req: AuthRequest, res: Response): Promise<void> => {
  let requestFingerprint: string | undefined;
  try {
    const {
      name,
      email,
      phone,
      institutionName,
      designation,
      location,
      projectType,
      budget,
      timeline,
      message,
      metadata,
    } = req.body || {};

    let attribution;
    try { attribution = parseAttribution(req.body?.attribution); } catch { res.status(400).json({ error: 'Invalid attribution' }); return; }

    const rawRequestId = req.body?.clientRequestId;
    if (rawRequestId !== undefined && (typeof rawRequestId !== 'string' || !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(rawRequestId))) {
      res.status(400).json({ error: 'Invalid request identifier' });
      return;
    }
    const clientRequestId = typeof rawRequestId === 'string' ? rawRequestId.toLowerCase() : undefined;
    if (clientRequestId && attribution?.site === 'wondergarten' && req.body.consent !== true) {
      res.status(400).json({ error: 'Consent is required' });
      return;
    }

    if (!name || typeof name !== 'string' || !name.trim()) {
      res.status(400).json({ error: 'Name is required' });
      return;
    }

    if (!email || typeof email !== 'string' || !isValidEmail(email)) {
      res.status(400).json({ error: 'A valid official email address is required' });
      return;
    }

    if (!phone || typeof phone !== 'string' || !isValidPhone(phone)) {
      res.status(400).json({ error: 'A valid contact phone number is required' });
      return;
    }

    const cleanName = name.trim().slice(0, 120);
    const cleanEmail = email.trim().toLowerCase().slice(0, 120);
    const cleanPhone = phone.trim().slice(0, 30);

    const institution = (typeof institutionName === 'string' ? institutionName.trim().slice(0, 150) : '') || 'Educational Institution';
    const role = (typeof designation === 'string' ? designation.trim().slice(0, 100) : '') || 'Institution Representative';
    const cleanLocation = typeof location === 'string' ? location.trim().slice(0, 120) : 'Not Specified';
    const cleanProjectType = typeof projectType === 'string' ? projectType.trim().slice(0, 100) : 'Not Specified';
    const cleanBudget = typeof budget === 'string' ? budget.trim().slice(0, 100) : 'Under finalization';
    const cleanTimeline = typeof timeline === 'string' ? timeline.trim().slice(0, 100) : 'Next academic session';
    const subject = `Solutions Finder Consultation: ${institution}`;

    const rawMessage = message ? String(message).trim().slice(0, 5000) : 'Turnkey Campus Consultation Request';

    const formattedMessage = [
      `Designation: ${role}`,
      `Institution: ${institution}`,
      `Location: ${cleanLocation}`,
      `Project Type: ${cleanProjectType}`,
      `Budget: ${cleanBudget}`,
      `Timeline: ${cleanTimeline}`,
      `Trace ID: ${metadata?.traceId || 'N/A'}`,
      '',
      rawMessage,
    ].join('\n');

    if (clientRequestId) {
      requestFingerprint = createHash('sha256').update(JSON.stringify([
        req.user!.id, cleanName, cleanEmail, cleanPhone, formattedMessage, attribution, req.body.consent,
      ])).digest('hex');
    }
    const enquiry = await prisma.contactEnquiry.create({
      data: {
        name: cleanName,
        email: cleanEmail,
        phone: cleanPhone,
        subject,
        role,
        message: formattedMessage,
        ...attributionData(attribution),
        ...(clientRequestId ? { clientRequestId, requestFingerprint } : {}),
      },
    });

    // Asynchronous non-blocking spreadsheet synchronization (with formula injection protection)
    syncToSpreadsheet({
      type: 'Contact Enquiry',
      id: enquiry.id,
      name: cleanName,
      email: cleanEmail,
      phone: cleanPhone,
      institution,
      subject,
      role,
      message: formattedMessage,
      createdAt: enquiry.createdAt,
    }).catch(() => {
      console.error('[Inquiries] Spreadsheet sync error (non-fatal)');
    });

    // Mark telemetry conversion for the specific search log if a valid numeric logId is provided
    const specificLogId = typeof metadata?.searchLogId === 'number'
      ? metadata.searchLogId
      : (typeof metadata?.logId === 'number' ? metadata.logId : null);

    if (specificLogId && specificLogId > 0) {
      prisma.searchQueryLog.update({
        where: { id: specificLogId },
        data: { converted: true },
      }).catch(() => {});
    }

    res.status(201).json({
      success: true,
      message: 'Consultation requirement submitted successfully',
      id: enquiry.id,
      traceId: metadata?.traceId || `CM-TRACE-${enquiry.id}`,
    });
  } catch (err: any) {
    const rawRequestId = req.body?.clientRequestId;
    const target = err?.meta?.target;
    const requestIdCollision = Array.isArray(target) ? target.includes('clientRequestId') : typeof target === 'string' && /^(clientRequestId|contactenquiry_clientRequestId_key)$/.test(target);
    if (requestFingerprint && typeof rawRequestId === 'string' && err?.code === 'P2002' && requestIdCollision) {
      const existing = await prisma.contactEnquiry.findUnique({
        where: { clientRequestId: rawRequestId.toLowerCase() },
        select: { requestFingerprint: true },
      }).catch(() => null);
      if (!existing) {
        res.status(503).json({ error: 'Unable to confirm submission. Please retry.' });
        return;
      }
      if (existing.requestFingerprint !== requestFingerprint) {
        res.status(409).json({ error: 'This request ID has already been used.' });
        return;
      }
      res.status(200).json({ success: true, message: 'Consultation requirement submitted successfully' });
      return;
    }
    console.error('Failed to submit consultation inquiry');
    res.status(500).json({ error: 'Failed to submit requirement. Please try again or contact us directly.' });
  }
});

export default router;
