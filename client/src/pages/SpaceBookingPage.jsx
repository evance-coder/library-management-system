import { useState } from 'react';
import { SPACES } from '../data/spaces.js';

const EMPTY_FORM = { spaceId: '', date: '', startTime: '', endTime: '' };

// Local date as YYYY-MM-DD, which is what <input type="date"> uses.
const todayString = () => new Date().toLocaleDateString('en-CA');

function validate(form) {
  const errors = {};
  if (!form.spaceId) errors.spaceId = 'Choose a space.';
  if (!form.date) errors.date = 'Choose a date.';
  else if (form.date < todayString()) errors.date = 'Choose today or a later date.';
  if (!form.startTime) errors.startTime = 'Choose a start time.';
  if (!form.endTime) errors.endTime = 'Choose an end time.';

  if (form.startTime && form.endTime && form.endTime <= form.startTime) {
    errors.endTime = 'End time must be after the start time.';
  }
  if (!errors.date && !errors.startTime && form.date === todayString()) {
    const now = new Date();
    const start = new Date(`${form.date}T${form.startTime}`);
    if (start < now) errors.startTime = 'That start time has already passed.';
  }
  return errors;
}

export default function SpaceBookingPage() {
  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [booking, setBooking] = useState(null);

  const selectedSpace = SPACES.find((space) => space.id === form.spaceId);

  const handleChange = (event) => {
    setForm({ ...form, [event.target.name]: event.target.value });
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    const found = validate(form);
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    // TODO: POST the booking to the API once a bookings endpoint exists.
    setBooking({ ...form, spaceName: selectedSpace.name });
  };

  const reset = () => {
    setForm(EMPTY_FORM);
    setErrors({});
    setBooking(null);
  };

  if (booking) {
    return (
      <div className="form-page">
        <h1 className="page-title">Booking summary</h1>
        <dl className="facts summary">
          <dt>Space</dt>
          <dd>{booking.spaceName}</dd>
          <dt>Date</dt>
          <dd>{booking.date}</dd>
          <dt>Time</dt>
          <dd>
            {booking.startTime} to {booking.endTime}
          </dd>
        </dl>
        <button type="button" className="btn" onClick={reset}>
          Make another booking
        </button>
      </div>
    );
  }

  return (
    <div className="form-page">
      <h1 className="page-title">Book a space</h1>
      <p className="muted form-intro">Pick a space and the time you need it.</p>

      <form className="form" onSubmit={handleSubmit} noValidate>
        <div className="field">
          <label htmlFor="spaceId">Space</label>
          <select
            id="spaceId"
            name="spaceId"
            value={form.spaceId}
            onChange={handleChange}
            aria-invalid={Boolean(errors.spaceId)}
            aria-describedby={errors.spaceId ? 'spaceId-error' : undefined}
          >
            <option value="">Select a space</option>
            {SPACES.map((space) => (
              <option key={space.id} value={space.id}>
                {space.name}
              </option>
            ))}
          </select>
          {selectedSpace && (
            <span className="field-hint">Seats up to {selectedSpace.capacity} people.</span>
          )}
          {errors.spaceId && (
            <span id="spaceId-error" className="field-error">
              {errors.spaceId}
            </span>
          )}
        </div>

        <div className="field">
          <label htmlFor="date">Date</label>
          <input
            id="date"
            name="date"
            type="date"
            min={todayString()}
            value={form.date}
            onChange={handleChange}
            aria-invalid={Boolean(errors.date)}
            aria-describedby={errors.date ? 'date-error' : undefined}
          />
          {errors.date && (
            <span id="date-error" className="field-error">
              {errors.date}
            </span>
          )}
        </div>

        <div className="field-row">
          <div className="field">
            <label htmlFor="startTime">Start time</label>
            <input
              id="startTime"
              name="startTime"
              type="time"
              value={form.startTime}
              onChange={handleChange}
              aria-invalid={Boolean(errors.startTime)}
              aria-describedby={errors.startTime ? 'startTime-error' : undefined}
            />
            {errors.startTime && (
              <span id="startTime-error" className="field-error">
                {errors.startTime}
              </span>
            )}
          </div>

          <div className="field">
            <label htmlFor="endTime">End time</label>
            <input
              id="endTime"
              name="endTime"
              type="time"
              value={form.endTime}
              onChange={handleChange}
              aria-invalid={Boolean(errors.endTime)}
              aria-describedby={errors.endTime ? 'endTime-error' : undefined}
            />
            {errors.endTime && (
              <span id="endTime-error" className="field-error">
                {errors.endTime}
              </span>
            )}
          </div>
        </div>

        <button type="submit" className="btn">
          Book space
        </button>
      </form>
    </div>
  );
}
