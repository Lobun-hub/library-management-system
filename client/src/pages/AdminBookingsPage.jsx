import { useEffect, useState } from 'react';
import { api, getErrorMessage } from '../api.js';

function startOfWeek(date) {
  const start = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  start.setDate(start.getDate() - ((start.getDay() + 6) % 7));
  return start;
}

function dateKey(date) {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, '0'),
    String(date.getDate()).padStart(2, '0'),
  ].join('-');
}

function bookingDateKey(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '' : date.toISOString().slice(0, 10);
}

function weekRangeLabel(start, end) {
  const startOptions = { month: 'short', day: 'numeric' };
  if (start.getFullYear() !== end.getFullYear()) {
    startOptions.year = 'numeric';
  }
  const endOptions = { month: 'short', day: 'numeric', year: 'numeric' };
  return `${start.toLocaleDateString(undefined, startOptions)} – ${end.toLocaleDateString(undefined, endOptions)}`;
}

function AdminBookingsPage() {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [retry, setRetry] = useState(0);
  const [weekStart, setWeekStart] = useState(() => startOfWeek(new Date()));
  const weekDays = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(weekStart);
    date.setDate(date.getDate() + index);
    return date;
  });
  const weekEnd = weekDays[weekDays.length - 1];
  const [todayKey] = useState(() => dateKey(new Date()));

  useEffect(() => {
    const controller = new AbortController();
    async function loadBookings() {
      try {
        const { data } = await api.get('/admin/bookings', {
          signal: controller.signal,
        });
        setBookings(data);
        setError('');
      } catch (requestError) {
        if (!controller.signal.aborted) {
          setError(getErrorMessage(requestError));
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadBookings();
    return () => controller.abort();
  }, [retry]);

  async function cancelBooking(booking) {
    if (
      !window.confirm(
        `Cancel ${booking.space?.name || 'this booking'} for ${booking.user?.name || 'this patron'}?`,
      )
    ) {
      return;
    }

    setBusyId(booking.id);
    setError('');
    setMessage('');
    try {
      await api.patch(
        `/admin/bookings/${encodeURIComponent(booking.id)}/cancel`,
      );
      setBookings((current) =>
        current.map((item) =>
          item.id === booking.id
            ? { ...item, status: 'CANCELLED' }
            : item,
        ),
      );
      setMessage('Booking cancelled.');
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setBusyId('');
    }
  }

  function changeWeek(amount) {
    setWeekStart((current) => {
      const next = new Date(current);
      next.setDate(next.getDate() + amount * 7);
      return next;
    });
  }

  return (
    <section className="collection-page">
      <div className="collection-inner admin-management-layout">
        <p className="eyebrow">
          <span /> LIBRARIAN WORKSPACE
        </p>
        <h1 className="admin-page-title">Study space bookings</h1>
        <p className="admin-page-intro">
          Review reservations and cancel confirmed bookings when plans change.
        </p>

        {error && (
          <p className="form-message form-error" role="alert">
            {error}
          </p>
        )}
        {message && (
          <p className="form-message form-success" role="status">
            {message}
          </p>
        )}

        {loading ? (
          <div className="detail-loading" role="status">
            Loading bookings...
          </div>
        ) : error && bookings.length === 0 ? (
          <button
            className="button button-outline"
            onClick={() => {
              setLoading(true);
              setRetry((current) => current + 1);
            }}
            type="button"
          >
            Retry
          </button>
        ) : (
          <>
            <section
              aria-labelledby="weekly-booking-calendar-title"
              className="mt-8"
            >
              <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <p className="eyebrow">
                    <span /> WEEKLY OVERVIEW
                  </p>
                  <h2
                    className="text-2xl font-semibold tracking-tight"
                    id="weekly-booking-calendar-title"
                  >
                    Booking calendar
                  </h2>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Confirmed and cancelled reservations by day.
                  </p>
                </div>
                <div
                  aria-label="Calendar week navigation"
                  className="flex items-center gap-2"
                  role="group"
                >
                  <button
                    aria-label="Previous week"
                    className="button button-outline"
                    onClick={() => changeWeek(-1)}
                    type="button"
                  >
                    ←
                  </button>
                  <button
                    className="button button-outline"
                    onClick={() => setWeekStart(startOfWeek(new Date()))}
                    type="button"
                  >
                    This week
                  </button>
                  <button
                    aria-label="Next week"
                    className="button button-outline"
                    onClick={() => changeWeek(1)}
                    type="button"
                  >
                    →
                  </button>
                </div>
              </div>

              <p
                aria-live="polite"
                className="mt-4 text-sm font-medium text-muted-foreground"
              >
                {weekRangeLabel(weekStart, weekEnd)}
              </p>
              <div
                aria-label="Weekly booking calendar"
                className="mt-3 overflow-x-auto rounded-xl border border-border bg-card"
                role="region"
              >
                <div className="grid min-w-[980px] grid-cols-7 divide-x divide-border">
                  {weekDays.map((day) => {
                    const dayKey = dateKey(day);
                    const dayBookings = bookings.filter(
                      (booking) => bookingDateKey(booking.date) === dayKey,
                    );
                    const dayLabel = day.toLocaleDateString(undefined, {
                      weekday: 'long',
                      month: 'short',
                      day: 'numeric',
                    });

                    return (
                      <section
                        aria-label={`Bookings for ${dayLabel}`}
                        className="min-h-52"
                        key={dayKey}
                      >
                        <header
                          className={`border-b border-border px-3 py-3 ${dayKey === todayKey ? 'bg-primary/5' : 'bg-muted/40'}`}
                        >
                          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                            {day.toLocaleDateString(undefined, {
                              weekday: 'short',
                            })}
                          </p>
                          <p className="mt-1 text-lg font-semibold">
                            {day.toLocaleDateString(undefined, {
                              month: 'short',
                              day: 'numeric',
                            })}
                          </p>
                        </header>
                        <div className="space-y-2 p-2">
                          {dayBookings.length === 0 ? (
                            <p className="px-1 py-2 text-xs text-muted-foreground">
                              No bookings
                            </p>
                          ) : (
                            dayBookings.map((booking) => (
                              <article
                                className={`rounded-lg border p-2.5 ${booking.status === 'CONFIRMED' ? 'border-emerald-200 bg-emerald-50/70 dark:border-emerald-900 dark:bg-emerald-950/30' : 'border-border bg-muted/50 text-muted-foreground'}`}
                                key={booking.id}
                              >
                                <p className="text-xs font-semibold">
                                  <time
                                    dateTime={`${dayKey}T${booking.startTime}`}
                                  >
                                    {booking.startTime}–{booking.endTime}
                                  </time>
                                </p>
                                <h3 className="mt-1 text-sm font-semibold text-foreground">
                                  {booking.space?.name || 'Study space'}
                                </h3>
                                <p className="mt-1 text-xs text-muted-foreground">
                                  {booking.user?.name || 'Unknown patron'}
                                </p>
                                <span
                                  className={`mt-2 inline-flex rounded-full px-2 py-0.5 text-[10px] font-semibold ${booking.status === 'CONFIRMED' ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-200' : 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300'}`}
                                >
                                  {booking.status}
                                </span>
                                {booking.status === 'CONFIRMED' && (
                                  <button
                                    className="mt-2 block text-xs font-medium text-danger underline underline-offset-2 disabled:opacity-60"
                                    disabled={busyId === booking.id}
                                    onClick={() => cancelBooking(booking)}
                                    type="button"
                                  >
                                    {busyId === booking.id
                                      ? 'Cancelling...'
                                      : 'Cancel booking'}
                                  </button>
                                )}
                              </article>
                            ))
                          )}
                        </div>
                      </section>
                    );
                  })}
                </div>
              </div>
            </section>

            {bookings.length === 0 && (
              <div className="collection-empty">
                <h2>No bookings yet.</h2>
                <p>Patron study space reservations will appear here.</p>
              </div>
            )}
          </>
        )}
      </div>
    </section>
  );
}

export default AdminBookingsPage;
