function parseBookingDateTime(dateIso: string, timeStr: string): { start: Date; end: Date } {
  const [y, m, d] = dateIso.split('-').map(Number);
  const match = timeStr.trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  let hours = 9;
  let minutes = 0;
  if (match) {
    hours = Number(match[1]);
    minutes = Number(match[2]);
    const period = match[3].toUpperCase();
    if (period === 'PM' && hours !== 12) hours += 12;
    if (period === 'AM' && hours === 12) hours = 0;
  }
  const start = new Date(y || 2026, (m || 1) - 1, d || 1, hours, minutes, 0);
  const end = new Date(start.getTime() + 45 * 60 * 1000);
  return { start, end };
}

function formatIcsUtc(dt: Date): string {
  return dt
    .toISOString()
    .replace(/[-:]/g, '')
    .replace(/\.\d{3}Z$/, 'Z');
}

export function buildGoogleCalendarUrl(params: {
  title: string;
  date: string;
  time: string;
  details?: string;
}): string {
  const { start, end } = parseBookingDateTime(params.date, params.time);
  const query = new URLSearchParams({
    action: 'TEMPLATE',
    text: params.title,
    dates: `${formatIcsUtc(start)}/${formatIcsUtc(end)}`,
    details: params.details || 'Consultation scheduled via Bonniface Portal',
  });
  return `https://calendar.google.com/calendar/render?${query.toString()}`;
}

export function downloadCalendarInvite(params: {
  title: string;
  date: string;
  time: string;
  details?: string;
}) {
  const { start, end } = parseBookingDateTime(params.date, params.time);
  const safeDesc = (params.details || 'Consultation scheduled via Bonniface Portal')
    .replace(/\r?\n/g, '\\n');
  const icsContent = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Bonniface Portal//Booking//EN',
    'BEGIN:VEVENT',
    `UID:bonniface-${params.date}-${params.time.replace(/\s+/g, '')}@portal.local`,
    `DTSTAMP:${formatIcsUtc(new Date())}`,
    `DTSTART:${formatIcsUtc(start)}`,
    `DTEND:${formatIcsUtc(end)}`,
    `SUMMARY:${params.title}`,
    `DESCRIPTION:${safeDesc}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');

  const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `bonniface-session-${params.date}.ics`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
