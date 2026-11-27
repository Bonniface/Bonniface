export interface GoogleCalendarSummary {
  id: string;
  summary: string;
  primary?: boolean;
  accessRole?: string;
  timeZone?: string;
}

export interface GoogleCalendarEvent {
  id: string;
  summary: string;
  description?: string;
  htmlLink?: string;
  status?: string;
  start: {
    dateTime?: string;
    date?: string;
    timeZone?: string;
  };
  end: {
    dateTime?: string;
    date?: string;
    timeZone?: string;
  };
  attendees?: { email: string; displayName?: string; responseStatus?: string }[];
}

export interface BusyPeriod {
  start: string;
  end: string;
}

function parseLocalSlotToDateRange(
  dateIso: string,
  timeStr: string,
  durationMinutes = 45
): { start: Date; end: Date } {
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
  } else if (/^\d{2}:\d{2}$/.test(timeStr.trim())) {
    const [hh, mm] = timeStr.trim().split(':').map(Number);
    hours = hh;
    minutes = mm;
  }
  const start = new Date(y || 2026, (m || 1) - 1, d || 1, hours, minutes, 0);
  const end = new Date(start.getTime() + durationMinutes * 60 * 1000);
  return { start, end };
}

async function calendarFetch<T>(
  url: string,
  accessToken: string,
  init?: RequestInit
): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
      ...(init?.headers || {}),
    },
  });

  if (res.status === 204) {
    return {} as T;
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg =
      (data as any)?.error?.message ||
      `Google Calendar request failed (${res.status})`;
    const error = new Error(msg) as Error & { status?: number };
    error.status = res.status;
    throw error;
  }
  return data as T;
}

export async function listUserCalendars(
  accessToken: string
): Promise<GoogleCalendarSummary[]> {
  const data = await calendarFetch<{ items?: GoogleCalendarSummary[] }>(
    'https://www.googleapis.com/calendar/v3/users/me/calendarList',
    accessToken
  );
  return data.items || [];
}

export async function listUpcomingCalendarEvents(
  accessToken: string,
  calendarId = 'primary',
  maxResults = 15
): Promise<GoogleCalendarEvent[]> {
  const timeMin = new Date().toISOString();
  const params = new URLSearchParams({
    timeMin,
    singleEvents: 'true',
    orderBy: 'startTime',
    maxResults: String(maxResults),
  });
  const data = await calendarFetch<{ items?: GoogleCalendarEvent[] }>(
    `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(
      calendarId
    )}/events?${params.toString()}`,
    accessToken
  );
  return data.items || [];
}

export async function getCalendarBusyPeriods(
  accessToken: string,
  dateIso: string,
  calendarId = 'primary'
): Promise<BusyPeriod[]> {
  const [y, m, d] = dateIso.split('-').map(Number);
  if (!y || !m || !d) return [];
  const startOfDay = new Date(y, m - 1, d, 0, 0, 0);
  const endOfDay = new Date(y, m - 1, d, 23, 59, 59);

  const data = await calendarFetch<{
    calendars?: Record<string, { busy?: BusyPeriod[] }>;
  }>('https://www.googleapis.com/calendar/v3/freeBusy', accessToken, {
    method: 'POST',
    body: JSON.stringify({
      timeMin: startOfDay.toISOString(),
      timeMax: endOfDay.toISOString(),
      items: [{ id: calendarId }],
    }),
  });

  return data.calendars?.[calendarId]?.busy || [];
}

export function doesSlotOverlapBusy(
  dateIso: string,
  timeStr: string,
  busyPeriods: BusyPeriod[]
): boolean {
  if (!busyPeriods.length) return false;
  const { start, end } = parseLocalSlotToDateRange(dateIso, timeStr, 45);
  return busyPeriods.some((period) => {
    const busyStart = new Date(period.start).getTime();
    const busyEnd = new Date(period.end).getTime();
    return start.getTime() < busyEnd && end.getTime() > busyStart;
  });
}

export async function createGoogleCalendarEvent(
  accessToken: string,
  params: {
    summary: string;
    description?: string;
    dateIso: string;
    timeStr: string;
    durationMinutes?: number;
    attendeeEmail?: string;
    calendarId?: string;
  }
): Promise<GoogleCalendarEvent> {
  const calendarId = params.calendarId || 'primary';
  const timeZone =
    Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  const { start, end } = parseLocalSlotToDateRange(
    params.dateIso,
    params.timeStr,
    params.durationMinutes ?? 45
  );

  const body: Record<string, any> = {
    summary: params.summary,
    description: params.description || 'Scheduled via Bonniface Portal',
    start: { dateTime: start.toISOString(), timeZone },
    end: { dateTime: end.toISOString(), timeZone },
  };

  if (params.attendeeEmail) {
    body.attendees = [{ email: params.attendeeEmail }];
  }

  return calendarFetch<GoogleCalendarEvent>(
    `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(
      calendarId
    )}/events?sendUpdates=all`,
    accessToken,
    {
      method: 'POST',
      body: JSON.stringify(body),
    }
  );
}

export async function updateGoogleCalendarEvent(
  accessToken: string,
  eventId: string,
  params: {
    summary: string;
    description?: string;
    dateIso: string;
    timeStr: string;
    durationMinutes?: number;
    calendarId?: string;
  }
): Promise<GoogleCalendarEvent> {
  const calendarId = params.calendarId || 'primary';
  const timeZone =
    Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  const { start, end } = parseLocalSlotToDateRange(
    params.dateIso,
    params.timeStr,
    params.durationMinutes ?? 45
  );

  return calendarFetch<GoogleCalendarEvent>(
    `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(
      calendarId
    )}/events/${encodeURIComponent(eventId)}?sendUpdates=all`,
    accessToken,
    {
      method: 'PATCH',
      body: JSON.stringify({
        summary: params.summary,
        description: params.description,
        start: { dateTime: start.toISOString(), timeZone },
        end: { dateTime: end.toISOString(), timeZone },
      }),
    }
  );
}

export async function deleteGoogleCalendarEvent(
  accessToken: string,
  eventId: string,
  calendarId = 'primary'
): Promise<void> {
  await calendarFetch<void>(
    `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(
      calendarId
    )}/events/${encodeURIComponent(eventId)}`,
    accessToken,
    {
      method: 'DELETE',
    }
  );
}
