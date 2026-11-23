import { useState } from 'react';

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
  const [ready, setReady] = useState(false);

  function handleChange(event) {
    setReady(false);
    setError('');
    setForm((current) => ({
      ...current,
      [event.target.name]: event.target.value,
    }));
  }

  function handleSubmit(event) {
    event.preventDefault();
    if (form.endTime <= form.startTime) {
      setError('Choose an end time later than the start time.');
      return;
    }
    setError('');
    setReady(true);
  }

  const selectedSpace = studySpaces.find((space) => space.id === form.spaceId);

  return (
    <section className="account-page">
      <div className="account-panel booking-panel">
        <p className="eyebrow">
          <span /> PLAN A STUDY SESSION
        </p>
        <h1>Book a study space.</h1>
        <p className="account-intro">
          Choose a space and time. Booking requests are not connected to the
          library system yet.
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
          <button className="button button-dark" type="submit">
            Review request
          </button>
        </form>

        {ready && (
          <p className="form-message form-success" role="status">
            Request details are ready for {selectedSpace?.name} on {form.date},{' '}
            {form.startTime}–{form.endTime}. No booking has been submitted.
          </p>
        )}
      </div>
    </section>
  );
}

export default SpaceBookingPage;
