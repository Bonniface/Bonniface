import { and, asc, desc, eq, inArray } from 'drizzle-orm';
import { db } from '../db/index.ts';
import {
  chatMessages,
  emailLogs,
  invoices,
  projectDigestConfigs,
  projectFiles,
  projectPhases,
  projects,
  roomMembers,
  users,
} from '../db/schema.ts';
import {
  DigestActivityItem,
  DigestPendingInvoice,
  DigestPendingTask,
  ProjectSummaryDigestPayload,
  renderProjectSummaryEmail,
} from '../emails/ProjectSummaryEmail.tsx';
import { sendEmailNotification } from './notifications.ts';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAX_STAKEHOLDERS = 15;
const ONE_DAY_MS = 24 * 60 * 60 * 1000;

export interface ProjectDigestConfigDTO {
  projectId: string;
  enabled: boolean;
  stakeholderEmails: string[];
  sendHourUtc: number;
  lastSentDate: string | null;
  lastSentAt: string | null;
}

export interface DigestDeliveryRecord {
  id: number;
  recipientEmail: string;
  subject: string;
  provider: string;
  status: string;
  createdAt: string;
}

export function sanitizeEmailList(raw: unknown): string[] {
  const list = Array.isArray(raw)
    ? raw
    : typeof raw === 'string'
    ? raw.split(',')
    : [];

  const unique = new Set<string>();
  for (const item of list) {
    if (typeof item !== 'string') continue;
    const normalized = item.trim().toLowerCase();
    if (normalized && EMAIL_REGEX.test(normalized)) {
      unique.add(normalized);
      if (unique.size >= MAX_STAKEHOLDERS) break;
    }
  }
  return Array.from(unique);
}

function formatShortTimestamp(date: Date | null | undefined): string {
  if (!date) return 'Recently';
  return date.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    timeZone: 'UTC',
  }) + ' UTC';
}

function getTodayUtcDate(now = new Date()): string {
  return now.toISOString().split('T')[0];
}

function getPortalBaseUrl(): string {
  const configured =
    process.env.APP_URL?.trim() ||
    process.env.VITE_APP_URL?.trim() ||
    'https://bonniface.dev';
  try {
    const parsed = new URL(configured);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString().replace(/\/$/, '');
    }
  } catch {
    // fallback
  }
  return 'https://bonniface.dev';
}

