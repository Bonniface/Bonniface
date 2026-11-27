import React, { useEffect, useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  Calendar as CalendarIcon,
  Loader2,
  Sparkles,
  AlertCircle,
  Clock,
  Download,
  ExternalLink,
  MessageSquare,
} from 'lucide-react';
import * as api from '../lib/api';
import { buildGoogleCalendarUrl, downloadCalendarInvite } from '../lib/calendar';
import { CONTACT_INFO } from '../constants';
import {
  connectGoogleCalendar,
  getCalendarAccessToken,
  subscribeCalendarAccessToken,
} from '../src/lib/firebase';
import {
  BusyPeriod,
  createGoogleCalendarEvent,
  doesSlotOverlapBusy,
  getCalendarBusyPeriods,
} from '../lib/googleCalendar';
import { User } from '../types';

interface BookingSectionProps {
  user: User | null;
  onBooked?: () => void;
  embedded?: boolean;
}

const WEEKDAYS = [
  { short: 'S', label: 'Sunday' },
  { short: 'M', label: 'Monday' },
  { short: 'T', label: 'Tuesday' },
  { short: 'W', label: 'Wednesday' },
  { short: 'T', label: 'Thursday' },
  { short: 'F', label: 'Friday' },
  { short: 'S', label: 'Saturday' },
];

const SERVICE_TYPES = [
  'Strategy Consultation',
  'AI Architecture Review',
  'Data Science Scoping',
  'Web App Discovery Call',
];

function toIsoDate(year: number, monthZeroBased: number, day: number): string {
  const m = String(monthZeroBased + 1).padStart(2, '0');
  const d = String(day).padStart(2, '0');
  return `${year}-${m}-${d}`;
}

function formatReadableDate(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  if (!y || !m || !d) return iso;
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
}

