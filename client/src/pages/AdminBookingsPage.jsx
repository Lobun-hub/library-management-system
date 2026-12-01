import { useEffect, useState } from 'react';
import AdminNav from '../components/AdminNav.jsx';
import { api, getErrorMessage } from '../api.js';

function dateLabel(value) {
  return new Date(value).toLocaleDateString(undefined, { timeZone: 'UTC' });
}

function AdminBookingsPage() {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [retry, setRetry] = useState(0);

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

  return (
    <section className="collection-page">
      <div className="collection-inner admin-management-layout">
        <p className="eyebrow">
          <span /> LIBRARIAN WORKSPACE
        </p>
        <AdminNav />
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
        ) : bookings.length === 0 ? (
          <div className="collection-empty">
            <h2>No bookings yet.</h2>
            <p>Patron study space reservations will appear here.</p>
          </div>
        ) : (
          <div className="admin-record-list">
            {bookings.map((booking) => (
              <article className="admin-record-card" key={booking.id}>
                <div className="admin-record-heading">
                  <div>
                    <p className="admin-record-kicker">
                      {dateLabel(booking.date)} · {booking.startTime}–
                      {booking.endTime}
                    </p>
                    <h2>{booking.space?.name || 'Study space'}</h2>
                    <p className="admin-record-subtitle">
                      {booking.space?.detail}
                    </p>
                  </div>
                  <span
                    className={`admin-status admin-status-${booking.status.toLowerCase()}`}
                  >
                    {booking.status}
                  </span>
                </div>
                <div className="admin-record-details">
                  <span>
                    Patron: {booking.user?.name || 'Unknown patron'}
                    {booking.user?.email && ` · ${booking.user.email}`}
                  </span>
                </div>
                {booking.status === 'CONFIRMED' && (
                  <div className="admin-record-actions">
                    <button
                      className="button button-danger"
                      disabled={busyId === booking.id}
                      onClick={() => cancelBooking(booking)}
                      type="button"
                    >
                      {busyId === booking.id
                        ? 'Cancelling...'
                        : 'Cancel booking'}
                    </button>
                  </div>
                )}
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

export default AdminBookingsPage;
