import { useEffect, useState } from 'react';
import AdminNav from '../components/AdminNav.jsx';
import { api, getErrorMessage } from '../api.js';

function dateInputValue(value) {
  return value ? new Date(value).toISOString().slice(0, 10) : '';
}

function dateLabel(value) {
  return value
    ? new Date(value).toLocaleDateString(undefined, { timeZone: 'UTC' })
    : 'Not set';
}

function AdminBorrowRequestsPage() {
  const [requests, setRequests] = useState([]);
  const [dueDates, setDueDates] = useState({});
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    async function loadRequests() {
      try {
        const { data } = await api.get('/admin/borrow-requests', {
          signal: controller.signal,
        });
        setRequests(data);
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

    loadRequests();
    return () => controller.abort();
  }, [retry]);

  async function updateStatus(request, status) {
    const dueDate =
      dueDates[request.id] ?? dateInputValue(request.dueDate);
    if (['APPROVED', 'BORROWED'].includes(status) && !dueDate) {
      setError('Set a due date before approving or lending this book.');
      setMessage('');
      return;
    }

    setBusyId(request.id);
    setError('');
    setMessage('');
    try {
      const { data } = await api.patch(
        `/admin/borrow-requests/${encodeURIComponent(request.id)}`,
        {
          status,
          ...(['APPROVED', 'BORROWED'].includes(status) && { dueDate }),
        },
      );
      setRequests((current) =>
        current.map((item) =>
          item.id === request.id ? { ...item, ...data } : item,
        ),
      );
      setMessage(
        status === 'RETURNED'
          ? `Return recorded. Fine calculated: ${data.fineAmount}.`
          : `Borrow request updated to ${status.toLowerCase()}.`,
      );
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setBusyId('');
    }
  }

  function actionsFor(request) {
    switch (request.status) {
      case 'REQUESTED':
        return (
          <>
            <button
              className="button button-dark"
              disabled={busyId === request.id}
              onClick={() => updateStatus(request, 'APPROVED')}
              type="button"
            >
              Approve
            </button>
            <button
              className="button button-danger"
              disabled={busyId === request.id}
              onClick={() => updateStatus(request, 'CANCELLED')}
              type="button"
            >
              Reject
            </button>
          </>
        );
      case 'APPROVED':
        return (
          <>
            <button
              className="button button-dark"
              disabled={busyId === request.id}
              onClick={() => updateStatus(request, 'BORROWED')}
              type="button"
            >
              Mark borrowed
            </button>
            <button
              className="button button-danger"
              disabled={busyId === request.id}
              onClick={() => updateStatus(request, 'CANCELLED')}
              type="button"
            >
              Cancel request
            </button>
          </>
        );
      case 'BORROWED':
        return (
          <>
            {request.dueDate &&
              dateInputValue(request.dueDate) <
                new Date().toISOString().slice(0, 10) && (
                <button
                  className="button button-outline"
                  disabled={busyId === request.id}
                  onClick={() => updateStatus(request, 'OVERDUE')}
                  type="button"
                >
                  Mark overdue
                </button>
              )}
            <button
              className="button button-dark"
              disabled={busyId === request.id}
              onClick={() => updateStatus(request, 'RETURNED')}
              type="button"
            >
              Mark returned
            </button>
          </>
        );
      case 'OVERDUE':
        return (
          <button
            className="button button-dark"
            disabled={busyId === request.id}
            onClick={() => updateStatus(request, 'RETURNED')}
            type="button"
          >
            Mark returned
          </button>
        );
      default:
        return <span className="admin-terminal-note">No further actions</span>;
    }
  }

  return (
    <section className="collection-page">
      <div className="collection-inner admin-management-layout">
        <p className="eyebrow">
          <span /> LIBRARIAN WORKSPACE
        </p>
        <AdminNav />
        <h1 className="admin-page-title">Borrow requests</h1>
        <p className="admin-page-intro">
          Review requests, set due dates, record loans and returns. Fines are
          calculated when a return is recorded.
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
            Loading borrow requests...
          </div>
        ) : error && requests.length === 0 ? (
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
        ) : requests.length === 0 ? (
          <div className="collection-empty">
            <h2>No borrow requests yet.</h2>
            <p>New patron requests will appear here.</p>
          </div>
        ) : (
          <div className="admin-record-list">
            {requests.map((request) => (
              <article className="admin-record-card" key={request.id}>
                <div className="admin-record-heading">
                  <div>
                    <p className="admin-record-kicker">
                      Requested {dateLabel(request.requestDate)}
                    </p>
                    <h2>{request.bookTitle}</h2>
                    <p className="admin-record-subtitle">
                      {request.bookAuthor}
                    </p>
                  </div>
                  <span
                    className={`admin-status admin-status-${request.status.toLowerCase()}`}
                  >
                    {request.status}
                  </span>
                </div>
                <div className="admin-record-details">
                  <span>
                    Patron: {request.user?.name || 'Unknown patron'}
                    {request.user?.email && ` · ${request.user.email}`}
                  </span>
                  <span>Due: {dateLabel(request.dueDate)}</span>
                  {request.status === 'RETURNED' && (
                    <span>Fine: {request.fineAmount}</span>
                  )}
                </div>
                {['REQUESTED', 'APPROVED'].includes(request.status) && (
                  <label className="admin-due-date">
                    Due date
                    <input
                      min={new Date().toISOString().slice(0, 10)}
                      onChange={(event) =>
                        setDueDates((current) => ({
                          ...current,
                          [request.id]: event.target.value,
                        }))
                      }
                      type="date"
                      value={
                        dueDates[request.id] ??
                        dateInputValue(request.dueDate)
                      }
                    />
                  </label>
                )}
                <div className="admin-record-actions">
                  {actionsFor(request)}
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

export default AdminBorrowRequestsPage;