const BookingSection: React.FC<BookingSectionProps> = ({
  user,
  onBooked,
  embedded = false,
}) => {
  const today = useMemo(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), now.getDate());
  }, []);

  const [viewYear, setViewYear] = useState(today.getFullYear());
  const [viewMonth, setViewMonth] = useState(today.getMonth());
  const [selectedDateIso, setSelectedDateIso] = useState<string>(() =>
    toIsoDate(today.getFullYear(), today.getMonth(), today.getDate())
  );

  const [slots, setSlots] = useState<api.AvailabilitySlot[]>([]);
  const [isLoadingSlots, setIsLoadingSlots] = useState(false);
  const [slotsError, setSlotsError] = useState<string | null>(null);
  const [selectedTime, setSelectedTime] = useState<string | null>(null);

  const [clientName, setClientName] = useState(user?.name || '');
  const [clientEmail, setClientEmail] = useState(user?.email || '');
  const [clientPhone, setClientPhone] = useState('');
  const [serviceType, setServiceType] = useState(SERVICE_TYPES[0]);
  const [notes, setNotes] = useState('');

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [calendarToken, setCalendarToken] = useState<string | null>(() =>
    getCalendarAccessToken()
  );
  const [gcalBusyPeriods, setGcalBusyPeriods] = useState<BusyPeriod[]>([]);
  const [confirmGcalSyncOpen, setConfirmGcalSyncOpen] = useState(false);
  const [isSyncingGcal, setIsSyncingGcal] = useState(false);
  const [gcalSyncDone, setGcalSyncDone] = useState(false);
  const [gcalError, setGcalError] = useState<string | null>(null);
  const [confirmationInfo, setConfirmationInfo] = useState<{
    date: string;
    time: string;
    serviceType: string;
    channelsSummary: string;
  } | null>(null);

  useEffect(() => {
    return subscribeCalendarAccessToken((token) => setCalendarToken(token));
  }, []);

  useEffect(() => {
    if (user) {
      setClientName(user.name || '');
      setClientEmail(user.email || '');
    }
  }, [user]);

  useEffect(() => {
    let active = true;
    setIsLoadingSlots(true);
    setSlotsError(null);
    setSelectedTime(null);
    Promise.all([
      api.fetchAvailability(selectedDateIso),
      calendarToken
        ? getCalendarBusyPeriods(calendarToken, selectedDateIso).catch(() => [])
        : Promise.resolve([] as BusyPeriod[]),
    ])
      .then(([fetched, busy]) => {
        if (active) {
          setSlots(fetched);
          setGcalBusyPeriods(busy);
        }
      })
      .catch((err: any) => {
        if (active) setSlotsError(err?.message || 'Unable to load available times.');
      })
      .finally(() => {
        if (active) setIsLoadingSlots(false);
      });
    return () => {
      active = false;
    };
  }, [selectedDateIso, calendarToken]);

  const monthMeta = useMemo(() => {
    const firstDayOfMonth = new Date(viewYear, viewMonth, 1).getDay();
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const label = new Date(viewYear, viewMonth, 1).toLocaleDateString('en-US', {
      month: 'long',
      year: 'numeric',
    });
    return { firstDayOfMonth, daysInMonth, label };
  }, [viewYear, viewMonth]);

  const isPrevMonthDisabled =
    viewYear < today.getFullYear() ||
    (viewYear === today.getFullYear() && viewMonth <= today.getMonth());

  const handlePrevMonth = () => {
    if (isPrevMonthDisabled) return;
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const handleDayKeyDown = (e: React.KeyboardEvent, day: number) => {
    let delta = 0;
    if (e.key === 'ArrowRight') delta = 1;
    else if (e.key === 'ArrowLeft') delta = -1;
    else if (e.key === 'ArrowDown') delta = 7;
    else if (e.key === 'ArrowUp') delta = -7;
    if (delta === 0) return;

    e.preventDefault();
    const candidate = new Date(viewYear, viewMonth, day + delta);
    if (candidate < today) return;

    setViewYear(candidate.getFullYear());
    setViewMonth(candidate.getMonth());
    setSelectedDateIso(
      toIsoDate(candidate.getFullYear(), candidate.getMonth(), candidate.getDate())
    );
  };

  const handleBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);

    if (!selectedTime) {
      setSubmitError('Please select an available time slot.');
      return;
    }
    if (!clientName.trim() || !clientEmail.trim()) {
      setSubmitError('Please provide your name and email address for confirmation.');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await api.createPublicBooking({
        clientName: clientName.trim(),
        clientEmail: clientEmail.trim(),
        clientPhone: clientPhone.trim() || undefined,
        bookingDate: selectedDateIso,
        bookingTime: selectedTime,
        serviceType,
        notes: notes.trim() || undefined,
      });

      setConfirmationInfo({
        date: res.booking.date,
        time: res.booking.time,
        serviceType: res.booking.serviceType,
        channelsSummary: res.confirmation.channelsSummary,
      });

      // Refresh slot state so the booked slot shows unavailable if user books another
      const updatedSlots = await api.fetchAvailability(selectedDateIso);
      setSlots(updatedSlots);
      if (onBooked) onBooked();
    } catch (err: any) {
      setSubmitError(err?.message || 'Booking failed. Please try another time slot.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (confirmationInfo) {
    return (
      <div className="bg-white dark:bg-navy-900 rounded-3xl p-8 md:p-12 shadow-2xl border border-slate-100 dark:border-navy-800 flex flex-col items-center justify-center text-center animate-in zoom-in duration-300 max-w-xl mx-auto">
        <div className="w-20 h-20 bg-emerald-100 dark:bg-emerald-500/20 rounded-full flex items-center justify-center text-emerald-600 dark:text-emerald-400 mb-6">
          <CheckCircle2 size={44} />
        </div>
        <h3 className="text-2xl font-bold text-slate-900 dark:text-white mb-2">
          Booking Confirmed!
        </h3>
        <p className="text-slate-600 dark:text-slate-300 max-w-sm mx-auto mb-2">
          Your <span className="font-semibold">{confirmationInfo.serviceType}</span> is scheduled for{' '}
          <span className="font-semibold">{formatReadableDate(confirmationInfo.date)}</span> at{' '}
          <span className="font-semibold">{confirmationInfo.time}</span>.
        </p>
        <p className="text-xs text-slate-500 dark:text-slate-400 mb-6">
          {confirmationInfo.channelsSummary}
        </p>
        <div className="flex flex-wrap justify-center gap-3 mb-6">
          <button
            type="button"
            disabled={gcalSyncDone || isSyncingGcal}
            onClick={async () => {
              setGcalError(null);
              if (!calendarToken) {
                try {
                  await connectGoogleCalendar();
                } catch (err: any) {
                  setGcalError(
                    err?.message || 'Could not connect Google Calendar. Please try again.'
                  );
                  return;
                }
              }
              setConfirmGcalSyncOpen(true);
            }}
            className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-emerald-600 text-white rounded-xl text-xs font-semibold transition-colors"
          >
            <CalendarIcon size={14} />
            <span>
              {gcalSyncDone
                ? 'Added to Google Calendar'
                : 'Save to Google Calendar'}
            </span>
          </button>
          <button
            type="button"
            onClick={() =>
              downloadCalendarInvite({
                title: `Bonniface: ${confirmationInfo.serviceType}`,
                date: confirmationInfo.date,
                time: confirmationInfo.time,
              })
            }
            className="inline-flex items-center gap-2 px-4 py-2 bg-slate-100 dark:bg-navy-800 hover:bg-slate-200 dark:hover:bg-navy-700 text-slate-800 dark:text-white rounded-xl text-xs font-semibold transition-colors"
          >
            <Download size={14} />
            <span>Download .ics Invite</span>
          </button>
          <a
            href={buildGoogleCalendarUrl({
              title: `Bonniface: ${confirmationInfo.serviceType}`,
              date: confirmationInfo.date,
              time: confirmationInfo.time,
            })}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-4 py-2 bg-slate-100 dark:bg-navy-800 hover:bg-slate-200 dark:hover:bg-navy-700 text-slate-800 dark:text-white rounded-xl text-xs font-semibold transition-colors"
          >
            <ExternalLink size={14} />
            <span>Open Calendar Link</span>
          </a>
          <a
            href={`${CONTACT_INFO.whatsappUrl}?text=${encodeURIComponent(
              `Hi Bonniface, I just booked a ${confirmationInfo.serviceType} session for ${confirmationInfo.date} at ${confirmationInfo.time}.`
            )}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 rounded-xl text-xs font-semibold transition-colors"
          >
            <MessageSquare size={14} />
            <span>Confirm on WhatsApp</span>
          </a>
        </div>

        {gcalError && (
          <div
            role="alert"
            className="w-full mb-4 p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-500 text-xs flex items-center justify-center gap-2"
          >
            <AlertCircle size={14} className="shrink-0" />
            <span>{gcalError}</span>
          </div>
        )}

        {confirmGcalSyncOpen && (
          <div
            role="alertdialog"
            aria-modal="true"
            aria-label="Confirm adding event to Google Calendar"
            className="fixed inset-0 z-[70] flex items-center justify-center bg-navy-950/80 backdrop-blur-sm p-4"
          >
            <div className="bg-white dark:bg-navy-900 border border-slate-200 dark:border-navy-700 rounded-2xl w-full max-w-md p-6 shadow-2xl text-left space-y-4">
              <h4 className="text-lg font-bold text-slate-900 dark:text-white">
                Add Booking to Google Calendar?
              </h4>
              <p className="text-sm text-slate-600 dark:text-slate-300">
                Confirm adding &ldquo;Bonniface: {confirmationInfo.serviceType}&rdquo; on{' '}
                {formatReadableDate(confirmationInfo.date)} at {confirmationInfo.time}{' '}
                to your primary Google Calendar with guest {CONTACT_INFO.email}.
              </p>
              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  disabled={isSyncingGcal}
                  onClick={() => setConfirmGcalSyncOpen(false)}
                  className="flex-1 py-2.5 rounded-xl border border-slate-200 dark:border-navy-700 text-sm font-semibold text-slate-600 dark:text-slate-300"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={isSyncingGcal}
                  onClick={async () => {
                    const token = getCalendarAccessToken();
                    if (!token) {
                      setGcalError('Google Calendar session expired. Please reconnect and try again.');
                      setConfirmGcalSyncOpen(false);
                      return;
                    }
                    setIsSyncingGcal(true);
                    setGcalError(null);
                    try {
                      await createGoogleCalendarEvent(token, {
                        summary: `Bonniface: ${confirmationInfo.serviceType}`,
                        description: `Strategy consultation with Bonniface (${CONTACT_INFO.email} / ${CONTACT_INFO.phoneDisplay})`,
                        dateIso: confirmationInfo.date,
                        timeStr: confirmationInfo.time,
                        attendeeEmail: CONTACT_INFO.email,
                      });
                      setGcalSyncDone(true);
                    } catch (err: any) {
                      setGcalError(
                        err?.message || 'Unable to add event to Google Calendar. Please try again.'
                      );
                    } finally {
                      setIsSyncingGcal(false);
                      setConfirmGcalSyncOpen(false);
                    }
                  }}
                  className="flex-1 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold flex items-center justify-center gap-2"
                >
                  {isSyncingGcal && <Loader2 size={14} className="animate-spin" />}
                  <span>Confirm Event</span>
                </button>
              </div>
            </div>
          </div>
        )}

        <button
          type="button"
          onClick={() => {
            setConfirmationInfo(null);
            setGcalSyncDone(false);
            setGcalError(null);
            setSelectedTime(null);
            setNotes('');
          }}
          className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-sm font-bold transition-colors"
        >
          Book Another Session
        </button>
      </div>
    );
  }

  return (
    <div
      className={`grid lg:grid-cols-2 gap-12 lg:gap-16 items-start ${
        embedded ? 'p-0' : 'py-24 px-6 max-w-7xl mx-auto'
      }`}
    >
      <div className="space-y-8">
        <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold text-slate-900 dark:text-white leading-tight">
          Simple Online Booking
        </h2>
        <p className="text-base sm:text-lg text-slate-600 dark:text-slate-400 leading-relaxed max-w-md">
          Skip the phone tag. Pick any open date and time directly from our live schedule and lock in your consultation in under two minutes.
        </p>

        <div className="space-y-6">
          <div className="flex items-start gap-4">
            <div className="w-10 h-10 rounded-full bg-emerald-100 dark:bg-emerald-500/20 flex items-center justify-center text-emerald-600 dark:text-emerald-400 shrink-0">
              <CheckCircle2 size={22} />
            </div>
            <div>
              <h4 className="font-bold text-slate-900 dark:text-white">
                Instant Confirmation &amp; Calendar Invite
              </h4>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Download a free calendar invite (.ics / Google Calendar) and get instant portal confirmation right after booking.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-4">
            <div className="w-10 h-10 rounded-full bg-blue-100 dark:bg-blue-500/20 flex items-center justify-center text-blue-600 dark:text-blue-400 shrink-0">
              <CalendarIcon size={22} />
            </div>
            <div>
              <h4 className="font-bold text-slate-900 dark:text-white">
                Flexible Rescheduling
              </h4>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Need to adjust? Reschedule or cancel anytime from your client portal.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Interactive Calendar & Form */}
      <form
        onSubmit={handleBooking}
        className="bg-white dark:bg-navy-900 rounded-3xl shadow-2xl p-6 md:p-8 border border-slate-200 dark:border-navy-800 space-y-6"
      >
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={handlePrevMonth}
            disabled={isPrevMonthDisabled}
            aria-label="Previous month"
            className="p-2 hover:bg-slate-100 dark:hover:bg-navy-800 rounded-full text-slate-500 dark:text-slate-300 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
          >
            <ChevronLeft size={20} />
          </button>
          <h3 className="font-bold text-slate-900 dark:text-white text-lg">
            {monthMeta.label}
          </h3>
          <button
            type="button"
            onClick={handleNextMonth}
            aria-label="Next month"
            className="p-2 hover:bg-slate-100 dark:hover:bg-navy-800 rounded-full text-slate-500 dark:text-slate-300 transition-colors"
          >
            <ChevronRight size={20} />
          </button>
        </div>

        <div
          role="grid"
          aria-label={`Calendar for ${monthMeta.label}`}
          className="grid grid-cols-7 gap-y-2 text-center"
        >
          {WEEKDAYS.map((d, idx) => (
            <div
              key={`weekday-${idx}`}
              aria-label={d.label}
              className="text-xs font-bold text-slate-400 py-2"
            >
              {d.short}
            </div>
          ))}
          {Array.from({ length: monthMeta.firstDayOfMonth }).map((_, i) => (
            <div key={`empty-${i}`} />
          ))}
          {Array.from({ length: monthMeta.daysInMonth }, (_, i) => i + 1).map(
            (day) => {
              const iso = toIsoDate(viewYear, viewMonth, day);
              const dateObj = new Date(viewYear, viewMonth, day);
              const isPast = dateObj < today;
              const isSelected = selectedDateIso === iso;
              const isToday =
                iso ===
                toIsoDate(today.getFullYear(), today.getMonth(), today.getDate());

              return (
                <button
                  key={iso}
                  type="button"
                  disabled={isPast}
                  onClick={() => setSelectedDateIso(iso)}
                  onKeyDown={(e) => handleDayKeyDown(e, day)}
                  aria-label={`Select ${formatReadableDate(iso)}`}
                  aria-pressed={isSelected}
                  className={`w-10 h-10 rounded-full flex items-center justify-center text-sm font-medium transition-all mx-auto focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                    isPast
                      ? 'text-slate-300 dark:text-slate-700 cursor-not-allowed'
                      : isSelected
                      ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/30 scale-105'
                      : isToday
                      ? 'border border-blue-500 text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-navy-800'
                      : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-navy-800'
                  }`}
                >
                  {day}
                </button>
              );
            }
          )}
        </div>

        {/* Live Availability Slots */}
        <div className="border-t border-slate-100 dark:border-navy-800 pt-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs text-slate-500 dark:text-slate-400 font-bold uppercase tracking-wider">
              Available times for {formatReadableDate(selectedDateIso)}
            </p>
            {isLoadingSlots && (
              <Loader2 className="animate-spin text-blue-500" size={14} />
            )}
          </div>

          {slotsError ? (
            <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-500 text-xs flex items-center gap-2">
              <AlertCircle size={14} />
              <span>{slotsError}</span>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {slots.map((slot) => {
                const isBusyInGcal =
                  calendarToken &&
                  doesSlotOverlapBusy(selectedDateIso, slot.time, gcalBusyPeriods);
                const slotDisabled =
                  !slot.available || Boolean(isBusyInGcal) || isLoadingSlots;
                return (
                  <button
                    key={slot.time}
                    type="button"
                    disabled={slotDisabled}
                    onClick={() => setSelectedTime(slot.time)}
                    aria-pressed={selectedTime === slot.time}
                    title={
                      isBusyInGcal
                        ? 'Conflicts with an event on your Google Calendar'
                        : undefined
                    }
                    className={`py-2.5 px-3 rounded-xl border text-xs sm:text-sm font-semibold transition-all flex items-center justify-center gap-1.5 ${
                      !slot.available || isBusyInGcal
                        ? 'border-slate-100 dark:border-navy-800 bg-slate-50 dark:bg-navy-950/50 text-slate-400 dark:text-slate-600 line-through cursor-not-allowed'
                        : selectedTime === slot.time
                        ? 'bg-blue-50 dark:bg-blue-900/30 border-blue-600 text-blue-600 dark:text-blue-300'
                        : 'border-slate-200 dark:border-navy-700 text-slate-700 dark:text-slate-300 hover:border-blue-400 dark:hover:border-navy-500'
                    }`}
                  >
                    <Clock size={13} />
                    <span>{slot.time}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Booking Details */}
        <div className="border-t border-slate-100 dark:border-navy-800 pt-5 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="booking-service"
                className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1"
              >
                Session Type
              </label>
              <select
                id="booking-service"
                value={serviceType}
                onChange={(e) => setServiceType(e.target.value)}
                className="w-full bg-slate-50 dark:bg-navy-950 border border-slate-200 dark:border-navy-700 rounded-xl px-3 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                {SERVICE_TYPES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label
                htmlFor="booking-phone"
                className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1"
              >
                Phone / WhatsApp (optional)
              </label>
              <input
                id="booking-phone"
                type="tel"
                value={clientPhone}
                onChange={(e) => setClientPhone(e.target.value)}
                placeholder="+1 555 234 5678"
                className="w-full bg-slate-50 dark:bg-navy-950 border border-slate-200 dark:border-navy-700 rounded-xl px-3 py-2.5 text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          {!user && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="booking-name"
                  className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1"
                >
                  Your Name *
                </label>
                <input
                  id="booking-name"
                  type="text"
                  required
                  value={clientName}
                  onChange={(e) => setClientName(e.target.value)}
                  placeholder="Alex Rivera"
                  className="w-full bg-slate-50 dark:bg-navy-950 border border-slate-200 dark:border-navy-700 rounded-xl px-3 py-2.5 text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label
                  htmlFor="booking-email"
                  className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1"
                >
                  Email Address *
                </label>
                <input
                  id="booking-email"
                  type="email"
                  required
                  value={clientEmail}
                  onChange={(e) => setClientEmail(e.target.value)}
                  placeholder="alex@company.com"
                  className="w-full bg-slate-50 dark:bg-navy-950 border border-slate-200 dark:border-navy-700 rounded-xl px-3 py-2.5 text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>
          )}

          <div>
            <label
              htmlFor="booking-notes"
              className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1"
            >
              Agenda / Topic (optional)
            </label>
            <input
              id="booking-notes"
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Discussing AI chatbot scope or ML roadmap"
              className="w-full bg-slate-50 dark:bg-navy-950 border border-slate-200 dark:border-navy-700 rounded-xl px-3 py-2.5 text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {submitError && (
            <div
              role="alert"
              className="p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-500 text-xs flex items-center gap-2"
            >
              <AlertCircle size={14} className="shrink-0" />
              <span>{submitError}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={!selectedTime || isSubmitting}
            className="w-full bg-blue-600 hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold py-3.5 rounded-xl shadow-lg shadow-blue-600/25 transition-all flex items-center justify-center gap-2"
          >
            {isSubmitting ? (
              <Loader2 className="animate-spin" size={18} />
            ) : (
              <>
                <Sparkles size={18} />
                <span>Confirm Booking</span>
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
};

export default BookingSection;