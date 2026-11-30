import { useState } from 'react';
import LoadState from '../components/LoadState.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useApi } from '../hooks/useApi.js';
import { apiFetch } from '../utils/api.js';
import { getErrorMessage, NETWORK_ERROR } from '../utils/errors.js';
import { formatDate, formatMoney } from '../utils/format.js';

const FILTERS = ['', 'PENDING', 'APPROVED', 'BORROWED', 'RETURNED', 'REJECTED'];

// Buttons shown depend on where the request is in its life cycle.
function RowActions({ request, busy, onUpdate }) {
  const [returnDate, setReturnDate] = useState('');

  switch (request.status) {
    case 'PENDING':
      return (
        <div className="row-actions">
          <button type="button" className="btn btn-small" disabled={busy} onClick={() => onUpdate(request.id, 'APPROVED')}>
            Approve
          </button>
          <button type="button" className="btn btn-secondary btn-small" disabled={busy} onClick={() => onUpdate(request.id, 'REJECTED')}>
            Reject
          </button>
        </div>
      );
    case 'APPROVED':
      return (
        <div className="row-actions">
          <button type="button" className="btn btn-small" disabled={busy} onClick={() => onUpdate(request.id, 'BORROWED')}>
            Mark borrowed
          </button>
          <button type="button" className="btn btn-secondary btn-small" disabled={busy} onClick={() => onUpdate(request.id, 'REJECTED')}>
            Reject
          </button>
        </div>
      );
    case 'BORROWED':
      return (
        <div className="row-actions">
          <label className="sr-only" htmlFor={`returned-${request.id}`}>
            Return date (leave empty for today)
          </label>
          <input
            id={`returned-${request.id}`}
            type="date"
            value={returnDate}
            onChange={(e) => setReturnDate(e.target.value)}
            title="Return date (leave empty for today)"
          />
          <button
            type="button"
            className="btn btn-small"
            disabled={busy}
            onClick={() =>
              onUpdate(request.id, 'RETURNED', {
                returnedAt: returnDate ? new Date(`${returnDate}T12:00:00`).toISOString() : undefined,
              })
            }
          >
            Mark returned
          </button>
        </div>
      );
    default:
      return <span className="muted">None</span>;
  }
}

export default function AdminBorrowRequestsPage() {
  const { token } = useAuth();
  const [filter, setFilter] = useState('');
  const path = filter ? `/borrow-requests?status=${filter}` : '/borrow-requests';
  const { data, status, error, reload } = useApi(path, token);

  const [busyId, setBusyId] = useState(null);
  const [actionError, setActionError] = useState('');

  const handleUpdate = async (id, newStatus, extra = {}) => {
    setBusyId(id);
    setActionError('');
    try {
      const res = await apiFetch(`/borrow-requests/${id}`, {
        token,
        method: 'PATCH',
        body: { status: newStatus, ...extra },
      });
      if (!res.ok) {
        setActionError(await getErrorMessage(res));
        return;
      }
      reload();
    } catch {
      setActionError(NETWORK_ERROR);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <>
      <h1 className="page-title">Borrow requests</h1>

      <div className="toolbar">
        <label className="sort">
          <span className="sort-label">Status</span>
          <select value={filter} onChange={(e) => setFilter(e.target.value)}>
            {FILTERS.map((value) => (
              <option key={value} value={value}>
                {value ? value.charAt(0) + value.slice(1).toLowerCase() : 'All'}
              </option>
            ))}
          </select>
        </label>
      </div>

      {actionError && (
        <p className="form-error list-error" role="alert">
          {actionError}
        </p>
      )}

      {status !== 'success' ? (
        <LoadState status={status} error={error} onRetry={reload} />
      ) : data.length === 0 ? (
        <div className="state">
          <h2>No requests found</h2>
          <p>{filter ? 'Nothing has this status right now.' : 'Patrons have not requested any books yet.'}</p>
        </div>
      ) : (
        <div className="table-wrap" role="region" aria-label="Borrow requests" tabIndex={0}>
          <table className="table">
            <thead>
              <tr>
                <th scope="col">Patron</th>
                <th scope="col">Book</th>
                <th scope="col">Status</th>
                <th scope="col">Requested</th>
                <th scope="col">Due</th>
                <th scope="col">Fine</th>
                <th scope="col">Actions</th>
              </tr>
            </thead>
            <tbody>
              {data.map((request) => (
                <tr key={request.id}>
                  <td>
                    {request.user.name}
                    <span className="cell-sub">{request.user.email}</span>
                  </td>
                  <td>
                    {request.book.title}
                    <span className="cell-sub">{request.book.author}</span>
                  </td>
                  <td>
                    <StatusBadge status={request.status} />
                  </td>
                  <td>{formatDate(request.requestedAt)}</td>
                  <td>{request.dueDate ? formatDate(request.dueDate) : '-'}</td>
                  <td>{Number(request.fineAmount) > 0 ? formatMoney(request.fineAmount) : '-'}</td>
                  <td>
                    <RowActions request={request} busy={busyId === request.id} onUpdate={handleUpdate} />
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
