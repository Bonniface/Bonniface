import crypto from 'node:crypto';
import type React from 'react';
import { and, count, eq, gte, lt } from 'drizzle-orm';
import { Resend } from 'resend';
import { db } from '../db/index.ts';
import { emailLogs } from '../db/schema.ts';
import {
  renderAdminBookingAlertEmail,
  renderBookingConfirmationEmail,
} from '../emails/EmailTemplates.tsx';

export const RESEND_FREE_DAILY_CAP = 100;
export const RESEND_FREE_MONTHLY_CAP = 3000;
export const RESEND_MAX_CUSTOM_DOMAINS = 3;
export const RESEND_RETENTION_DAYS = 30;
export const RESEND_WEBHOOK_TOLERANCE_SECONDS = 300; // 5 minutes

export interface NotificationResult {
  emailSent: boolean;
  smsSent: boolean;
  provider: string;
  channelsSummary: string;
}

const VALID_WEBHOOK_STATUSES: Record<string, string> = {
  'email.sent': 'sent',
  'email.delivered': 'delivered',
  'email.delivery_delayed': 'delivery_delayed',
  'email.bounced': 'bounced',
  'email.complained': 'complained',
  'email.opened': 'opened',
  'email.clicked': 'clicked',
};

function getUtcDayStart(now = new Date()): Date {
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
}

function getUtcMonthStart(now = new Date()): Date {
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
}

function getRetentionCutoff(now = new Date()): Date {
  return new Date(now.getTime() - RESEND_RETENTION_DAYS * 24 * 60 * 60 * 1000);
}

async function pruneExpiredEmailLogs(): Promise<void> {
  try {
    await db
      .delete(emailLogs)
      .where(lt(emailLogs.createdAt, getRetentionCutoff()));
  } catch (err) {
    console.warn('Non-fatal email log retention prune error:', err);
  }
}

export async function getResendUsageCounts(): Promise<{
  dailyUsed: number;
  monthlyUsed: number;
}> {
  try {
    const now = new Date();
    const dayStart = getUtcDayStart(now);
    const monthStart = getUtcMonthStart(now);

    const [dailyRows, monthlyRows] = await Promise.all([
      db
        .select({ total: count() })
        .from(emailLogs)
        .where(
          and(
            eq(emailLogs.provider, 'Resend'),
            gte(emailLogs.createdAt, dayStart)
          )
        ),
      db
        .select({ total: count() })
        .from(emailLogs)
        .where(
          and(
            eq(emailLogs.provider, 'Resend'),
            gte(emailLogs.createdAt, monthStart)
          )
        ),
    ]);

    return {
      dailyUsed: Number(dailyRows[0]?.total ?? 0),
      monthlyUsed: Number(monthlyRows[0]?.total ?? 0),
    };
  } catch (err) {
    console.warn('Unable to query Resend usage counts, proceeding safely:', err);
    return { dailyUsed: 0, monthlyUsed: 0 };
  }
}

function resolveSenderEmail(): string {
  const configured =
    process.env.EMAIL_FROM?.trim() ||
    process.env.SENDGRID_FROM_EMAIL?.trim() ||
    '';

  if (configured) {
    // Support up to 3 custom verified domains if comma-separated
    const candidates = configured
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, RESEND_MAX_CUSTOM_DOMAINS);
    if (candidates.length > 0) return candidates[0];
  }

  return 'Bonniface Portal <onboarding@resend.dev>';
}