export async function buildProjectSummaryDigestData(projectId: string): Promise<{
  config: ProjectDigestConfigDTO;
  resolvedStakeholders: string[];
  summary: ProjectSummaryDigestPayload;
  recentDeliveries: DigestDeliveryRecord[];
} | null> {
  const [projectRow] = await db
    .select()
    .from(projects)
    .where(eq(projects.id, projectId))
    .limit(1);

  if (!projectRow) return null;

  const [ownerRow] = await db
    .select()
    .from(users)
    .where(eq(users.uid, projectRow.userUid))
    .limit(1);

  const [configRow] = await db
    .select()
    .from(projectDigestConfigs)
    .where(eq(projectDigestConfigs.projectId, projectId))
    .limit(1);

  const phases = await db
    .select()
    .from(projectPhases)
    .where(eq(projectPhases.projectId, projectId))
    .orderBy(asc(projectPhases.orderIndex), asc(projectPhases.createdAt));

  const files = await db
    .select()
    .from(projectFiles)
    .where(eq(projectFiles.projectId, projectId))
    .orderBy(desc(projectFiles.createdAt));

  const projectInvoices = await db
    .select()
    .from(invoices)
    .where(eq(invoices.projectId, projectId))
    .orderBy(desc(invoices.createdAt));

  // Fetch recent chat messages in rooms shared with the project owner
  const ownerRooms = await db
    .select({ roomId: roomMembers.roomId })
    .from(roomMembers)
    .where(eq(roomMembers.userUid, projectRow.userUid));

  const roomIds = ownerRooms.map((r) => r.roomId);
  const recentRoomMsgs =
    roomIds.length > 0
      ? await db
          .select()
          .from(chatMessages)
          .where(inArray(chatMessages.roomId, roomIds))
          .orderBy(desc(chatMessages.createdAt))
          .limit(20)
      : [];

  const msgSenderUids = Array.from(new Set(recentRoomMsgs.map((m) => m.userUid)));
  const senderRows =
    msgSenderUids.length > 0
      ? await db.select().from(users).where(inArray(users.uid, msgSenderUids))
      : [];
  const senderMap = new Map(senderRows.map((u) => [u.uid, u.fullName]));

  const phaseMap = new Map(phases.map((p) => [p.id, p.title]));
  const cutoffMs = Date.now() - ONE_DAY_MS;

  const candidateEvents: Array<DigestActivityItem & { sortMs: number }> = [];

  for (const file of files) {
    const createdMs = file.createdAt ? file.createdAt.getTime() : 0;
    const phaseName = phaseMap.get(file.phaseId) || 'Project Phase';
    candidateEvents.push({
      id: `file-${file.id}`,
      category: 'upload',
      title: `Uploaded ${file.name}`,
      detail: `Deliverable attached to "${phaseName}"`,
      actor: file.uploadedBy || projectRow.clientName,
      timestampLabel: formatShortTimestamp(file.createdAt),
      sortMs: createdMs,
    });
  }

  for (const msg of recentRoomMsgs) {
    const createdMs = msg.createdAt ? msg.createdAt.getTime() : 0;
    const senderName = senderMap.get(msg.userUid) || projectRow.clientName;
    candidateEvents.push({
      id: `msg-${msg.id}`,
      category: 'message',
      title: `Message from ${senderName}`,
      detail: msg.content?.trim() || 'Shared an attachment in portal chat',
      actor: senderName,
      timestampLabel: formatShortTimestamp(msg.createdAt),
      sortMs: createdMs,
    });
  }

  for (const ph of phases) {
    const createdMs = ph.createdAt ? ph.createdAt.getTime() : 0;
    if (ph.status === 'Completed' || ph.status === 'In Progress') {
      candidateEvents.push({
        id: `phase-${ph.id}`,
        category: 'update',
        title:
          ph.status === 'Completed'
            ? `Milestone completed: ${ph.title}`
            : `Active milestone: ${ph.title}`,
        detail: ph.description || `Phase is currently marked as ${ph.status}.`,
        actor: 'Bonniface Studio',
        timestampLabel: formatShortTimestamp(ph.createdAt || projectRow.updatedAt),
        sortMs: Math.max(createdMs, projectRow.updatedAt?.getTime() || 0),
      });
    }
  }

  candidateEvents.sort((a, b) => b.sortMs - a.sortMs);

  const within24h = candidateEvents.filter((e) => e.sortMs >= cutoffMs);
  const selectedEvents =
    within24h.length > 0 ? within24h.slice(0, 8) : candidateEvents.slice(0, 5);
  const windowLabel =
    within24h.length > 0
      ? 'Updates recorded over the last 24 hours'
      : 'Latest milestone, deliverable, and communication activity';

  const completedPhasesCount = phases.filter((p) => p.status === 'Completed').length;
  const totalPhasesCount = phases.length;
  const progressPercent =
    totalPhasesCount > 0
      ? Math.round((completedPhasesCount / totalPhasesCount) * 100)
      : projectRow.status === 'Completed'
      ? 100
      : 0;

  const pendingTasks: DigestPendingTask[] = phases
    .filter((p) => p.status !== 'Completed')
    .map((p) => ({
      id: p.id,
      title: p.title,
      description: p.description,
      status: p.status === 'In Progress' ? 'In Progress' : 'Pending',
      dueDate: p.endDate || undefined,
    }));

  const pendingInvoices: DigestPendingInvoice[] = projectInvoices
    .filter((inv) => inv.status !== 'Paid')
    .map((inv) => ({
      id: inv.id,
      amount: inv.amount,
      status: inv.status,
      dueDate: inv.dueDate,
    }));

  // Resolve stakeholders
  const customEmails = sanitizeEmailList(configRow?.stakeholderEmails || '');
  const resolvedSet = new Set<string>(customEmails);

  if (ownerRow?.email && EMAIL_REGEX.test(ownerRow.email) && ownerRow.dailyDigestOptIn !== false) {
    resolvedSet.add(ownerRow.email.trim().toLowerCase());
  }

  const adminEmail = (
    process.env.ADMIN_NOTIFICATION_EMAIL?.trim() || 'kalongboniface97@gmail.com'
  ).toLowerCase();
  if (EMAIL_REGEX.test(adminEmail)) {
    resolvedSet.add(adminEmail);
  }

  const recentLogs = await db
    .select()
    .from(emailLogs)
    .where(eq(emailLogs.templateName, 'project_summary_digest'))
    .orderBy(desc(emailLogs.createdAt))
    .limit(20);

  const projectDeliveries: DigestDeliveryRecord[] = recentLogs
    .filter((log) => log.subject.includes(projectRow.title))
    .slice(0, 5)
    .map((log) => ({
      id: log.id,
      recipientEmail: log.recipientEmail,
      subject: log.subject,
      provider: log.provider,
      status: log.status,
      createdAt: log.createdAt ? log.createdAt.toISOString() : new Date().toISOString(),
    }));

  const now = new Date();
  const digestDateLabel = now.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  });

  const config: ProjectDigestConfigDTO = {
    projectId: projectRow.id,
    enabled: configRow ? configRow.enabled : true,
    stakeholderEmails: customEmails,
    sendHourUtc: configRow ? configRow.sendHourUtc : 8,
    lastSentDate: configRow?.lastSentDate || null,
    lastSentAt: configRow?.lastSentAt ? configRow.lastSentAt.toISOString() : null,
  };

  const summary: ProjectSummaryDigestPayload = {
    projectId: projectRow.id,
    projectTitle: projectRow.title,
    clientName: projectRow.clientName,
    serviceType: projectRow.serviceType,
    projectStatus: projectRow.status,
    deadline: projectRow.deadline,
    budget: projectRow.budget,
    progressPercent,
    completedPhasesCount,
    totalPhasesCount,
    digestDateLabel,
    windowLabel,
    recentActivity: selectedEvents.map(({ sortMs: _s, ...item }) => item),
    pendingTasks,
    pendingInvoices,
    portalUrl: getPortalBaseUrl(),
  };

  return {
    config,
    resolvedStakeholders: Array.from(resolvedSet).slice(0, MAX_STAKEHOLDERS),
    summary,
    recentDeliveries: projectDeliveries,
  };
}

