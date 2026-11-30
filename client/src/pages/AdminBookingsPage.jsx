import LoadState from '../components/LoadState.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useApi } from '../hooks/useApi.js';
import { formatDate, formatTime } from '../utils/format.js';

export default function AdminBookingsPage() {
  const { token } = useAuth();
  const { data, status, error, reload } = useApi('/bookings', token);

  return (
    <>
      <h1 className="page-title">All bookings</h1>

      <div className="toolbar">
        <button type="button" className="btn btn-secondary btn-small" onClick={reload}>
          Refresh
        </button>
      </div>

      {status !== 'success' ? (
        <LoadState status={status} error={error} onRetry={reload} />
      ) : data.length === 0 ? (
        <div className="state">
          <h2>No bookings yet</h2>
          <p>Space bookings will appear here as patrons make them.</p>
        </div>
      ) : (
        <div className="table-wrap" role="region" aria-label="Bookings" tabIndex={0}>
          <table className="table">
            <thead>
              <tr>
                <th scope="col">Space</th>
                <th scope="col">Booked by</th>
                <th scope="col">Date</th>
                <th scope="col">Time</th>
                <th scope="col">Status</th>
              </tr>
            </thead>
            <tbody>
              {data.map((booking) => (
                <tr key={booking.id}>
                  <td>{booking.space.name}</td>
                  <td>
                    {booking.user.name}
                    <span className="cell-sub">{booking.user.email}</span>
                  </td>
                  <td>{formatDate(booking.startTime)}</td>
                  <td>
                    {formatTime(booking.startTime)} to {formatTime(booking.endTime)}
                  </td>
                  <td>
                    <StatusBadge status={booking.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