export async function sendEmailNotification(params: {
  to: string;
  subject: string;
  text: string;
  html?: string;
  react?: React.ReactElement;
  replyTo?: string;
  templateName?: string;
}): Promise<{ sent: boolean; provider: string; emailId?: string }> {
  if (!params.to) {
    return { sent: false, provider: 'none' };
  }

  const resendKey = process.env.RESEND_API_KEY?.trim();
  const emailFrom = resolveSenderEmail();
  const replyTo =
    params.replyTo ||
    process.env.ADMIN_NOTIFICATION_EMAIL?.trim() ||
    'kalongboniface97@gmail.com';

  // 1. Resend Free Plan (3,000/month, 100/day cap, React Email + plain text)
  if (resendKey) {
    const usage = await getResendUsageCounts();
    if (
      usage.dailyUsed < RESEND_FREE_DAILY_CAP &&
      usage.monthlyUsed < RESEND_FREE_MONTHLY_CAP
    ) {
      try {
        const resend = new Resend(resendKey);
        const { data, error } = params.react
          ? await resend.emails.send({
              from: emailFrom,
              to: [params.to],
              replyTo,
              subject: params.subject,
              text: params.text,
              react: params.react,
            })
          : await resend.emails.send({
              from: emailFrom,
              to: [params.to],
              replyTo,
              subject: params.subject,
              text: params.text,
              ...(params.html ? { html: params.html } : {}),
            });

        if (!error && data?.id) {
          await pruneExpiredEmailLogs();
          try {
            await db.insert(emailLogs).values({
              resendEmailId: data.id,
              provider: 'Resend',
              senderEmail: emailFrom,
              recipientEmail: params.to,
              subject: params.subject.slice(0, 240),
              templateName: params.templateName || 'generic',
              status: 'sent',
              lastEvent: 'email.sent',
            });
          } catch (logErr) {
            console.warn('Non-fatal email log insert warning:', logErr);
          }
          return {
            sent: true,
            provider: 'Resend Free Tier',
            emailId: data.id,
          };
        }

        if (error) {
          console.error('Resend API error:', error);
        }
      } catch (error) {
        console.error('Resend email notification error:', error);
      }
    } else {
      console.warn(
        `Resend free-plan cap reached (daily ${usage.dailyUsed}/${RESEND_FREE_DAILY_CAP}, monthly ${usage.monthlyUsed}/${RESEND_FREE_MONTHLY_CAP}); trying fallback provider.`
      );
    }
  }

  // 2. Brevo Free Tier fallback (300 emails/day free)
  const brevoKey = process.env.BREVO_API_KEY?.trim();
  const brevoSenderEmail =
    process.env.EMAIL_FROM?.trim() || process.env.ADMIN_NOTIFICATION_EMAIL?.trim();
  if (brevoKey && brevoSenderEmail) {
    try {
      const res = await fetch('https://api.brevo.com/v3/smtp/email', {
        method: 'POST',
        headers: {
          'api-key': brevoKey,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          sender: { name: 'Bonniface Portal', email: brevoSenderEmail },
          to: [{ email: params.to }],
          subject: params.subject,
          textContent: params.text,
          ...(params.html ? { htmlContent: params.html } : {}),
        }),
      });
      if (res.ok) return { sent: true, provider: 'Brevo Free Tier' };
    } catch (error) {
      console.error('Brevo email notification error:', error);
    }
  }

  // 3. Optional SendGrid fallback if configured
  const sendgridKey = process.env.SENDGRID_API_KEY?.trim();
  const sendgridFrom = process.env.SENDGRID_FROM_EMAIL?.trim();
  if (sendgridKey && sendgridFrom) {
    try {
      const res = await fetch('https://api.sendgrid.com/v3/mail/send', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${sendgridKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          personalizations: [{ to: [{ email: params.to }] }],
          from: { email: sendgridFrom, name: 'Bonniface Portal' },
          subject: params.subject,
          content: [
            { type: 'text/plain', value: params.text },
            ...(params.html ? [{ type: 'text/html', value: params.html }] : []),
          ],
        }),
      });
      if (res.ok) return { sent: true, provider: 'Email' };
    } catch (error) {
      console.error('SendGrid email notification error:', error);
    }
  }

  return { sent: false, provider: 'in-app' };
}

export function verifyResendWebhookSignature(params: {
  rawBody: string;
  svixId: string | undefined;
  svixTimestamp: string | undefined;
  svixSignature: string | undefined;
  secret: string;
}): boolean {
  const { rawBody, svixId, svixTimestamp, svixSignature, secret } = params;
  if (!svixId || !svixTimestamp || !svixSignature || !secret) {
    return false;
  }

  const tsSeconds = Number.parseInt(svixTimestamp, 10);
  if (!Number.isFinite(tsSeconds)) return false;
  const nowSeconds = Math.floor(Date.now() / 1000);
  if (Math.abs(nowSeconds - tsSeconds) > RESEND_WEBHOOK_TOLERANCE_SECONDS) {
    return false;
  }

  const cleanSecret = secret.startsWith('whsec_') ? secret.slice(6) : secret;
  let secretBytes: Buffer;
  try {
    secretBytes = Buffer.from(cleanSecret, 'base64');
  } catch {
    return false;
  }
  if (secretBytes.length === 0) return false;

  const signedPayload = `${svixId}.${svixTimestamp}.${rawBody}`;
  const expectedSig = crypto
    .createHmac('sha256', secretBytes)
    .update(signedPayload)
    .digest('base64');
  const expectedBuf = Buffer.from(expectedSig, 'utf8');

  const signatures = svixSignature.split(' ').map((part) => part.trim());
  for (const part of signatures) {
    const [version, sigValue] = part.split(',');
    if (version !== 'v1' || !sigValue) continue;
    const candidateBuf = Buffer.from(sigValue, 'utf8');
    if (
      candidateBuf.length === expectedBuf.length &&
      crypto.timingSafeEqual(candidateBuf, expectedBuf)
    ) {
      return true;
    }
  }

  return false;
}