export async function saveProjectDigestConfig(
  projectId: string,
  input: {
    enabled?: boolean;
    stakeholderEmails?: unknown;
    sendHourUtc?: number;
  }
): Promise<ProjectDigestConfigDTO> {
  const [existing] = await db
    .select()
    .from(projectDigestConfigs)
    .where(eq(projectDigestConfigs.projectId, projectId))
    .limit(1);

  const enabled =
    typeof input.enabled === 'boolean'
      ? input.enabled
      : existing
      ? existing.enabled
      : true;

  const cleanedEmails =
    input.stakeholderEmails !== undefined
      ? sanitizeEmailList(input.stakeholderEmails)
      : sanitizeEmailList(existing?.stakeholderEmails || '');

  const rawHour =
    typeof input.sendHourUtc === 'number' && Number.isFinite(input.sendHourUtc)
      ? Math.min(23, Math.max(0, Math.floor(input.sendHourUtc)))
      : existing?.sendHourUtc ?? 8;

  const serializedEmails = cleanedEmails.join(', ');

  if (existing) {
    const [updated] = await db
      .update(projectDigestConfigs)
      .set({
        enabled,
        stakeholderEmails: serializedEmails,
        sendHourUtc: rawHour,
        updatedAt: new Date(),
      })
      .where(eq(projectDigestConfigs.projectId, projectId))
      .returning();

    return {
      projectId,
      enabled: updated.enabled,
      stakeholderEmails: sanitizeEmailList(updated.stakeholderEmails),
      sendHourUtc: updated.sendHourUtc,
      lastSentDate: updated.lastSentDate || null,
      lastSentAt: updated.lastSentAt ? updated.lastSentAt.toISOString() : null,
    };
  }

  const [created] = await db
    .insert(projectDigestConfigs)
    .values({
      projectId,
      enabled,
      stakeholderEmails: serializedEmails,
      sendHourUtc: rawHour,
    })
    .returning();

  return {
    projectId,
    enabled: created.enabled,
    stakeholderEmails: sanitizeEmailList(created.stakeholderEmails),
    sendHourUtc: created.sendHourUtc,
    lastSentDate: created.lastSentDate || null,
    lastSentAt: created.lastSentAt ? created.lastSentAt.toISOString() : null,
  };
}

