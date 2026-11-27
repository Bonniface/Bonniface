import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

const BRAND_CONTACT = {
  email: 'kalongboniface97@gmail.com',
  phoneDisplay: '+233 50 616 2161',
  whatsappUrl: 'https://wa.me/233506162161',
};

interface EmailLayoutProps {
  previewText: string;
  heading: string;
  children: React.ReactNode;
}

const EmailLayout: React.FC<EmailLayoutProps> = ({
  previewText,
  heading,
  children,
}) => (
  <html lang="en">
    <head>
      <meta charSet="utf-8" />
      <meta name="viewport" content="width=device-width, initial-scale=1.0" />
      <title>{heading}</title>
    </head>
    <body
      style={{
        margin: 0,
        padding: '24px 12px',
        backgroundColor: '#f1f5f9',
        fontFamily:
          "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
        color: '#0f172a',
      }}
    >
      <div
        style={{
          display: 'none',
          maxHeight: 0,
          overflow: 'hidden',
          opacity: 0,
        }}
      >
        {previewText}
      </div>
      <table
        role="presentation"
        width="100%"
        cellPadding={0}
        cellSpacing={0}
        style={{
          maxWidth: '600px',
          margin: '0 auto',
          backgroundColor: '#ffffff',
          borderRadius: '16px',
          overflow: 'hidden',
          border: '1px solid #e2e8f0',
        }}
      >
        <tbody>
          <tr>
            <td
              style={{
                backgroundColor: '#020617',
                padding: '24px 32px',
                borderBottom: '3px solid #2563eb',
              }}
            >
              <p
                style={{
                  margin: 0,
                  fontSize: '12px',
                  fontWeight: 700,
                  letterSpacing: '0.08em',
                  textTransform: 'uppercase',
                  color: '#60a5fa',
                }}
              >
                Bonniface AI &amp; Data Science
              </p>
              <h1
                style={{
                  margin: '8px 0 0',
                  fontSize: '22px',
                  lineHeight: '28px',
                  fontWeight: 700,
                  color: '#ffffff',
                }}
              >
                {heading}
              </h1>
            </td>
          </tr>
          <tr>
            <td style={{ padding: '28px 32px', fontSize: '15px', lineHeight: '24px' }}>
              {children}
            </td>
          </tr>
          <tr>
            <td
              style={{
                backgroundColor: '#f8fafc',
                padding: '20px 32px',
                borderTop: '1px solid #e2e8f0',
                fontSize: '12px',
                lineHeight: '18px',
                color: '#64748b',
              }}
            >
              <p style={{ margin: '0 0 6px', fontWeight: 600, color: '#334155' }}>
                Bonniface Engineering &amp; Analytics Studio
              </p>
              <p style={{ margin: 0 }}>
                Email: {BRAND_CONTACT.email} &bull; Phone / WhatsApp:{' '}
                {BRAND_CONTACT.phoneDisplay}
              </p>
            </td>
          </tr>
        </tbody>
      </table>
    </body>
  </html>
);

const DetailRow: React.FC<{ label: string; value: string }> = ({ label, value }) => (
  <tr>
    <td
      style={{
        padding: '8px 12px',
        fontSize: '13px',
        fontWeight: 600,
        color: '#475569',
        borderBottom: '1px solid #e2e8f0',
        width: '140px',
        verticalAlign: 'top',
      }}
    >
      {label}
    </td>
    <td
      style={{
        padding: '8px 12px',
        fontSize: '14px',
        color: '#0f172a',
        borderBottom: '1px solid #e2e8f0',
        verticalAlign: 'top',
      }}
    >
      {value}
    </td>
  </tr>
);

export function renderBookingConfirmationEmail(params: {
  clientName: string;
  bookingDate: string;
  bookingTime: string;
  serviceType: string;
}): { react: React.ReactElement; html: string; text: string } {
  const react = (
    <EmailLayout
      previewText={`Your ${params.serviceType} is confirmed for ${params.bookingDate} at ${params.bookingTime}.`}
      heading="Consultation Confirmed"
    >
      <p style={{ margin: '0 0 16px' }}>Hi {params.clientName},</p>
      <p style={{ margin: '0 0 20px', color: '#334155' }}>
        Thank you for scheduling a session. Your booking has been confirmed with the
        details below:
      </p>
      <table
        role="presentation"
        width="100%"
        cellPadding={0}
        cellSpacing={0}
        style={{
          backgroundColor: '#f8fafc',
          borderRadius: '10px',
          border: '1px solid #e2e8f0',
          marginBottom: '20px',
        }}
      >
        <tbody>
          <DetailRow label="Service" value={params.serviceType} />
          <DetailRow label="Date" value={params.bookingDate} />
          <DetailRow label="Time" value={params.bookingTime} />
        </tbody>
      </table>
      <p style={{ margin: '0 0 16px', color: '#334155' }}>
        Need to adjust your schedule or share preparatory material beforehand? Reply
        directly to this email or reach us on WhatsApp at {BRAND_CONTACT.phoneDisplay}.
      </p>
      <p style={{ margin: 0, fontWeight: 600 }}>Best regards, Bonniface</p>
    </EmailLayout>
  );

  const html = `<!DOCTYPE html>${renderToStaticMarkup(react)}`;
  const text = `Hi ${params.clientName},\n\nYour ${params.serviceType} session is confirmed for ${params.bookingDate} at ${params.bookingTime}.\n\nQuestions or rescheduling? Reply to ${BRAND_CONTACT.email} or message ${BRAND_CONTACT.phoneDisplay} on WhatsApp.\n\nBest,\nBonniface`;
  return { react, html, text };
}

