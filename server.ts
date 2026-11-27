import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import express, { Request, Response } from 'express';
import { GoogleGenAI } from '@google/genai';
import { AuthRequest, optionalAuth, requireAuth } from './src/middleware/auth.ts';
import { updateUserByUid } from './src/db/users.ts';
import {
  addPhaseRecord,
  addProjectFileRecord,
  assertPhaseAccess,
  assertProjectAccess,
  cancelBookingRecord,
  createBookingRecord,
  createContactLeadRecord,
  createPaymentMethodRecord,
  createProjectRecord,
  deletePhaseRecord,
  getAvailabilityForDate,
  listBookingsForUser,
  listIntegrations,
  listInvoicesForUser,
  listPaymentMethodsForUser,
  listProjectsForUser,
  listTestimonials,
  listUserChats,
  markChatRoomRead,
  markInvoicePaidRecord,
  reorderPhasesRecord,
  rescheduleBookingRecord,
  seedSampleProjects,
  sendChatMessageRecord,
  startSupportChatForUser,
  updatePhaseRecord,
} from './src/db/portal.ts';
import {
  dispatchBookingConfirmations,
  processResendWebhookEvent,
  sendEmailNotification,
  verifyResendWebhookSignature,
} from './src/lib/notifications.ts';
import {
  buildProjectSummaryDigestData,
  runScheduledDailyProjectDigests,
  sanitizeEmailList,
  saveProjectDigestConfig,
  sendProjectSummaryDigest,
} from './src/lib/projectSummaryDigest.ts';
import { renderContactInquiryEmail } from './src/emails/EmailTemplates.tsx';

const PORT = 3000;
const ROOT_DIR = process.cwd();
const UPLOADS_DIR = path.resolve(ROOT_DIR, 'uploads');
const ALLOWED_UPLOAD_EXTENSIONS = new Set([
  'pdf',
  'png',
  'jpg',
  'jpeg',
  'webp',
  'csv',
  'json',
  'txt',
  'doc',
  'docx',
  'zip',
]);
const MAX_UPLOAD_BYTES = 10 * 1024 * 1024; // 10MB
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

const ALLOWED_GEMINI_MODELS = new Set([
  'gemini-4-hydrogen',
  'gemini-3.1-flash-lite',
]);

async function ensureUploadsDir() {
  await fs.mkdir(UPLOADS_DIR, { recursive: true });
}

function paramStr(val: string | string[] | undefined): string {
  return Array.isArray(val) ? val[0] ?? '' : val ?? '';
}

function getSafeUploadPath(filename: string): string | null {
  const safeBase = path.basename(filename);
  if (!safeBase || safeBase !== filename) return null;
  const resolved = path.resolve(UPLOADS_DIR, safeBase);
  if (!resolved.startsWith(UPLOADS_DIR + path.sep)) return null;
  return resolved;
}

function serializeDbUser(dbUser: NonNullable<AuthRequest['dbUser']>) {
  return {
    id: dbUser.uid,
    name: dbUser.fullName,
    email: dbUser.email,
    role: dbUser.role,
    avatarUrl:
      dbUser.avatarUrl || `https://picsum.photos/seed/${dbUser.uid}/200/200`,
    displayCurrency: dbUser.displayCurrency || 'USD',
    bio: dbUser.bio || '',
    dailyDigestOptIn: dbUser.dailyDigestOptIn !== false,
  };
}