export async function processResendWebhookEvent(payload: {
  type?: string;
  data?: {
    email_id?: string;
    to?: string[];
    subject?: string;
  };
}): Promise<{ processed: boolean; status?: string }> {
  const eventType = typeof payload?.type === 'string' ? payload.type : '';
  const mappedStatus = VALID_WEBHOOK_STATUSES[eventType];
  const emailId =
    typeof payload?.data?.email_id === 'string' ? payload.data.email_id.trim() : '';

  if (!mappedStatus || !emailId) {
    return { processed: false };
  }

  await pruneExpiredEmailLogs();

  await db
    .update(emailLogs)
    .set({
      status: mappedStatus,
      lastEvent: eventType,
      updatedAt: new Date(),
    })
    .where(eq(emailLogs.resendEmailId, emailId));

  return { processed: true, status: mappedStatus };
}

export async function sendSmsNotification(params: {
  to: string;
  body: string;
}): Promise<boolean> {
  if (!params.to) return false;

  // 1. Optional Textbelt free tier (key='textbelt' grants 1 free SMS/day)
  const textbeltKey = process.env.TEXTBELT_API_KEY?.trim();
  if (textbeltKey) {
    try {
      const res = await fetch('https://textbelt.com/text', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          phone: params.to,
          message: params.body,
          key: textbeltKey,
        }),
      });
      const data = (await res.json()) as { success?: boolean };
      if (res.ok && data?.success) return true;
    } catch (error) {
      console.error('Textbelt SMS notification error:', error);
    }
  }

  // 2. Optional Twilio fallback if configured
  const accountSid = process.env.TWILIO_ACCOUNT_SID?.trim();
  const authToken = process.env.TWILIO_AUTH_TOKEN?.trim();
  const fromNumber = process.env.TWILIO_FROM_NUMBER?.trim();
  if (!accountSid || !authToken || !fromNumber) {
    return false;
  }

  try {
    const credentials = Buffer.from(`${accountSid}:${authToken}`).toString(
      'base64'
    );
    const formData = new URLSearchParams({
      To: params.to,
      From: fromNumber,
      Body: params.body,
    });

    const res = await fetch(
      `https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(
        accountSid
      )}/Messages.json`,
      {
        method: 'POST',
        headers: {
          Authorization: `Basic ${credentials}`,
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: formData.toString(),
      }
    );
    return res.ok;
  } catch (error) {
    console.error('Twilio SMS notification error:', error);
    return false;
  }
}

export async function dispatchBookingConfirmations(params: {
  clientName: string;
  clientEmail: string;
  clientPhone?: string | null;
  bookingDate: string;
  bookingTime: string;
  serviceType: string;
  notes?: string | null;
}): Promise<NotificationResult> {
  const subject = `Booking Confirmed: ${params.serviceType} on ${params.bookingDate}`;
  const clientEmailTemplate = renderBookingConfirmationEmail({
    clientName: params.clientName,
    bookingDate: params.bookingDate,
    bookingTime: params.bookingTime,
    serviceType: params.serviceType,
  });

  const [emailOutcome, smsSent] = await Promise.all([
    sendEmailNotification({
      to: params.clientEmail,
      subject,
      text: clientEmailTemplate.text,
      html: clientEmailTemplate.html,
      templateName: 'booking_confirmation',
    }),
    params.clientPhone
      ? sendSmsNotification({
          to: params.clientPhone,
          body: `Bonniface: Your ${params.serviceType} is confirmed for ${params.bookingDate} at ${params.bookingTime}.`,
        })
      : Promise.resolve(false),
  ]);

  const adminEmail =
    process.env.ADMIN_NOTIFICATION_EMAIL?.trim() || 'kalongboniface97@gmail.com';
  if (adminEmail) {
    const adminTemplate = renderAdminBookingAlertEmail({
      clientName: params.clientName,
      clientEmail: params.clientEmail,
      clientPhone: params.clientPhone,
      bookingDate: params.bookingDate,
      bookingTime: params.bookingTime,
      serviceType: params.serviceType,
      notes: params.notes,
    });

    await sendEmailNotification({
      to: adminEmail,
      subject: `New Booking: ${params.clientName} (${params.bookingDate} ${params.bookingTime})`,
      text: adminTemplate.text,
      html: adminTemplate.html,
      replyTo: params.clientEmail,
      templateName: 'admin_booking_alert',
    });
  }

  const delivered: string[] = [];
  if (emailOutcome.sent) delivered.push('Email');
  if (smsSent) delivered.push('SMS');

  return {
    emailSent: emailOutcome.sent,
    smsSent,
    provider: emailOutcome.provider,
    channelsSummary:
      delivered.length > 0
        ? `Confirmed (${delivered.join(' + ')} sent)`
        : 'Confirmed (Saved + Calendar Invite Ready)',
  };
}