export async function sendProjectSummaryDigest(
  projectId: string,
  options?: { recipientsOverride?: string[] }
): Promise<{
  sentCount: number;
  failedCount: number;
  recipients: string[];
  provider: string;
  configuredProviderAvailable: boolean;
  subject: string;
  lastSentDate: string;
  lastSentAt: string;
  summary: ProjectSummaryDigestPayload;
}> {
  const data = await buildProjectSummaryDigestData(projectId);
  if (!data) {
    throw new Error('Project not found.');
  }

  const targetRecipients =
    options?.recipientsOverride && options.recipientsOverride.length > 0
      ? sanitizeEmailList(options.recipientsOverride)
      : data.resolvedStakeholders;

  if (targetRecipients.length === 0) {
    throw new Error('No valid stakeholder email addresses configured for this project.');
  }

  const rendered = await renderProjectSummaryEmail(data.summary);
  const subject = `[Project Summary] ${data.summary.projectTitle} — ${data.summary.progressPercent}% Complete (${data.summary.digestDateLabel})`;

  let sentCount = 0;
  let failedCount = 0;
  let lastProvider = 'in-app';

  for (const recipient of targetRecipients) {
    const outcome = await sendEmailNotification({
      to: recipient,
      subject,
      text: rendered.text,
      html: rendered.html,
      react: rendered.react,
      templateName: 'project_summary_digest',
    });
    if (outcome.sent) {
      sentCount += 1;
      lastProvider = outcome.provider;
    } else {
      failedCount += 1;
    }
  }

  const now = new Date();
  const todayUtc = getTodayUtcDate(now);

  const [existingConfig] = await db
    .select()
    .from(projectDigestConfigs)
    .where(eq(projectDigestConfigs.projectId, projectId))
    .limit(1);

  if (existingConfig) {
    await db
      .update(projectDigestConfigs)
      .set({
        lastSentDate: todayUtc,
        lastSentAt: now,
        updatedAt: now,
      })
      .where(eq(projectDigestConfigs.projectId, projectId));
  } else {
    await db.insert(projectDigestConfigs).values({
      projectId,
      enabled: true,
      stakeholderEmails: '',
      sendHourUtc: 8,
      lastSentDate: todayUtc,
      lastSentAt: now,
    });
  }

  return {
    sentCount,
    failedCount,
    recipients: targetRecipients,
    provider: lastProvider,
    configuredProviderAvailable: Boolean(
      process.env.RESEND_API_KEY?.trim() ||
        process.env.BREVO_API_KEY?.trim() ||
        process.env.SENDGRID_API_KEY?.trim()
    ),
    subject,
    lastSentDate: todayUtc,
    lastSentAt: now.toISOString(),
    summary: data.summary,
  };
}

export async function runScheduledDailyProjectDigests(): Promise<{
  checkedProjects: number;
  dispatchedProjects: number;
  totalEmailsSent: number;
}> {
  const now = new Date();
  const todayUtc = getTodayUtcDate(now);
  const currentHourUtc = now.getUTCHours();

  const activeProjects = await db
    .select()
    .from(projects)
    .where(
      and(
        inArray(projects.status, ['Pending', 'In Progress'])
      )
    );

  if (activeProjects.length === 0) {
    return { checkedProjects: 0, dispatchedProjects: 0, totalEmailsSent: 0 };
  }

  const configs = await db
    .select()
    .from(projectDigestConfigs)
    .where(inArray(projectDigestConfigs.projectId, activeProjects.map((p) => p.id)));
  const configMap = new Map(configs.map((c) => [c.projectId, c]));

  let dispatchedProjects = 0;
  let totalEmailsSent = 0;

  for (const project of activeProjects) {
    const cfg = configMap.get(project.id);
    const isEnabled = cfg ? cfg.enabled : true;
    const sendHour = cfg ? cfg.sendHourUtc : 8;
    const alreadySentToday = cfg?.lastSentDate === todayUtc;

    if (!isEnabled || alreadySentToday || currentHourUtc < sendHour) {
      continue;
    }

    try {
      const res = await sendProjectSummaryDigest(project.id);
      dispatchedProjects += 1;
      totalEmailsSent += res.sentCount;
    } catch (err) {
      console.warn(`Daily digest skipped for project ${project.id}:`, err);
    }
  }

  return {
    checkedProjects: activeProjects.length,
    dispatchedProjects,
    totalEmailsSent,
  };
}