async function startServer() {
  await ensureUploadsDir();

  const app = express();
  app.use(
    express.json({
      limit: '15mb',
      verify: (req, _res, buf) => {
        const cleanUrl = (req as Request).originalUrl.split('?')[0];
        if (cleanUrl === '/api/webhooks/resend') {
          (req as Request & { rawBody?: Buffer }).rawBody = buf;
        }
      },
    })
  );

  // Health check
  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ status: 'ok', service: 'bonniface-portal' });
  });

  // Resend 1-endpoint webhook receiver (Svix HMAC-SHA256 verified)
  app.post('/api/webhooks/resend', async (req: Request, res: Response) => {
    const webhookSecret = process.env.RESEND_WEBHOOK_SECRET?.trim();
    if (!webhookSecret) {
      return res
        .status(503)
        .json({ error: 'Resend webhook secret is not configured.' });
    }

    const rawBodyBuf = (req as Request & { rawBody?: Buffer }).rawBody;
    const rawBody = rawBodyBuf ? rawBodyBuf.toString('utf8') : '';
    const valid = verifyResendWebhookSignature({
      rawBody,
      svixId: req.header('svix-id'),
      svixTimestamp: req.header('svix-timestamp'),
      svixSignature: req.header('svix-signature'),
      secret: webhookSecret,
    });

    if (!valid) {
      return res.status(401).json({ error: 'Invalid webhook signature.' });
    }

    try {
      const outcome = await processResendWebhookEvent(req.body || {});
      res.status(200).json({ received: true, ...outcome });
    } catch (error) {
      console.error('POST /api/webhooks/resend error:', error);
      res.status(500).json({ error: 'Failed to process webhook event.' });
    }
  });

  // --- PUBLIC CONTENT & BOOKING ENDPOINTS ---

  app.get('/api/testimonials', async (_req: Request, res: Response) => {
    try {
      const items = await listTestimonials();
      res.json({ testimonials: items });
    } catch (error) {
      console.error('GET /api/testimonials error:', error);
      res.status(500).json({ error: 'Failed to load testimonials.' });
    }
  });

  app.get('/api/integrations', async (req: Request, res: Response) => {
    try {
      const category =
        typeof req.query.category === 'string' ? req.query.category : undefined;
      const search =
        typeof req.query.search === 'string' ? req.query.search : undefined;
      const items = await listIntegrations(category, search);
      res.json({ integrations: items, total: items.length });
    } catch (error) {
      console.error('GET /api/integrations error:', error);
      res.status(500).json({ error: 'Failed to load integrations.' });
    }
  });

  app.get('/api/availability', async (req: Request, res: Response) => {
    try {
      const dateStr =
        typeof req.query.date === 'string' ? req.query.date.trim() : '';
      if (!DATE_REGEX.test(dateStr)) {
        return res
          .status(400)
          .json({ error: 'Invalid or missing date (expected YYYY-MM-DD).' });
      }
      const slots = await getAvailabilityForDate(dateStr);
      res.json({ date: dateStr, slots });
    } catch (error) {
      console.error('GET /api/availability error:', error);
      res.status(500).json({ error: 'Failed to fetch availability.' });
    }
  });

  app.post('/api/bookings', optionalAuth, async (req: AuthRequest, res: Response) => {
    try {
      const body = req.body || {};
      const bookingDate = String(body.bookingDate || body.date || '').trim();
      const bookingTime = String(body.bookingTime || body.time || '').trim();
      const serviceType = String(
        body.serviceType || 'Strategy Consultation'
      ).trim();
      const notes = body.notes ? String(body.notes).trim().slice(0, 1000) : null;
      const clientPhone = body.clientPhone
        ? String(body.clientPhone).trim().slice(0, 32)
        : null;

      const clientName = String(
        req.dbUser?.fullName || body.clientName || body.name || ''
      ).trim();
      const clientEmail = String(
        req.dbUser?.email || body.clientEmail || body.email || ''
      ).trim();

      if (!DATE_REGEX.test(bookingDate) || !bookingTime) {
        return res
          .status(400)
          .json({ error: 'Valid bookingDate (YYYY-MM-DD) and bookingTime are required.' });
      }
      if (!clientName || !EMAIL_REGEX.test(clientEmail)) {
        return res
          .status(400)
          .json({ error: 'Valid name and email address are required.' });
      }

      const created = await createBookingRecord({
        userUid: req.dbUser?.uid || null,
        clientName,
        clientEmail,
        clientPhone,
        bookingDate,
        bookingTime,
        serviceType,
        notes,
      });

      const confirmation = await dispatchBookingConfirmations({
        clientName,
        clientEmail,
        clientPhone,
        bookingDate,
        bookingTime,
        serviceType,
        notes,
      });

      if (req.dbUser?.uid) {
        try {
          const roomId = await startSupportChatForUser(req.dbUser.uid);
          await sendChatMessageRecord({
            roomId,
            userUid: req.dbUser.uid,
            content: `Booking Confirmed: ${serviceType} on ${bookingDate} at ${bookingTime}.`,
            messageType: 'text',
          });
        } catch (chatErr) {
          console.warn('Non-fatal booking chat notice warning:', chatErr);
        }
      }

      res.status(201).json({
        booking: {
          id: String(created.id),
          userId: created.userUid || '',
          clientName: created.clientName,
          date: created.bookingDate,
          time: created.bookingTime,
          status: created.status,
          serviceType: created.serviceType,
          createdAt: created.createdAt?.toISOString(),
        },
        confirmation,
      });
    } catch (error: any) {
      if (error?.message === 'Selected time slot is no longer available.') {
        return res.status(409).json({ error: error.message });
      }
      console.error('POST /api/bookings error:', error);
      res.status(500).json({ error: 'Failed to create booking.' });
    }
  });

  app.post('/api/contact', async (req: Request, res: Response) => {
    try {
      const body = req.body || {};
      const name = String(body.name || '').trim();
      const email = String(body.email || '').trim();
      const company = body.company ? String(body.company).trim() : null;
      const serviceType = String(body.serviceType || 'AI Integration').trim();
      const budget = body.budget ? String(body.budget).trim() : null;
      const message = String(body.message || '').trim();
      const source = String(body.source || 'Start Project').trim();

      if (!name || !EMAIL_REGEX.test(email) || !message) {
        return res
          .status(400)
          .json({ error: 'Name, valid email, and project summary are required.' });
      }

      const lead = await createContactLeadRecord({
        name,
        email,
        company,
        serviceType,
        budget,
        message,
        source,
      });

      const adminEmail =
        process.env.ADMIN_NOTIFICATION_EMAIL?.trim() || 'kalongboniface97@gmail.com';
      const inquiryEmail = renderContactInquiryEmail({
        name,
        email,
        company,
        serviceType,
        budget,
        message,
        source,
      });
      const emailOutcome = adminEmail
        ? await sendEmailNotification({
            to: adminEmail,
            subject: `[Bonniface Inquiry] ${serviceType} from ${name}`,
            text: inquiryEmail.text,
            html: inquiryEmail.html,
            replyTo: email,
            templateName: 'contact_inquiry',
          })
        : { sent: false, provider: 'in-app' };

      res.status(201).json({
        lead: { id: lead.id, status: lead.status },
        emailSent: emailOutcome.sent,
        message: 'Inquiry received successfully.',
      });
    } catch (error) {
      console.error('POST /api/contact error:', error);
      res.status(500).json({ error: 'Failed to submit inquiry.' });
    }
  });

  // --- AUTHENTICATED USER PROFILE ENDPOINTS ---

  app.get('/api/me', requireAuth, (req: AuthRequest, res: Response) => {
    res.json({ user: serializeDbUser(req.dbUser!) });
  });

  app.patch('/api/me', requireAuth, async (req: AuthRequest, res: Response) => {
    try {
      const body = req.body || {};
      const updates: {
        fullName?: string;
        displayCurrency?: string;
        bio?: string;
        dailyDigestOptIn?: boolean;
      } = {};
      if (typeof body.fullName === 'string' && body.fullName.trim()) {
        updates.fullName = body.fullName.trim().slice(0, 120);
      } else if (typeof body.full_name === 'string' && body.full_name.trim()) {
        updates.fullName = body.full_name.trim().slice(0, 120);
      }
      if (typeof body.displayCurrency === 'string') {
        updates.displayCurrency = body.displayCurrency.trim().slice(0, 10);
      }
      if (typeof body.bio === 'string') {
        updates.bio = body.bio.trim().slice(0, 2000);
      }
      if (typeof body.dailyDigestOptIn === 'boolean') {
        updates.dailyDigestOptIn = body.dailyDigestOptIn;
      }

      const updated = await updateUserByUid(req.dbUser!.uid, updates);
      if (!updated) {
        return res.status(404).json({ error: 'User profile not found.' });
      }
      res.json({ user: serializeDbUser(updated) });
    } catch (error) {
      console.error('PATCH /api/me error:', error);
      res.status(500).json({ error: 'Failed to update profile.' });
    }
  });

  // --- AUTHENTICATED BOOKINGS MANAGEMENT ---

  app.get('/api/bookings', requireAuth, async (req: AuthRequest, res: Response) => {
    try {
      const isAdmin = req.dbUser!.role === 'ADMIN';
      const items = await listBookingsForUser(req.dbUser!.uid, isAdmin);
      res.json({ bookings: items });
    } catch (error) {
      console.error('GET /api/bookings error:', error);
      res.status(500).json({ error: 'Failed to fetch bookings.' });
    }
  });

  app.put('/api/bookings/:id', requireAuth, async (req: AuthRequest, res: Response) => {
    try {
      const bookingId = Number.parseInt(paramStr(req.params.id), 10);
      if (!Number.isFinite(bookingId)) {
        return res.status(400).json({ error: 'Invalid booking ID.' });
      }
      const bookingDate = String(req.body?.bookingDate || req.body?.date || '').trim();
      const bookingTime = String(req.body?.bookingTime || req.body?.time || '').trim();
      if (!DATE_REGEX.test(bookingDate) || !bookingTime) {
        return res
          .status(400)
          .json({ error: 'Valid bookingDate (YYYY-MM-DD) and bookingTime are required.' });
      }

      const isAdmin = req.dbUser!.role === 'ADMIN';
      const result = await rescheduleBookingRecord({
        bookingId,
        userUid: req.dbUser!.uid,
        isAdmin,
        bookingDate,
        bookingTime,
      });

      if ('notFound' in result) {
        return res.status(404).json({ error: 'Booking not found.' });
      }
      if ('forbidden' in result) {
        return res.status(403).json({ error: 'Forbidden.' });
      }
      if ('conflict' in result) {
        return res
          .status(409)
          .json({ error: 'Selected time slot is already booked.' });
      }

      res.json({
        booking: {
          id: String(result.booking.id),
          userId: result.booking.userUid || '',
          clientName: result.booking.clientName,
          date: result.booking.bookingDate,
          time: result.booking.bookingTime,
          status: result.booking.status,
          serviceType: result.booking.serviceType,
          createdAt: result.booking.createdAt?.toISOString(),
        },
      });
    } catch (error) {
      console.error('PUT /api/bookings/:id error:', error);
      res.status(500).json({ error: 'Failed to reschedule booking.' });
    }
  });

  app.delete('/api/bookings/:id', requireAuth, async (req: AuthRequest, res: Response) => {
    try {
      const bookingId = Number.parseInt(paramStr(req.params.id), 10);
      if (!Number.isFinite(bookingId)) {
        return res.status(400).json({ error: 'Invalid booking ID.' });
      }
      const isAdmin = req.dbUser!.role === 'ADMIN';
      const result = await cancelBookingRecord(bookingId, req.dbUser!.uid, isAdmin);
      if ('notFound' in result) {
        return res.status(404).json({ error: 'Booking not found.' });
      }
      if ('forbidden' in result) {
        return res.status(403).json({ error: 'Forbidden.' });
      }
      res.json({ success: true, id: String(result.booking.id) });
    } catch (error) {
      console.error('DELETE /api/bookings/:id error:', error);
      res.status(500).json({ error: 'Failed to cancel booking.' });
    }
  });

  // --- PROJECTS, PHASES & FILES ---

  app.get('/api/projects', requireAuth, async (req: AuthRequest, res: Response) => {
    try {
      const isAdmin = req.dbUser!.role === 'ADMIN';
      const items = await listProjectsForUser(req.dbUser!.uid, isAdmin);
      res.json({ projects: items });
    } catch (error) {
      console.error('GET /api/projects error:', error);
      res.status(500).json({ error: 'Failed to fetch projects.' });
    }
  });

  app.post('/api/projects', requireAuth, async (req: AuthRequest, res: Response) => {
    try {
      const body = req.body || {};
      const title = String(body.title || '').trim();
      const budget = Number(body.budget);
      const description = String(body.description || '').trim();
      const serviceType = String(body.serviceType || 'AI Integration').trim();

      if (!title || !Number.isFinite(budget) || budget < 150) {
        return res
          .status(400)
          .json({ error: 'Project title and minimum budget of $150 are required.' });
      }

      const project = await createProjectRecord({
        userUid: req.dbUser!.uid,
        clientName: req.dbUser!.fullName,
        title,
        budget,
        description,
        serviceType,
        initialFile: body.initialFile,
      });

      res.status(201).json({ project });
    } catch (error) {
      console.error('POST /api/projects error:', error);
      res.status(500).json({ error: 'Failed to create project.' });
    }
  });

  app.post('/api/projects/:id/phases', requireAuth, async (req: AuthRequest, res: Response) => {
    try {
      const projectId = paramStr(req.params.id);
      const isAdmin = req.dbUser!.role === 'ADMIN';
      const access = await assertProjectAccess(
        projectId,
        req.dbUser!.uid,
        isAdmin
      );
      if (access === 'not_found') {
        return res.status(404).json({ error: 'Project not found.' });
      }
      if (access === 'forbidden') {
        return res.status(403).json({ error: 'Forbidden.' });
      }

      const body = req.body || {};
      const phase = await addPhaseRecord(projectId, {
        id: String(body.id || `ph-${Date.now()}`),
        title: String(body.title || 'New Phase').trim(),
        description: String(body.description || '').trim(),
        status: String(body.status || 'Pending').trim(),
        orderIndex: Number.isFinite(Number(body.orderIndex))
          ? Number(body.orderIndex)
          : 0,
        startDate: typeof body.startDate === 'string' ? body.startDate : undefined,
        endDate: typeof body.endDate === 'string' ? body.endDate : undefined,
      });
      res.status(201).json({ phase });
    } catch (error) {
      console.error('POST /api/projects/:id/phases error:', error);
      res.status(500).json({ error: 'Failed to add project phase.' });
    }
  });

  app.put('/api/projects/:id/phases/reorder', requireAuth, async (req: AuthRequest, res: Response) => {
    try {
      const projectId = paramStr(req.params.id);
      const isAdmin = req.dbUser!.role === 'ADMIN';
      const access = await assertProjectAccess(
        projectId,
        req.dbUser!.uid,
        isAdmin
      );
      if (access === 'not_found') {
        return res.status(404).json({ error: 'Project not found.' });
      }
      if (access === 'forbidden') {
        return res.status(403).json({ error: 'Forbidden.' });
      }
      const phaseIds = Array.isArray(req.body?.phaseIds)
        ? req.body.phaseIds.map(String)
        : [];
      await reorderPhasesRecord(projectId, phaseIds);
      res.json({ success: true });
    } catch (error) {
      console.error('PUT /api/projects/:id/phases/reorder error:', error);
      res.status(500).json({ error: 'Failed to reorder project phases.' });
    }
  });

  app.patch('/api/phases/:phaseId', requireAuth, async (req: AuthRequest, res: Response) => {
    try {
      const phaseId = paramStr(req.params.phaseId);
      const isAdmin = req.dbUser!.role === 'ADMIN';
      const access = await assertPhaseAccess(
        phaseId,
        req.dbUser!.uid,
        isAdmin
      );
      if (access.status === 'not_found') {
        return res.status(404).json({ error: 'Phase not found.' });
      }
      if (access.status === 'forbidden') {
        return res.status(403).json({ error: 'Forbidden.' });
      }

      const body = req.body || {};
      const updated = await updatePhaseRecord(phaseId, {
        title: typeof body.title === 'string' ? body.title : undefined,
        description:
          typeof body.description === 'string' ? body.description : undefined,
        status: typeof body.status === 'string' ? body.status : undefined,
        orderIndex: Number.isFinite(Number(body.orderIndex))
          ? Number(body.orderIndex)
          : undefined,
        startDate:
          body.startDate === null || typeof body.startDate === 'string'
            ? body.startDate
            : undefined,
        endDate:
          body.endDate === null || typeof body.endDate === 'string'
            ? body.endDate
            : undefined,
      });

      res.json({ phase: updated });
    } catch (error) {
      console.error('PATCH /api/phases/:phaseId error:', error);
      res.status(500).json({ error: 'Failed to update phase.' });
    }
  });

  app.delete('/api/phases/:phaseId', requireAuth, async (req: AuthRequest, res: Response) => {
    try {
      const phaseId = paramStr(req.params.phaseId);
      const isAdmin = req.dbUser!.role === 'ADMIN';
      const access = await assertPhaseAccess(
        phaseId,
        req.dbUser!.uid,
        isAdmin
      );
      if (access.status === 'not_found') {
        return res.status(404).json({ error: 'Phase not found.' });
      }
      if (access.status === 'forbidden') {
        return res.status(403).json({ error: 'Forbidden.' });
      }
      await deletePhaseRecord(phaseId);
      res.json({ success: true });
    } catch (error) {
      console.error('DELETE /api/phases/:phaseId error:', error);
      res.status(500).json({ error: 'Failed to delete phase.' });
    }
  });

  app.post('/api/phases/:phaseId/files', requireAuth, async (req: AuthRequest, res: Response) => {
    try {
      const phaseId = paramStr(req.params.phaseId);
      const isAdmin = req.dbUser!.role === 'ADMIN';
      const access = await assertPhaseAccess(
        phaseId,
        req.dbUser!.uid,
        isAdmin
      );
      if (access.status === 'not_found') {
        return res.status(404).json({ error: 'Phase not found.' });
      }
      if (access.status === 'forbidden') {
        return res.status(403).json({ error: 'Forbidden.' });
      }

      const body = req.body || {};
      const name = String(body.name || '').trim();
      const url = String(body.url || '').trim();
      if (!name || !url) {
        return res.status(400).json({ error: 'File name and url are required.' });
      }

      const saved = await addProjectFileRecord({
        phaseId,
        name,
        url,
        fileType: String(body.fileType || 'document'),
        fileSize: Number(body.fileSize) || 0,
        uploadedBy: req.dbUser!.fullName,
      });

      res.status(201).json({ file: saved });
    } catch (error) {
      console.error('POST /api/phases/:phaseId/files error:', error);
      res.status(500).json({ error: 'Failed to attach file.' });
    }
  });

  // --- PROJECT SUMMARY DAILY DIGEST (REACT EMAIL + RESEND) ---

  app.get('/api/projects/:id/digest', requireAuth, async (req: AuthRequest, res: Response) => {
    try {
      const projectId = paramStr(req.params.id);
      const isAdmin = req.dbUser!.role === 'ADMIN';
      const access = await assertProjectAccess(projectId, req.dbUser!.uid, isAdmin);
      if (access === 'not_found') {
        return res.status(404).json({ error: 'Project not found.' });
      }
      if (access === 'forbidden') {
        return res.status(403).json({ error: 'Forbidden.' });
      }

      const digest = await buildProjectSummaryDigestData(projectId);
      if (!digest) {
        return res.status(404).json({ error: 'Project not found.' });
      }
      res.json(digest);
    } catch (error) {
      console.error('GET /api/projects/:id/digest error:', error);
      res.status(500).json({ error: 'Failed to load project summary digest.' });
    }
  });

  app.put('/api/projects/:id/digest', requireAuth, async (req: AuthRequest, res: Response) => {
    try {
      const projectId = paramStr(req.params.id);
      const isAdmin = req.dbUser!.role === 'ADMIN';
      const access = await assertProjectAccess(projectId, req.dbUser!.uid, isAdmin);
      if (access === 'not_found') {
        return res.status(404).json({ error: 'Project not found.' });
      }
      if (access === 'forbidden') {
        return res.status(403).json({ error: 'Forbidden.' });
      }

      const body = req.body || {};
      const enabled = typeof body.enabled === 'boolean' ? body.enabled : undefined;
      const sendHourUtc =
        body.sendHourUtc !== undefined ? Number(body.sendHourUtc) : undefined;
      if (
        sendHourUtc !== undefined &&
        (!Number.isInteger(sendHourUtc) || sendHourUtc < 0 || sendHourUtc > 23)
      ) {
        return res
          .status(400)
          .json({ error: 'sendHourUtc must be an integer between 0 and 23.' });
      }

      const rawEmails = Array.isArray(body.stakeholderEmails)
        ? body.stakeholderEmails
        : typeof body.stakeholderEmails === 'string'
        ? body.stakeholderEmails.split(',')
        : undefined;

      if (rawEmails) {
        for (const item of rawEmails) {
          const trimmed = String(item || '').trim();
          if (trimmed && !EMAIL_REGEX.test(trimmed)) {
            return res
              .status(400)
              .json({ error: `Invalid stakeholder email: ${trimmed}` });
          }
        }
      }

      await saveProjectDigestConfig(projectId, {
        enabled,
        sendHourUtc,
        stakeholderEmails: rawEmails ? sanitizeEmailList(rawEmails) : undefined,
      });

      const refreshed = await buildProjectSummaryDigestData(projectId);
      res.json(refreshed);
    } catch (error) {
      console.error('PUT /api/projects/:id/digest error:', error);
      res.status(500).json({ error: 'Failed to update digest settings.' });
    }
  });

  app.post('/api/projects/:id/digest/send', requireAuth, async (req: AuthRequest, res: Response) => {
    try {
      const projectId = paramStr(req.params.id);
      const isAdmin = req.dbUser!.role === 'ADMIN';
      const access = await assertProjectAccess(projectId, req.dbUser!.uid, isAdmin);
      if (access === 'not_found') {
        return res.status(404).json({ error: 'Project not found.' });
      }
      if (access === 'forbidden') {
        return res.status(403).json({ error: 'Forbidden.' });
      }

      const requestedRecipients = Array.isArray(req.body?.recipients)
        ? sanitizeEmailList(req.body.recipients)
        : undefined;

      // Restrict custom arbitrary recipients to Admin; clients send only to saved stakeholders or themselves
      const recipientsOverride = isAdmin
        ? requestedRecipients
        : requestedRecipients?.filter(
            (email) => email === req.dbUser!.email.trim().toLowerCase()
          );

      const result = await sendProjectSummaryDigest(projectId, {
        recipientsOverride:
          recipientsOverride && recipientsOverride.length > 0
            ? recipientsOverride
            : undefined,
      });

      res.json(result);
    } catch (error: any) {
      console.error('POST /api/projects/:id/digest/send error:', error);
      res.status(500).json({
        error: error?.message || 'Failed to send project summary digest.',
      });
    }
  });

  app.post('/api/digests/run-daily', requireAuth, async (req: AuthRequest, res: Response) => {
    try {
      if (req.dbUser!.role !== 'ADMIN') {
        return res.status(403).json({ error: 'Forbidden: Admin access required.' });
      }
      const outcome = await runScheduledDailyProjectDigests();
      res.json(outcome);
    } catch (error) {
      console.error('POST /api/digests/run-daily error:', error);
      res.status(500).json({ error: 'Failed to execute daily digests.' });
    }
  });

  // --- CONFINED FILE UPLOADS ---

  app.post('/api/uploads', requireAuth, async (req: AuthRequest, res: Response) => {
    try {
      const body = req.body || {};
      const originalName = path.basename(String(body.fileName || 'upload.bin'));
      const base64Raw = String(body.contentBase64 || '');
      if (!base64Raw) {
        return res.status(400).json({ error: 'Missing file payload.' });
      }

      const ext = originalName.split('.').pop()?.toLowerCase() || '';
      if (!ALLOWED_UPLOAD_EXTENSIONS.has(ext)) {
        return res.status(400).json({ error: 'File type is not allowed.' });
      }

      const cleanedBase64 = base64Raw.includes(',')
        ? base64Raw.split(',').pop() || ''
        : base64Raw;
      const buffer = Buffer.from(cleanedBase64, 'base64');
      if (buffer.length === 0 || buffer.length > MAX_UPLOAD_BYTES) {
        return res
          .status(400)
          .json({ error: 'File size exceeds 10MB limit or is empty.' });
      }

      const storedFilename = `${crypto.randomUUID()}.${ext}`;
      const destination = getSafeUploadPath(storedFilename);
      if (!destination) {
        return res.status(400).json({ error: 'Invalid upload path.' });
      }

      await fs.writeFile(destination, buffer);

      let fileType = 'document';
      if (['png', 'jpg', 'jpeg', 'webp'].includes(ext)) fileType = 'image';
      else if (ext === 'pdf') fileType = 'pdf';
      else if (ext === 'csv') fileType = 'spreadsheet';
      else if (ext === 'zip') fileType = 'zip';

      res.status(201).json({
        url: `/uploads/${storedFilename}`,
        name: originalName,
        fileType,
        fileSize: buffer.length,
      });
    } catch (error) {
      console.error('POST /api/uploads error:', error);
      res.status(500).json({ error: 'Failed to upload file.' });
    }
  });

  app.get('/uploads/:filename', async (req: Request, res: Response) => {
    try {
      const safePath = getSafeUploadPath(paramStr(req.params.filename));
      if (!safePath) {
        return res.status(400).json({ error: 'Invalid filename.' });
      }
      await fs.access(safePath);
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.sendFile(safePath);
    } catch {
      res.status(404).json({ error: 'File not found.' });
    }
  });

  // --- INVOICES & PAYMENT METHODS ---

  app.get('/api/invoices', requireAuth, async (req: AuthRequest, res: Response) => {
    try {
      const isAdmin = req.dbUser!.role === 'ADMIN';
      const items = await listInvoicesForUser(req.dbUser!.uid, isAdmin);
      res.json({ invoices: items });
    } catch (error) {
      console.error('GET /api/invoices error:', error);
      res.status(500).json({ error: 'Failed to load invoices.' });
    }
  });

  app.post('/api/invoices/:id/pay', requireAuth, async (req: AuthRequest, res: Response) => {
    try {
      const isAdmin = req.dbUser!.role === 'ADMIN';
      const result = await markInvoicePaidRecord(
        paramStr(req.params.id),
        req.dbUser!.uid,
        isAdmin
      );
      if ('notFound' in result) {
        return res.status(404).json({ error: 'Invoice not found.' });
      }
      if ('forbidden' in result) {
        return res.status(403).json({ error: 'Forbidden.' });
      }
      res.json({ success: true });
    } catch (error) {
      console.error('POST /api/invoices/:id/pay error:', error);
      res.status(500).json({ error: 'Failed to mark invoice as paid.' });
    }
  });

  app.get('/api/payment-methods', requireAuth, async (req: AuthRequest, res: Response) => {
    try {
      const items = await listPaymentMethodsForUser(req.dbUser!.uid);
      res.json({ paymentMethods: items });
    } catch (error) {
      console.error('GET /api/payment-methods error:', error);
      res.status(500).json({ error: 'Failed to load payment methods.' });
    }
  });

  app.post('/api/payment-methods', requireAuth, async (req: AuthRequest, res: Response) => {
    try {
      const body = req.body || {};
      const last4 = String(body.last4 || '').replace(/\D/g, '').slice(-4);
      const brand = String(body.brand || 'VISA').trim().slice(0, 32);
      const expiry = String(body.expiry || 'N/A').trim();
      const validExpiry = expiry === 'N/A' || /^\d{2}\/\d{2,4}$/.test(expiry);
      if (last4.length !== 4 || !validExpiry) {
        return res
          .status(400)
          .json({ error: 'Valid last 4 digits and expiry (MM/YY or N/A) are required.' });
      }

      const created = await createPaymentMethodRecord({
        userUid: req.dbUser!.uid,
        last4,
        brand,
        expiry,
        isDefault: Boolean(body.isDefault),
      });
      res.status(201).json({ paymentMethod: created });
    } catch (error) {
      console.error('POST /api/payment-methods error:', error);
      res.status(500).json({ error: 'Failed to save payment method.' });
    }
  });

  // --- DIRECT MESSAGING CHATS ---

  app.get('/api/chats', requireAuth, async (req: AuthRequest, res: Response) => {
    try {
      const sessions = await listUserChats(req.dbUser!.uid);
      res.json({ sessions });
    } catch (error) {
      console.error('GET /api/chats error:', error);
      res.status(500).json({ error: 'Failed to load chats.' });
    }
  });

  app.post('/api/chats/support', requireAuth, async (req: AuthRequest, res: Response) => {
    try {
      const roomId = await startSupportChatForUser(req.dbUser!.uid);
      res.json({ roomId });
    } catch (error) {
      console.error('POST /api/chats/support error:', error);
      res.status(500).json({ error: 'Failed to start support chat.' });
    }
  });

  app.post('/api/chats/:roomId/read', requireAuth, async (req: AuthRequest, res: Response) => {
    try {
      await markChatRoomRead(paramStr(req.params.roomId), req.dbUser!.uid);
      res.json({ success: true });
    } catch (error) {
      console.error('POST /api/chats/:roomId/read error:', error);
      res.status(500).json({ error: 'Failed to mark room as read.' });
    }
  });

  app.post('/api/chats/:roomId/messages', requireAuth, async (req: AuthRequest, res: Response) => {
    try {
      const body = req.body || {};
      const content = String(body.content || '').trim();
      const fileUrl = body.fileUrl ? String(body.fileUrl).trim() : null;
      const messageType = String(body.messageType || 'text').trim();
      if (!content && !fileUrl) {
        return res.status(400).json({ error: 'Message content or file is required.' });
      }
      const created = await sendChatMessageRecord({
        roomId: paramStr(req.params.roomId),
        userUid: req.dbUser!.uid,
        content,
        fileUrl,
        messageType,
      });
      res.status(201).json({ message: created });
    } catch (error: any) {
      if (String(error?.message || '').includes('Forbidden')) {
        return res.status(403).json({ error: 'Forbidden.' });
      }
      console.error('POST /api/chats/:roomId/messages error:', error);
      res.status(500).json({ error: 'Failed to send message.' });
    }
  });

  // --- SEED SAMPLE DATA FOR CURRENT USER ---

  app.post('/api/seed-sample', requireAuth, async (req: AuthRequest, res: Response) => {
    try {
      await seedSampleProjects(req.dbUser!.uid, req.dbUser!.fullName);
      res.json({ success: true });
    } catch (error) {
      console.error('POST /api/seed-sample error:', error);
      res.status(500).json({ error: 'Failed to generate sample data.' });
    }
  });

  // --- SERVER-SIDE GEMINI MULTI-TURN CHATBOT ---

  app.post('/api/ai/chat', optionalAuth, async (req: AuthRequest, res: Response) => {
    try {
      const apiKey = process.env.GEMINI_API_KEY?.trim();
      if (!apiKey) {
        return res.status(503).json({
          error:
            'AI Assistant is not yet configured on the server. Set GEMINI_API_KEY in the server environment to enable live Gemini responses.',
        });
      }

      const body = req.body || {};
      const message = String(body.message || '').trim();
      if (!message) {
        return res.status(400).json({ error: 'Message is required.' });
      }

      const requestedModel = String(body.model || 'gemini-3.1-flash-lite').trim();
      const model = ALLOWED_GEMINI_MODELS.has(requestedModel)
        ? requestedModel
        : 'gemini-3.1-flash-lite';

      const roleMode = String(body.role || 'assistant').trim();
      const rawHistory = Array.isArray(body.history) ? body.history : [];
      const history = rawHistory
        .slice(-20)
        .filter(
          (item: any) =>
            item &&
            (item.role === 'user' || item.role === 'model') &&
            typeof item.text === 'string' &&
            item.text.trim().length > 0
        )
        .map((item: any) => ({
          role: item.role as 'user' | 'model',
          parts: [{ text: item.text.trim().slice(0, 4000) }],
        }));

      let userContextSummary =
        'Guest visitor exploring Bonniface AI & Data Science services, bookings, and technical capabilities.';

      if (req.dbUser) {
        const isAdmin = req.dbUser.role === 'ADMIN';
        const [userProjects, userInvoices] = await Promise.all([
          listProjectsForUser(req.dbUser.uid, isAdmin),
          listInvoicesForUser(req.dbUser.uid, isAdmin),
        ]);
        const projectSummary =
          userProjects.length > 0
            ? userProjects
                .slice(0, 10)
                .map(
                  (p) =>
                    `- ${p.title} (${p.status}, $${p.budget.toLocaleString()} USD, due ${p.deadline})`
                )
                .join('\n')
            : 'No active projects yet.';
        const invoiceSummary =
          userInvoices.length > 0
            ? userInvoices
                .slice(0, 10)
                .map(
                  (inv) =>
                    `- Invoice ${inv.id}: $${inv.amount.toLocaleString()} USD (${inv.status}, ${inv.date})`
                )
                .join('\n')
            : 'No invoices yet.';

        userContextSummary = `Authenticated User: ${req.dbUser.fullName} (${req.dbUser.role})\nProjects:\n${projectSummary}\nInvoices:\n${invoiceSummary}`;
      }

      const roleFocus =
        roleMode === 'strategist'
          ? 'Focus on AI architecture, RAG pipelines, project scoping, budgets, and timelines.'
          : roleMode === 'analyst'
          ? 'Focus on data science, ML evaluation metrics, BI dashboards, and statistical clarity.'
          : 'Be warm, concise, and practical across projects, bookings, billing, and integrations.';

      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
      });

      const systemInstruction = `You are the Bonniface Portal Assistant. Help clients and prospects with AI engineering, data science, creative web development, strategy call bookings, project statuses, and invoices.
${roleFocus}
Always format currency in USD and keep answers clear, accurate, and concise. Do not invent project statuses not present in the context below.

Direct Contact & Accepted Payment Channels:
- Email: kalongboniface97@gmail.com
- Phone / WhatsApp: +233506162161
- MTN Mobile Money (MoMo): 0531514705
- Telecel Cash (MoMo): 0506162161
- Consolidated Bank Ghana (CBG): Account 0909862600001
- Binance Pay ID: 38912926

Context:
${userContextSummary}`;

      let responseText: string | undefined;
      let lastError: any;

      // Bounded retry with exponential backoff for transient free-tier capacity spikes
      for (let attempt = 0; attempt < 2; attempt++) {
        try {
          const chat = ai.chats.create({
            model,
            history,
            config: { systemInstruction },
          });
          const response = await chat.sendMessage({ message });
          responseText = response.text;
          break;
        } catch (err: any) {
          lastError = err;
          const status = err?.status || err?.code;
          if (attempt === 0 && (status === 503 || String(err?.message || '').includes('UNAVAILABLE'))) {
            await new Promise((r) => setTimeout(r, 600));
            continue;
          }
          throw err;
        }
      }

      if (!responseText && lastError) {
        throw lastError;
      }

      const reply = responseText || "I'm sorry, I couldn't generate a response.";
      res.json({ reply, model });
    } catch (error: any) {
      console.error('POST /api/ai/chat error:', error);
      res.status(502).json({
        error:
          'The AI assistant is momentarily busy on the free tier. Please try again in a moment or switch to Flash Lite.',
      });
    }
  });

  // --- VITE DEV MIDDLEWARE OR PRODUCTION STATIC ASSETS ---
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(ROOT_DIR, 'dist');
    app.use(express.static(distDir));
    app.use((_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Bonniface Portal server listening on http://0.0.0.0:${PORT}`);
  });

  // Periodic daily project summary digest scheduler (every 15 minutes when email provider is configured)
  const DIGEST_CHECK_INTERVAL_MS = 15 * 60 * 1000;
  setInterval(() => {
    if (
      process.env.RESEND_API_KEY?.trim() ||
      process.env.BREVO_API_KEY?.trim() ||
      process.env.SENDGRID_API_KEY?.trim()
    ) {
      runScheduledDailyProjectDigests().catch((err) => {
        console.warn('Background daily digest scheduler warning:', err);
      });
    }
  }, DIGEST_CHECK_INTERVAL_MS);
}

startServer().catch((err) => {
  console.error('Fatal server startup error:', err);
  process.exit(1);
});
