import React from 'react';
import {
  Body,
  Button,
  Column,
  Container,
  Head,
  Heading,
  Hr,
  Html,
  Preview,
  Row,
  Section,
  Text,
} from '@react-email/components';
import { render } from '@react-email/render';

export interface DigestActivityItem {
  id: string;
  category: 'update' | 'upload' | 'message';
  title: string;
  detail: string;
  actor: string;
  timestampLabel: string;
}

export interface DigestPendingTask {
  id: string;
  title: string;
  description: string;
  status: 'Pending' | 'In Progress';
  dueDate?: string;
}

export interface DigestPendingInvoice {
  id: string;
  amount: number;
  status: string;
  dueDate: string;
}

export interface ProjectSummaryDigestPayload {
  projectId: string;
  projectTitle: string;
  clientName: string;
  serviceType: string;
  projectStatus: string;
  deadline: string;
  budget: number;
  progressPercent: number;
  completedPhasesCount: number;
  totalPhasesCount: number;
  digestDateLabel: string;
  windowLabel: string;
  recentActivity: DigestActivityItem[];
  pendingTasks: DigestPendingTask[];
  pendingInvoices: DigestPendingInvoice[];
  portalUrl: string;
}

const STUDIO_CONTACT = {
  email: 'kalongboniface97@gmail.com',
  phoneDisplay: '+233 50 616 2161',
};

function getSafePortalUrl(url: string): string {
  try {
    const parsed = new URL(url);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
  } catch {
    // Fallback below
  }
  return 'https://bonniface.dev';
}

function getCategoryLabel(category: DigestActivityItem['category']): {
  label: string;
  bg: string;
  color: string;
} {
  switch (category) {
    case 'upload':
      return { label: 'UPLOAD', bg: '#dcfce7', color: '#166534' };
    case 'message':
      return { label: 'MESSAGE', bg: '#f3e8ff', color: '#6b21a8' };
    default:
      return { label: 'UPDATE', bg: '#dbeafe', color: '#1d4ed8' };
  }
}

