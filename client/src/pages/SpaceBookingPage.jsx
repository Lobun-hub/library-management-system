import { useState } from 'react';
import { api, getErrorMessage } from '../api.js';

const studySpaces = [
  { id: 'quiet-room', name: 'Quiet Study Room', detail: '1–2 people' },
  {
    id: 'collaboration-table',
    name: 'Collaboration Table',
    detail: 'Up to 4 people',
  },
  { id: 'window-desk', name: 'Window Desk', detail: '1 person' },
];

function getToday() {
  const date = new Date();
  const localDate = new Date(
    date.getTime() - date.getTimezoneOffset() * 60_000,
  );
  return localDate.toISOString().slice(0, 10);
}

function SpaceBookingPage() {
  const [form, setForm] = useState({
    spaceId: '',
    date: '',
    startTime: '',
    endTime: '',
  });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [submitting, setSubmitting] = useState(false);

  function handleChange(event) {
    setError('');
    setSuccess('');
    setForm((current) => ({
      ...current,
      [event.target.name]: event.target.value,
    }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (form.endTime <= form.startTime) {
      setError('Choose an end time later than the start time.');
      return;
    }
    setSubmitting(true);
    setError('');
    setSuccess('');
    try {
      const { data } = await api.post('/users/bookings', form);
      setSuccess(
        `Your request for ${data.spaceName} on ${form.date}, ${form.startTime}–${form.endTime} was submitted.`,
      );
      setForm({ spaceId: '', date: '', startTime: '', endTime: '' });
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="account-page">
      <div className="account-panel booking-panel">
        <p className="eyebrow">
          <span /> PLAN A STUDY SESSION
        </p>
        <h1>Book a study space.</h1>
        <p className="account-intro">
          Choose a space and time to submit your booking request.
        </p>

        <form className="app-form" onSubmit={handleSubmit}>
          <label>
            Study space
            <select
              name="spaceId"
              onChange={handleChange}
              required
              value={form.spaceId}
            >
              <option value="">Select a study space</option>
              {studySpaces.map((space) => (
                <option key={space.id} value={space.id}>
                  {space.name} ({space.detail})
                </option>
              ))}
            </select>
          </label>
          <label>
            Date
            <input
              min={getToday()}
              name="date"
              onChange={handleChange}
              required
              type="date"
              value={form.date}
            />
          </label>
          <div className="form-row">
            <label>
              Start time
              <input
                max={form.endTime || undefined}
                name="startTime"
                onChange={handleChange}
                required
                type="time"
                value={form.startTime}
              />
            </label>
            <label>
              End time
              <input
                min={form.startTime || undefined}
                name="endTime"
                onChange={handleChange}
                required
                type="time"
                value={form.endTime}
              />
            </label>
          </div>
          {error && (
            <p className="form-message form-error" role="alert">
              {error}
            </p>
          )}
          <button
            className="button button-dark"
            disabled={submitting}
            type="submit"
          >
            {submitting ? 'Submitting...' : 'Submit booking request'}
          </button>
        </form>

        {success && (
          <p className="form-message form-success" role="status">
            {success}
          </p>
        )}
      </div>
    </section>
  );
}

export default SpaceBookingPage;
