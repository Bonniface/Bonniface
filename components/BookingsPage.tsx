import React, { useCallback, useEffect, useState } from 'react';
import { User, UserRole, Booking } from '../types';
import BookingSection from './BookingSection';
import {
  Calendar,
  Clock,
  User as UserIcon,
  Plus,
  X,
  ArrowLeft,
  Loader2,
  AlertCircle,
  Download,
  RefreshCw,
  Trash2,
  Edit3,
  ExternalLink,
  CheckCircle2,
} from 'lucide-react';
import * as api from '../lib/api';
import { downloadCalendarInvite } from '../lib/calendar';
import { CONTACT_INFO } from '../constants';
import {
  connectGoogleCalendar,
  getCalendarAccessToken,
  setCalendarAccessToken,
  subscribeCalendarAccessToken,
} from '../src/lib/firebase';
import {
  createGoogleCalendarEvent,
  deleteGoogleCalendarEvent,
  GoogleCalendarEvent,
  GoogleCalendarSummary,
  listUpcomingCalendarEvents,
  listUserCalendars,
  updateGoogleCalendarEvent,
} from '../lib/googleCalendar';

interface BookingsPageProps {
  user: User;
  bookings: Booking[];
  onRefresh?: () => void;
}

type PendingCalendarMutation =
  | {
      type: 'create';
      title: string;
      description: string;
      dateIso: string;
      timeStr: string;
      attendeeEmail?: string;
    }
  | {
      type: 'update';
      eventId: string;
      originalSummary: string;
      title: string;
      description: string;
      dateIso: string;
      timeStr: string;
    }
  | {
      type: 'delete';
      eventId: string;
      summary: string;
    };

const GoogleLogoSvg = () => (
  <svg
    className="w-4 h-4 shrink-0"
    viewBox="0 0 48 48"
    aria-hidden="true"
  >
    <path
      fill="#EA4335"
      d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
    />
    <path
      fill="#4285F4"
      d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
    />
    <path
      fill="#FBBC05"
      d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
    />
    <path
      fill="#34A853"
      d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
    />
  </svg>
);