export const ProjectSummaryEmail: React.FC<ProjectSummaryDigestPayload> = ({
  projectId,
  projectTitle,
  clientName,
  serviceType,
  projectStatus,
  deadline,
  budget,
  progressPercent,
  completedPhasesCount,
  totalPhasesCount,
  digestDateLabel,
  windowLabel,
  recentActivity,
  pendingTasks,
  pendingInvoices,
  portalUrl,
}) => {
  const safePortalUrl = getSafePortalUrl(portalUrl);

  return (
    <Html lang="en">
      <Head />
      <Preview>
        {`Daily Project Summary for ${projectTitle}: ${progressPercent}% complete, ${pendingTasks.length} pending task${pendingTasks.length === 1 ? '' : 's'}.`}
      </Preview>
      <Body
        style={{
          margin: 0,
          padding: '28px 12px',
          backgroundColor: '#f1f5f9',
          fontFamily:
            "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
          color: '#0f172a',
        }}
      >
        <Container
          style={{
            maxWidth: '620px',
            margin: '0 auto',
            backgroundColor: '#ffffff',
            borderRadius: '16px',
            overflow: 'hidden',
            border: '1px solid #e2e8f0',
          }}
        >
          {/* Header */}
          <Section
            style={{
              backgroundColor: '#020617',
              padding: '26px 32px',
              borderBottom: '3px solid #2563eb',
            }}
          >
            <Text
              style={{
                margin: 0,
                fontSize: '11px',
                fontWeight: 700,
                letterSpacing: '0.09em',
                textTransform: 'uppercase',
                color: '#60a5fa',
              }}
            >
              Bonniface AI &amp; Data Science &bull; Daily Project Summary
            </Text>
            <Heading
              as="h1"
              style={{
                margin: '8px 0 4px',
                fontSize: '22px',
                lineHeight: '28px',
                fontWeight: 700,
                color: '#ffffff',
              }}
            >
              {projectTitle}
            </Heading>
            <Text
              style={{
                margin: 0,
                fontSize: '13px',
                color: '#94a3b8',
              }}
            >
              {digestDateLabel} &bull; Client: {clientName} &bull; ID: {projectId}
            </Text>
          </Section>

          {/* Metrics Snapshot */}
          <Section style={{ padding: '24px 32px 12px' }}>
            <Row
              style={{
                backgroundColor: '#f8fafc',
                borderRadius: '12px',
                border: '1px solid #e2e8f0',
                padding: '14px 16px',
              }}
            >
              <Column style={{ width: '34%' }}>
                <Text
                  style={{
                    margin: 0,
                    fontSize: '11px',
                    fontWeight: 700,
                    textTransform: 'uppercase',
                    color: '#64748b',
                  }}
                >
                  Progress
                </Text>
                <Text
                  style={{
                    margin: '4px 0 0',
                    fontSize: '20px',
                    fontWeight: 700,
                    color: '#2563eb',
                  }}
                >
                  {progressPercent}%
                </Text>
                <Text style={{ margin: '2px 0 0', fontSize: '12px', color: '#475569' }}>
                  {completedPhasesCount} of {totalPhasesCount} phases done
                </Text>
              </Column>
              <Column style={{ width: '33%' }}>
                <Text
                  style={{
                    margin: 0,
                    fontSize: '11px',
                    fontWeight: 700,
                    textTransform: 'uppercase',
                    color: '#64748b',
                  }}
                >
                  Status &amp; Track
                </Text>
                <Text
                  style={{
                    margin: '4px 0 0',
                    fontSize: '15px',
                    fontWeight: 700,
                    color: '#0f172a',
                  }}
                >
                  {projectStatus}
                </Text>
                <Text style={{ margin: '2px 0 0', fontSize: '12px', color: '#475569' }}>
                  {serviceType}
                </Text>
              </Column>
              <Column style={{ width: '33%' }}>
                <Text
                  style={{
                    margin: 0,
                    fontSize: '11px',
                    fontWeight: 700,
                    textTransform: 'uppercase',
                    color: '#64748b',
                  }}
                >
                  Target Deadline
                </Text>
                <Text
                  style={{
                    margin: '4px 0 0',
                    fontSize: '15px',
                    fontWeight: 700,
                    color: '#0f172a',
                  }}
                >
                  {deadline}
                </Text>
                <Text style={{ margin: '2px 0 0', fontSize: '12px', color: '#475569' }}>
                  Budget: ${budget.toLocaleString()}
                </Text>
              </Column>
            </Row>
          </Section>

          {/* Recent Activity Digest */}
          <Section style={{ padding: '12px 32px' }}>
            <Heading
              as="h2"
              style={{
                margin: '0 0 4px',
                fontSize: '16px',
                fontWeight: 700,
                color: '#0f172a',
              }}
            >
              Recent Activity ({recentActivity.length})
            </Heading>
            <Text
              style={{
                margin: '0 0 14px',
                fontSize: '12px',
                color: '#64748b',
              }}
            >
              {windowLabel}
            </Text>

            {recentActivity.length === 0 ? (
              <Section
                style={{
                  padding: '14px 16px',
                  backgroundColor: '#f8fafc',
                  borderRadius: '10px',
                  border: '1px dashed #cbd5e1',
                }}
              >
                <Text style={{ margin: 0, fontSize: '13px', color: '#64748b' }}>
                  No new updates, file uploads, or messages logged during this digest window.
                </Text>
              </Section>
            ) : (
              recentActivity.map((item) => {
                const badge = getCategoryLabel(item.category);
                return (
                  <Section
                    key={item.id}
                    style={{
                      padding: '12px 14px',
                      marginBottom: '10px',
                      backgroundColor: '#f8fafc',
                      borderRadius: '10px',
                      border: '1px solid #e2e8f0',
                    }}
                  >
                    <Text style={{ margin: '0 0 4px', fontSize: '11px' }}>
                      <span
                        style={{
                          display: 'inline-block',
                          padding: '2px 8px',
                          borderRadius: '999px',
                          backgroundColor: badge.bg,
                          color: badge.color,
                          fontWeight: 700,
                          marginRight: '8px',
                        }}
                      >
                        {badge.label}
                      </span>
                      <span style={{ color: '#64748b' }}>
                        {item.actor} &bull; {item.timestampLabel}
                      </span>
                    </Text>
                    <Text
                      style={{
                        margin: '2px 0 0',
                        fontSize: '14px',
                        fontWeight: 600,
                        color: '#0f172a',
                      }}
                    >
                      {item.title}
                    </Text>
                    <Text
                      style={{
                        margin: '2px 0 0',
                        fontSize: '13px',
                        lineHeight: '19px',
                        color: '#475569',
                      }}
                    >
                      {item.detail}
                    </Text>
                  </Section>
                );
              })
            )}
          </Section>

          <Hr style={{ borderColor: '#e2e8f0', margin: '12px 32px' }} />

          {/* Pending Tasks & Upcoming Milestones */}
          <Section style={{ padding: '12px 32px' }}>
            <Heading
              as="h2"
              style={{
                margin: '0 0 12px',
                fontSize: '16px',
                fontWeight: 700,
                color: '#0f172a',
              }}
            >
              Pending Tasks &amp; Active Milestones ({pendingTasks.length})
            </Heading>

            {pendingTasks.length === 0 ? (
              <Section
                style={{
                  padding: '14px 16px',
                  backgroundColor: '#ecfdf5',
                  borderRadius: '10px',
                  border: '1px solid #a7f3d0',
                }}
              >
                <Text style={{ margin: 0, fontSize: '13px', color: '#065f46', fontWeight: 600 }}>
                  All scheduled project milestones are completed.
                </Text>
              </Section>
            ) : (
              pendingTasks.map((task) => {
                const isInProgress = task.status === 'In Progress';
                return (
                  <Section
                    key={task.id}
                    style={{
                      padding: '12px 14px',
                      marginBottom: '10px',
                      backgroundColor: '#ffffff',
                      borderRadius: '10px',
                      border: '1px solid #e2e8f0',
                      borderLeft: `4px solid ${isInProgress ? '#2563eb' : '#94a3b8'}`,
                    }}
                  >
                    <Text style={{ margin: 0, fontSize: '14px', fontWeight: 600, color: '#0f172a' }}>
                      {task.title}{' '}
                      <span
                        style={{
                          fontSize: '11px',
                          fontWeight: 700,
                          color: isInProgress ? '#2563eb' : '#64748b',
                          marginLeft: '6px',
                        }}
                      >
                        [{task.status}]
                      </span>
                    </Text>
                    {task.description && (
                      <Text
                        style={{
                          margin: '4px 0 0',
                          fontSize: '13px',
                          lineHeight: '18px',
                          color: '#475569',
                        }}
                      >
                        {task.description}
                      </Text>
                    )}
                    {task.dueDate && (
                      <Text style={{ margin: '4px 0 0', fontSize: '12px', color: '#64748b' }}>
                        Target completion: {task.dueDate}
                      </Text>
                    )}
                  </Section>
                );
              })
            )}
          </Section>

          {/* Pending Invoices if any */}
          {pendingInvoices.length > 0 && (
            <Section style={{ padding: '4px 32px 12px' }}>
              <Heading
                as="h3"
                style={{
                  margin: '8px 0 10px',
                  fontSize: '14px',
                  fontWeight: 700,
                  color: '#0f172a',
                }}
              >
                Open Invoices ({pendingInvoices.length})
              </Heading>
              {pendingInvoices.map((inv) => (
                <Section
                  key={inv.id}
                  style={{
                    padding: '10px 14px',
                    marginBottom: '8px',
                    backgroundColor: '#fffbeb',
                    borderRadius: '10px',
                    border: '1px solid #fde68a',
                  }}
                >
                  <Text style={{ margin: 0, fontSize: '13px', color: '#92400e', fontWeight: 600 }}>
                    {inv.id} &bull; ${inv.amount.toLocaleString()} USD &bull; {inv.status} (Due{' '}
                    {inv.dueDate})
                  </Text>
                </Section>
              ))}
            </Section>
          )}

          {/* CTA */}
          <Section style={{ padding: '14px 32px 26px', textAlign: 'center' }}>
            <Button
              href={safePortalUrl}
              style={{
                backgroundColor: '#2563eb',
                color: '#ffffff',
                fontSize: '14px',
                fontWeight: 600,
                textDecoration: 'none',
                padding: '12px 24px',
                borderRadius: '10px',
                display: 'inline-block',
              }}
            >
              Open Project in Bonniface Portal
            </Button>
          </Section>

          {/* Footer */}
          <Section
            style={{
              backgroundColor: '#f8fafc',
              padding: '20px 32px',
              borderTop: '1px solid #e2e8f0',
            }}
          >
            <Text style={{ margin: '0 0 6px', fontSize: '12px', fontWeight: 600, color: '#334155' }}>
              Bonniface Engineering &amp; Analytics Studio
            </Text>
            <Text style={{ margin: '0 0 4px', fontSize: '12px', color: '#64748b' }}>
              Email: {STUDIO_CONTACT.email} &bull; Phone / WhatsApp: {STUDIO_CONTACT.phoneDisplay}
            </Text>
            <Text style={{ margin: 0, fontSize: '11px', color: '#94a3b8' }}>
              You received this automated daily digest as a stakeholder on {projectTitle}. Manage
              digest recipients inside the Project Details or Settings page.
            </Text>
          </Section>
        </Container>
      </Body>
    </Html>
  );
};