export function renderAdminBookingAlertEmail(params: {
  clientName: string;
  clientEmail: string;
  clientPhone?: string | null;
  bookingDate: string;
  bookingTime: string;
  serviceType: string;
  notes?: string | null;
}): { react: React.ReactElement; html: string; text: string } {
  const react = (
    <EmailLayout
      previewText={`New booking from ${params.clientName} on ${params.bookingDate} at ${params.bookingTime}.`}
      heading="New Consultation Booking"
    >
      <p style={{ margin: '0 0 16px', color: '#334155' }}>
        A new consultation session was booked on Bonniface Portal:
      </p>
      <table
        role="presentation"
        width="100%"
        cellPadding={0}
        cellSpacing={0}
        style={{
          backgroundColor: '#f8fafc',
          borderRadius: '10px',
          border: '1px solid #e2e8f0',
        }}
      >
        <tbody>
          <DetailRow label="Client" value={params.clientName} />
          <DetailRow label="Email" value={params.clientEmail} />
          <DetailRow label="Phone / WhatsApp" value={params.clientPhone || 'Not provided'} />
          <DetailRow label="Service" value={params.serviceType} />
          <DetailRow label="Date & Time" value={`${params.bookingDate} at ${params.bookingTime}`} />
          <DetailRow label="Notes" value={params.notes || 'None'} />
        </tbody>
      </table>
    </EmailLayout>
  );

  const html = `<!DOCTYPE html>${renderToStaticMarkup(react)}`;
  const text = `Client: ${params.clientName} (${params.clientEmail})\nPhone: ${
    params.clientPhone || 'Not provided'
  }\nService: ${params.serviceType}\nDate: ${params.bookingDate} at ${
    params.bookingTime
  }\nNotes: ${params.notes || 'None'}`;
  return { react, html, text };
}

export function renderContactInquiryEmail(params: {
  name: string;
  email: string;
  company?: string | null;
  serviceType: string;
  budget?: string | null;
  message: string;
  source: string;
}): { react: React.ReactElement; html: string; text: string } {
  const react = (
    <EmailLayout
      previewText={`New ${params.serviceType} inquiry from ${params.name}.`}
      heading="New Project Inquiry"
    >
      <p style={{ margin: '0 0 16px', color: '#334155' }}>
        You received a new project inquiry via {params.source}:
      </p>
      <table
        role="presentation"
        width="100%"
        cellPadding={0}
        cellSpacing={0}
        style={{
          backgroundColor: '#f8fafc',
          borderRadius: '10px',
          border: '1px solid #e2e8f0',
          marginBottom: '20px',
        }}
      >
        <tbody>
          <DetailRow label="Name" value={params.name} />
          <DetailRow label="Email" value={params.email} />
          <DetailRow label="Company" value={params.company || 'N/A'} />
          <DetailRow label="Service" value={params.serviceType} />
          <DetailRow label="Budget" value={params.budget || 'Unspecified'} />
          <DetailRow label="Source" value={params.source} />
        </tbody>
      </table>
      <div
        style={{
          padding: '16px',
          backgroundColor: '#eff6ff',
          borderLeft: '4px solid #2563eb',
          borderRadius: '8px',
          color: '#1e293b',
          whiteSpace: 'pre-wrap',
        }}
      >
        {params.message}
      </div>
    </EmailLayout>
  );

  const html = `<!DOCTYPE html>${renderToStaticMarkup(react)}`;
  const text = `Source: ${params.source}\nName: ${params.name}\nEmail: ${
    params.email
  }\nCompany: ${params.company || 'N/A'}\nService: ${params.serviceType}\nBudget: ${
    params.budget || 'Unspecified'
  }\n\nMessage:\n${params.message}`;
  return { react, html, text };
}