const BookingsPage: React.FC<BookingsPageProps> = ({
  user,
  bookings,
  onRefresh,
}) => {
  const [isBookingMode, setIsBookingMode] = useState(false);
  const [rescheduleTarget, setRescheduleTarget] = useState<Booking | null>(null);
  const [newDate, setNewDate] = useState('');
  const [newTime, setNewTime] = useState('');
  const [availableSlots, setAvailableSlots] = useState<api.AvailabilitySlot[]>([]);
  const [isLoadingSlots, setIsLoadingSlots] = useState(false);
  const [isSavingAction, setIsSavingAction] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [calendarNotice, setCalendarNotice] = useState<string | null>(null);
  const [confirmCancelId, setConfirmCancelId] = useState<string | null>(null);

  // Google Calendar state (OAuth access token stays strictly in memory)
  const [calendarToken, setCalendarToken] = useState<string | null>(() =>
    getCalendarAccessToken()
  );
  const [calendars, setCalendars] = useState<GoogleCalendarSummary[]>([]);
  const [selectedCalendarId, setSelectedCalendarId] = useState('primary');
  const [calendarEvents, setCalendarEvents] = useState<GoogleCalendarEvent[]>([]);
  const [isLoadingCalendar, setIsLoadingCalendar] = useState(false);
  const [isConnectingCalendar, setIsConnectingCalendar] = useState(false);
  const [calendarError, setCalendarError] = useState<string | null>(null);

  // Create/Edit Google Calendar event draft + mandatory confirmation modal
  const [eventDraftModal, setEventDraftModal] = useState<{
    mode: 'create' | 'update';
    eventId?: string;
    originalSummary?: string;
    title: string;
    description: string;
    dateIso: string;
    timeStr: string;
    attendeeEmail: string;
  } | null>(null);
  const [pendingMutation, setPendingMutation] =
    useState<PendingCalendarMutation | null>(null);
  const [isMutatingCalendar, setIsMutatingCalendar] = useState(false);

  const isAdmin = user.role === UserRole.ADMIN;

  useEffect(() => {
    return subscribeCalendarAccessToken((token) => {
      setCalendarToken(token);
      if (!token) {
        setCalendars([]);
        setCalendarEvents([]);
      }
    });
  }, []);

  const refreshGoogleCalendar = useCallback(
    async (tokenOverride?: string, calendarIdOverride?: string) => {
      const token = tokenOverride || calendarToken;
      if (!token) return;
      setIsLoadingCalendar(true);
      setCalendarError(null);
      try {
        const targetCal = calendarIdOverride || selectedCalendarId;
        const [calList, events] = await Promise.all([
          listUserCalendars(token),
          listUpcomingCalendarEvents(token, targetCal, 12),
        ]);
        setCalendars(calList);
        setCalendarEvents(events);
      } catch (err: any) {
        if (err?.status === 401 || err?.status === 403) {
          setCalendarAccessToken(null);
          setCalendarError(
            'Your Google Calendar session expired or lacks permission. Please sign in with Google again.'
          );
        } else {
          setCalendarError(
            err?.message || 'Unable to load Google Calendar events.'
          );
        }
      } finally {
        setIsLoadingCalendar(false);
      }
    },
    [calendarToken, selectedCalendarId]
  );

  useEffect(() => {
    if (calendarToken) {
      void refreshGoogleCalendar(calendarToken, selectedCalendarId);
    }
  }, [calendarToken, selectedCalendarId, refreshGoogleCalendar]);

  const handleConnectGoogleCalendar = async () => {
    setIsConnectingCalendar(true);
    setCalendarError(null);
    try {
      const token = await connectGoogleCalendar();
      await refreshGoogleCalendar(token, selectedCalendarId);
      setCalendarNotice('Google Calendar connected.');
    } catch (err: any) {
      setCalendarError(
        err?.message || 'Google Calendar sign-in was cancelled or failed.'
      );
    } finally {
      setIsConnectingCalendar(false);
    }
  };

  useEffect(() => {
    if (!rescheduleTarget || !newDate) return;
    let active = true;
    setIsLoadingSlots(true);
    api
      .fetchAvailability(newDate)
      .then((slots) => {
        if (active) setAvailableSlots(slots);
      })
      .catch(() => {
        if (active) setAvailableSlots([]);
      })
      .finally(() => {
        if (active) setIsLoadingSlots(false);
      });
    return () => {
      active = false;
    };
  }, [rescheduleTarget, newDate]);

  const openReschedule = (booking: Booking) => {
    setActionError(null);
    setRescheduleTarget(booking);
    setNewDate(booking.date);
    setNewTime(booking.time);
  };

  const handleConfirmReschedule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rescheduleTarget || !newDate || !newTime) return;
    setIsSavingAction(true);
    setActionError(null);
    try {
      await api.rescheduleBooking(rescheduleTarget.id, newDate, newTime);
      setRescheduleTarget(null);
      if (onRefresh) onRefresh();
    } catch (err: any) {
      setActionError(err?.message || 'Unable to reschedule booking.');
    } finally {
      setIsSavingAction(false);
    }
  };

  const handleCancelBooking = async (bookingId: string) => {
    setIsSavingAction(true);
    setActionError(null);
    try {
      await api.cancelBooking(bookingId);
      setConfirmCancelId(null);
      if (onRefresh) onRefresh();
    } catch (err: any) {
      setActionError(err?.message || 'Unable to cancel booking.');
    } finally {
      setIsSavingAction(false);
    }
  };

  const handleExecuteCalendarMutation = async () => {
    if (!pendingMutation || !calendarToken) return;
    setIsMutatingCalendar(true);
    setCalendarError(null);
    setCalendarNotice(null);

    try {
      if (pendingMutation.type === 'create') {
        await createGoogleCalendarEvent(calendarToken, {
          summary: pendingMutation.title,
          description: pendingMutation.description,
          dateIso: pendingMutation.dateIso,
          timeStr: pendingMutation.timeStr,
          attendeeEmail: pendingMutation.attendeeEmail,
          calendarId: selectedCalendarId,
        });
        setCalendarNotice(
          `Added "${pendingMutation.title}" to Google Calendar.`
        );
      } else if (pendingMutation.type === 'update') {
        await updateGoogleCalendarEvent(calendarToken, pendingMutation.eventId, {
          summary: pendingMutation.title,
          description: pendingMutation.description,
          dateIso: pendingMutation.dateIso,
          timeStr: pendingMutation.timeStr,
          calendarId: selectedCalendarId,
        });
        setCalendarNotice(
          `Updated "${pendingMutation.title}" in Google Calendar.`
        );
      } else if (pendingMutation.type === 'delete') {
        await deleteGoogleCalendarEvent(
          calendarToken,
          pendingMutation.eventId,
          selectedCalendarId
        );
        setCalendarNotice(
          `Removed "${pendingMutation.summary}" from Google Calendar.`
        );
      }
      setPendingMutation(null);
      await refreshGoogleCalendar();
    } catch (err: any) {
      setCalendarError(
        err?.message || 'Failed to update Google Calendar.'
      );
      setPendingMutation(null);
    } finally {
      setIsMutatingCalendar(false);
    }
  };

  const formatEventWhen = (ev: GoogleCalendarEvent) => {
    const raw = ev.start?.dateTime || ev.start?.date;
    if (!raw) return 'All day';
    const d = new Date(raw);
    if (isNaN(d.getTime())) return raw;
    return d.toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    });
  };

  const extractDateIsoAndTime = (ev: GoogleCalendarEvent) => {
    const raw = ev.start?.dateTime || ev.start?.date || '';
    const d = new Date(raw);
    if (isNaN(d.getTime())) {
      return {
        dateIso: new Date().toISOString().split('T')[0],
        timeStr: '09:00',
      };
    }
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    const hh = String(d.getHours()).padStart(2, '0');
    const mm = String(d.getMinutes()).padStart(2, '0');
    return { dateIso: `${y}-${m}-${day}`, timeStr: `${hh}:${mm}` };
  };

  const getStatusStyle = (status: string) => {
    switch (status) {
      case 'Confirmed':
        return 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400';
      case 'Cancelled':
        return 'bg-red-100 text-red-700 dark:bg-red-500/10 dark:text-red-400';
      default:
        return 'bg-amber-100 text-amber-700 dark:bg-amber-500/10 dark:text-amber-400';
    }
  };

  return (
    <div className="p-4 lg:p-8 max-w-7xl mx-auto h-screen overflow-y-auto pt-16 lg:pt-8 transition-colors duration-300 space-y-8">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pl-12 lg:pl-0">
        <div>
          <h2 className="text-2xl lg:text-3xl font-bold text-slate-900 dark:text-white mb-2">
            {isBookingMode ? 'Schedule Strategy Session' : 'Bookings & Google Calendar'}
          </h2>
          <p className="text-slate-500 dark:text-slate-400">
            {isBookingMode
              ? 'Pick a date and time that works for you.'
              : 'Manage consultations and sync events directly with Google Calendar.'}
          </p>
        </div>

        {!isAdmin && (
          <button
            type="button"
            onClick={() => setIsBookingMode(!isBookingMode)}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-xl font-medium shadow-md transition-all ${
              isBookingMode
                ? 'bg-slate-200 text-slate-700 dark:bg-navy-800 dark:text-slate-300'
                : 'bg-blue-600 hover:bg-blue-700 text-white'
            }`}
          >
            {isBookingMode ? <ArrowLeft size={18} /> : <Plus size={18} />}
            <span>{isBookingMode ? 'Back to List' : 'Book New Session'}</span>
          </button>
        )}
      </div>

      {actionError && (
        <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-500 text-sm flex items-center gap-2">
          <AlertCircle size={16} />
          <span>{actionError}</span>
        </div>
      )}

      {/* Live Google Calendar Sync Card */}
      <div className="bg-white dark:bg-navy-900 border border-slate-200 dark:border-navy-800 rounded-2xl p-6 shadow-sm space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-blue-50 dark:bg-blue-900/20 flex items-center justify-center text-blue-600 dark:text-blue-400">
              <Calendar size={22} />
            </div>
            <div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                Google Calendar Integration
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {calendarToken
                  ? 'Connected in-session — view upcoming events, sync bookings, or reschedule.'
                  : 'Connect your Google Calendar to view availability and sync appointments.'}
              </p>
            </div>
          </div>

          {!calendarToken ? (
            <button
              type="button"
              onClick={handleConnectGoogleCalendar}
              disabled={isConnectingCalendar}
              className="inline-flex items-center justify-center gap-3 px-4 py-2.5 rounded-xl bg-white text-slate-800 border border-slate-300 hover:bg-slate-50 shadow-sm font-medium text-sm transition-colors disabled:opacity-60"
            >
              {isConnectingCalendar ? (
                <Loader2 size={16} className="animate-spin text-blue-600" />
              ) : (
                <GoogleLogoSvg />
              )}
              <span>
                {isConnectingCalendar ? 'Connecting...' : 'Sign in with Google'}
              </span>
            </button>
          ) : (
            <div className="flex flex-wrap items-center gap-2">
              {calendars.length > 0 && (
                <select
                  aria-label="Select Google Calendar"
                  value={selectedCalendarId}
                  onChange={(e) => setSelectedCalendarId(e.target.value)}
                  className="bg-slate-50 dark:bg-navy-950 border border-slate-200 dark:border-navy-700 rounded-xl px-3 py-2 text-xs font-medium text-slate-800 dark:text-white"
                >
                  {calendars.map((cal) => (
                    <option key={cal.id} value={cal.id}>
                      {cal.primary ? `Primary (${cal.summary})` : cal.summary}
                    </option>
                  ))}
                </select>
              )}
              <button
                type="button"
                onClick={() =>
                  setEventDraftModal({
                    mode: 'create',
                    title: 'Strategy Sync with Bonniface',
                    description: 'Consultation call via Bonniface Portal',
                    dateIso: new Date().toISOString().split('T')[0],
                    timeStr: '10:00',
                    attendeeEmail: CONTACT_INFO.email,
                  })
                }
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold transition-colors"
              >
                <Plus size={14} />
                <span>New Event</span>
              </button>
              <button
                type="button"
                onClick={() => void refreshGoogleCalendar()}
                disabled={isLoadingCalendar}
                aria-label="Refresh Google Calendar events"
                className="p-2 rounded-xl border border-slate-200 dark:border-navy-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-navy-800 transition-colors"
              >
                <RefreshCw
                  size={15}
                  className={isLoadingCalendar ? 'animate-spin' : ''}
                />
              </button>
            </div>
          )}
        </div>

        {calendarError && (
          <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-500 text-xs flex items-center gap-2">
            <AlertCircle size={14} className="shrink-0" />
            <span>{calendarError}</span>
          </div>
        )}

        {calendarNotice && (
          <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-500 text-xs flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <CheckCircle2 size={14} className="shrink-0" />
              <span>{calendarNotice}</span>
            </div>
            <button
              type="button"
              onClick={() => setCalendarNotice(null)}
              aria-label="Dismiss calendar notice"
            >
              <X size={14} />
            </button>
          </div>
        )}

        {calendarToken && (
          <div className="border-t border-slate-100 dark:border-navy-800 pt-4">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-3">
              Upcoming Google Calendar Events
            </h4>
            {isLoadingCalendar ? (
              <div className="py-6 flex items-center justify-center gap-2 text-slate-400 text-sm">
                <Loader2 size={16} className="animate-spin" />
                <span>Loading events...</span>
              </div>
            ) : calendarEvents.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {calendarEvents.map((ev) => (
                  <div
                    key={ev.id}
                    className="p-3.5 rounded-xl bg-slate-50 dark:bg-navy-950 border border-slate-200 dark:border-navy-800 flex flex-col justify-between gap-3"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <h5 className="font-semibold text-sm text-slate-900 dark:text-white line-clamp-1">
                          {ev.summary || '(Untitled Event)'}
                        </h5>
                        {ev.htmlLink && (
                          <a
                            href={ev.htmlLink}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={`Open ${ev.summary} in Google Calendar`}
                            className="text-slate-400 hover:text-blue-500 shrink-0"
                          >
                            <ExternalLink size={14} />
                          </a>
                        )}
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 flex items-center gap-1.5">
                        <Clock size={12} />
                        <span>{formatEventWhen(ev)}</span>
                      </p>
                    </div>

                    <div className="flex items-center gap-2 pt-2 border-t border-slate-200/70 dark:border-navy-800">
                      <button
                        type="button"
                        onClick={() => {
                          const { dateIso, timeStr } = extractDateIsoAndTime(ev);
                          setEventDraftModal({
                            mode: 'update',
                            eventId: ev.id,
                            originalSummary: ev.summary || '(Untitled Event)',
                            title: ev.summary || '',
                            description: ev.description || '',
                            dateIso,
                            timeStr,
                            attendeeEmail: '',
                          });
                        }}
                        className="flex-1 inline-flex items-center justify-center gap-1 py-1.5 px-2 rounded-lg text-xs font-medium border border-slate-200 dark:border-navy-700 text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-navy-800"
                      >
                        <Edit3 size={12} />
                        <span>Edit</span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setPendingMutation({
                            type: 'delete',
                            eventId: ev.id,
                            summary: ev.summary || '(Untitled Event)',
                          })
                        }
                        className="flex-1 inline-flex items-center justify-center gap-1 py-1.5 px-2 rounded-lg text-xs font-medium text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20"
                      >
                        <Trash2 size={12} />
                        <span>Delete</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-slate-500 dark:text-slate-400 py-3">
                No upcoming events found on this calendar.
              </p>
            )}
          </div>
        )}
      </div>

      {isBookingMode ? (
        <div className="bg-slate-50 dark:bg-navy-950/20 rounded-3xl p-4 md:p-8 animate-in fade-in slide-in-from-bottom-4">
          <BookingSection
            user={user}
            embedded
            onBooked={() => {
              if (onRefresh) onRefresh();
              setIsBookingMode(false);
            }}
          />
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {bookings.length > 0 ? (
            bookings.map((booking) => (
              <div
                key={booking.id}
                className="bg-white dark:bg-navy-900 border border-slate-200 dark:border-navy-800 p-6 rounded-2xl shadow-sm hover:shadow-md transition-shadow group"
              >
                <div className="flex justify-between items-start mb-6">
                  <div className="p-3 bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 rounded-xl">
                    <Calendar size={24} />
                  </div>
                  <span
                    className={`text-[10px] font-bold px-2.5 py-1 rounded-full uppercase tracking-wider ${getStatusStyle(
                      booking.status
                    )}`}
                  >
                    {booking.status}
                  </span>
                </div>

                <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-1">
                  {booking.serviceType}
                </h3>
                <div className="space-y-2 mb-6">
                  <div className="flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400">
                    <Clock size={16} />
                    <span>
                      {booking.date} at {booking.time}
                    </span>
                  </div>
                  {isAdmin && (
                    <div className="flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400">
                      <UserIcon size={16} />
                      <span>Client: {booking.clientName}</span>
                    </div>
                  )}
                </div>

                {booking.status !== 'Cancelled' && (
                  confirmCancelId === booking.id ? (
                    <div className="flex items-center gap-2 pt-4 border-t border-slate-100 dark:border-navy-800">
                      <button
                        type="button"
                        disabled={isSavingAction}
                        onClick={() => handleCancelBooking(booking.id)}
                        className="flex-1 text-xs font-bold py-2 px-3 rounded-lg bg-red-600 hover:bg-red-700 text-white transition-colors"
                      >
                        Confirm Cancel
                      </button>
                      <button
                        type="button"
                        disabled={isSavingAction}
                        onClick={() => setConfirmCancelId(null)}
                        className="flex-1 text-xs font-bold py-2 px-3 rounded-lg border border-slate-200 dark:border-navy-700 text-slate-600 dark:text-slate-300"
                      >
                        Keep
                      </button>
                    </div>
                  ) : (
                    <div className="flex flex-wrap gap-2 pt-4 border-t border-slate-100 dark:border-navy-800">
                      <button
                        type="button"
                        onClick={() =>
                          downloadCalendarInvite({
                            title: `Bonniface: ${booking.serviceType}`,
                            date: booking.date,
                            time: booking.time,
                          })
                        }
                        title="Download .ics Calendar Invite"
                        className="text-xs font-bold py-2 px-2.5 rounded-lg border border-slate-200 dark:border-navy-700 text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-navy-800 transition-colors flex items-center gap-1"
                      >
                        <Download size={13} />
                        <span>.ics</span>
                      </button>
                      {calendarToken && (
                        <button
                          type="button"
                          onClick={() =>
                            setPendingMutation({
                              type: 'create',
                              title: `Bonniface: ${booking.serviceType}`,
                              description: `Consultation booking (${booking.clientName}) via Bonniface Portal`,
                              dateIso: booking.date,
                              timeStr: booking.time,
                              attendeeEmail: CONTACT_INFO.email,
                            })
                          }
                          className="text-xs font-bold py-2 px-2.5 rounded-lg bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 text-blue-600 dark:text-blue-300 hover:bg-blue-100 transition-colors"
                        >
                          Sync GCal
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => openReschedule(booking)}
                        className="flex-1 text-xs font-bold py-2 px-3 rounded-lg border border-slate-200 dark:border-navy-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-navy-800 transition-colors"
                      >
                        Reschedule
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmCancelId(booking.id)}
                        className="flex-1 text-xs font-bold py-2 px-3 rounded-lg border border-transparent text-red-500 hover:bg-red-50 dark:hover:bg-red-900/10 transition-colors"
                      >
                        Cancel
                      </button>
                    </div>
                  )
                )}
              </div>
            ))
          ) : (
            <div className="col-span-full py-12 flex flex-col items-center justify-center text-slate-400">
              <Calendar size={48} className="mb-4 opacity-20" />
              <p>No portal bookings scheduled yet.</p>
              {!isAdmin && (
                <button
                  type="button"
                  onClick={() => setIsBookingMode(true)}
                  className="mt-4 text-blue-600 dark:text-blue-400 font-bold hover:underline"
                >
                  Book your first session
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {/* Reschedule Portal Booking Modal */}
      {rescheduleTarget && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Reschedule Booking"
          className="fixed inset-0 z-50 flex items-center justify-center bg-navy-950/80 backdrop-blur-sm p-4"
        >
          <div className="bg-white dark:bg-navy-900 border border-slate-200 dark:border-navy-700 rounded-2xl w-full max-w-md p-6 shadow-2xl space-y-5">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                Reschedule Session
              </h3>
              <button
                type="button"
                onClick={() => setRescheduleTarget(null)}
                aria-label="Close reschedule dialog"
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-900 dark:hover:text-white"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleConfirmReschedule} className="space-y-4">
              <div>
                <label
                  htmlFor="reschedule-date"
                  className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1"
                >
                  New Date
                </label>
                <input
                  id="reschedule-date"
                  type="date"
                  required
                  value={newDate}
                  min={new Date().toISOString().split('T')[0]}
                  onChange={(e) => setNewDate(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-navy-950 border border-slate-200 dark:border-navy-700 rounded-xl px-3 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    Available Time Slots
                  </span>
                  {isLoadingSlots && (
                    <Loader2 size={14} className="animate-spin text-blue-500" />
                  )}
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {availableSlots.map((slot) => (
                    <button
                      key={slot.time}
                      type="button"
                      disabled={!slot.available}
                      onClick={() => setNewTime(slot.time)}
                      className={`py-2 px-3 rounded-xl border text-xs font-semibold transition-all ${
                        !slot.available
                          ? 'opacity-40 line-through cursor-not-allowed border-slate-200 dark:border-navy-800'
                          : newTime === slot.time
                          ? 'bg-blue-600 text-white border-blue-600'
                          : 'border-slate-200 dark:border-navy-700 text-slate-700 dark:text-slate-300 hover:border-blue-400'
                      }`}
                    >
                      {slot.time}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setRescheduleTarget(null)}
                  className="flex-1 py-2.5 rounded-xl border border-slate-200 dark:border-navy-700 text-sm font-semibold text-slate-600 dark:text-slate-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!newDate || !newTime || isSavingAction}
                  className="flex-1 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white text-sm font-semibold flex items-center justify-center gap-2"
                >
                  {isSavingAction && <Loader2 size={16} className="animate-spin" />}
                  <span>Save Time</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Draft Create/Edit Google Calendar Event Modal */}
      {eventDraftModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={
            eventDraftModal.mode === 'create'
              ? 'New Google Calendar Event'
              : 'Edit Google Calendar Event'
          }
          className="fixed inset-0 z-50 flex items-center justify-center bg-navy-950/80 backdrop-blur-sm p-4"
        >
          <div className="bg-white dark:bg-navy-900 border border-slate-200 dark:border-navy-700 rounded-2xl w-full max-w-md p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                {eventDraftModal.mode === 'create'
                  ? 'New Google Calendar Event'
                  : 'Edit Google Calendar Event'}
              </h3>
              <button
                type="button"
                onClick={() => setEventDraftModal(null)}
                aria-label="Close event dialog"
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-900 dark:hover:text-white"
              >
                <X size={18} />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (eventDraftModal.mode === 'create') {
                  setPendingMutation({
                    type: 'create',
                    title: eventDraftModal.title.trim(),
                    description: eventDraftModal.description.trim(),
                    dateIso: eventDraftModal.dateIso,
                    timeStr: eventDraftModal.timeStr,
                    attendeeEmail:
                      eventDraftModal.attendeeEmail.trim() || undefined,
                  });
                } else if (eventDraftModal.eventId) {
                  setPendingMutation({
                    type: 'update',
                    eventId: eventDraftModal.eventId,
                    originalSummary:
                      eventDraftModal.originalSummary || eventDraftModal.title,
                    title: eventDraftModal.title.trim(),
                    description: eventDraftModal.description.trim(),
                    dateIso: eventDraftModal.dateIso,
                    timeStr: eventDraftModal.timeStr,
                  });
                }
                setEventDraftModal(null);
              }}
              className="space-y-4"
            >
              <div>
                <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
                  Event Title *
                </label>
                <input
                  type="text"
                  required
                  value={eventDraftModal.title}
                  onChange={(e) =>
                    setEventDraftModal({ ...eventDraftModal, title: e.target.value })
                  }
                  className="w-full bg-slate-50 dark:bg-navy-950 border border-slate-200 dark:border-navy-700 rounded-xl px-3 py-2.5 text-sm text-slate-900 dark:text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
                    Date *
                  </label>
                  <input
                    type="date"
                    required
                    value={eventDraftModal.dateIso}
                    onChange={(e) =>
                      setEventDraftModal({
                        ...eventDraftModal,
                        dateIso: e.target.value,
                      })
                    }
                    className="w-full bg-slate-50 dark:bg-navy-950 border border-slate-200 dark:border-navy-700 rounded-xl px-3 py-2.5 text-sm text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
                    Time *
                  </label>
                  <input
                    type="time"
                    required
                    value={eventDraftModal.timeStr}
                    onChange={(e) =>
                      setEventDraftModal({
                        ...eventDraftModal,
                        timeStr: e.target.value,
                      })
                    }
                    className="w-full bg-slate-50 dark:bg-navy-950 border border-slate-200 dark:border-navy-700 rounded-xl px-3 py-2.5 text-sm text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              {eventDraftModal.mode === 'create' && (
                <div>
                  <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
                    Guest Email (optional)
                  </label>
                  <input
                    type="email"
                    value={eventDraftModal.attendeeEmail}
                    onChange={(e) =>
                      setEventDraftModal({
                        ...eventDraftModal,
                        attendeeEmail: e.target.value,
                      })
                    }
                    className="w-full bg-slate-50 dark:bg-navy-950 border border-slate-200 dark:border-navy-700 rounded-xl px-3 py-2.5 text-sm text-slate-900 dark:text-white"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
                  Description
                </label>
                <textarea
                  rows={2}
                  value={eventDraftModal.description}
                  onChange={(e) =>
                    setEventDraftModal({
                      ...eventDraftModal,
                      description: e.target.value,
                    })
                  }
                  className="w-full bg-slate-50 dark:bg-navy-950 border border-slate-200 dark:border-navy-700 rounded-xl px-3 py-2 text-sm text-slate-900 dark:text-white resize-none"
                />
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setEventDraftModal(null)}
                  className="flex-1 py-2.5 rounded-xl border border-slate-200 dark:border-navy-700 text-sm font-semibold text-slate-600 dark:text-slate-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold"
                >
                  Review Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Mandatory Explicit Confirmation Dialog for Mutating/Deleting Google Calendar Events */}
      {pendingMutation && (
        <div
          role="alertdialog"
          aria-modal="true"
          aria-label="Confirm Google Calendar Action"
          className="fixed inset-0 z-[60] flex items-center justify-center bg-navy-950/85 backdrop-blur-sm p-4"
        >
          <div className="bg-white dark:bg-navy-900 border border-slate-200 dark:border-navy-700 rounded-2xl w-full max-w-md p-6 shadow-2xl space-y-4">
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">
              {pendingMutation.type === 'delete'
                ? 'Delete Google Calendar Event?'
                : pendingMutation.type === 'update'
                ? 'Update Google Calendar Event?'
                : 'Add Event to Google Calendar?'}
            </h3>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {pendingMutation.type === 'delete'
                ? `Are you sure you want to delete "${pendingMutation.summary}" from your Google Calendar? This action cannot be undone.`
                : pendingMutation.type === 'update'
                ? `Confirm updating "${pendingMutation.originalSummary}" to "${pendingMutation.title}" on ${pendingMutation.dateIso} at ${pendingMutation.timeStr}?`
                : `Confirm creating "${pendingMutation.title}" on your Google Calendar for ${pendingMutation.dateIso} at ${pendingMutation.timeStr}${
                    pendingMutation.attendeeEmail
                      ? ` with invitee ${pendingMutation.attendeeEmail}`
                      : ''
                  }?`}
            </p>
            <div className="flex gap-3 pt-2">
              <button
                type="button"
                disabled={isMutatingCalendar}
                onClick={() => setPendingMutation(null)}
                className="flex-1 py-2.5 rounded-xl border border-slate-200 dark:border-navy-700 text-sm font-semibold text-slate-600 dark:text-slate-300"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isMutatingCalendar}
                onClick={handleExecuteCalendarMutation}
                className={`flex-1 py-2.5 rounded-xl text-white text-sm font-semibold flex items-center justify-center gap-2 ${
                  pendingMutation.type === 'delete'
                    ? 'bg-red-600 hover:bg-red-700'
                    : 'bg-blue-600 hover:bg-blue-700'
                }`}
              >
                {isMutatingCalendar && (
                  <Loader2 size={15} className="animate-spin" />
                )}
                <span>
                  {pendingMutation.type === 'delete'
                    ? 'Delete Event'
                    : 'Confirm'}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default BookingsPage;