export async function renderProjectSummaryEmail(
  payload: ProjectSummaryDigestPayload
): Promise<{
  react: React.ReactElement;
  html: string;
  text: string;
}> {
  const react = <ProjectSummaryEmail {...payload} />;
  const html = await render(react);

  const activityLines =
    payload.recentActivity.length > 0
      ? payload.recentActivity
          .map(
            (a) =>
              `- [${a.category.toUpperCase()}] ${a.title} (${a.actor}, ${a.timestampLabel}): ${a.detail}`
          )
          .join('\n')
      : '- No new activity recorded in this digest window.';

  const pendingLines =
    payload.pendingTasks.length > 0
      ? payload.pendingTasks
          .map(
            (t) =>
              `- [${t.status}] ${t.title}${t.dueDate ? ` (Due ${t.dueDate})` : ''}${
                t.description ? `: ${t.description}` : ''
              }`
          )
          .join('\n')
      : '- All project milestones are completed.';

  const invoiceLines =
    payload.pendingInvoices.length > 0
      ? `\nOpen Invoices:\n${payload.pendingInvoices
          .map((inv) => `- ${inv.id}: $${inv.amount.toLocaleString()} (${inv.status}, due ${inv.dueDate})`)
          .join('\n')}\n`
      : '';

  const text = `Daily Project Summary: ${payload.projectTitle} (${payload.digestDateLabel})
Client: ${payload.clientName} | Status: ${payload.projectStatus} | Progress: ${payload.progressPercent}% (${payload.completedPhasesCount}/${payload.totalPhasesCount} phases) | Deadline: ${payload.deadline}

Recent Activity (${payload.windowLabel}):
${activityLines}

Pending Tasks & Milestones:
${pendingLines}
${invoiceLines}
Open Portal: ${getSafePortalUrl(payload.portalUrl)}
Support: ${STUDIO_CONTACT.email} | ${STUDIO_CONTACT.phoneDisplay}`;

  return { react, html, text };
}
