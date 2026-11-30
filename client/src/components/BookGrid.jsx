import { useEffect, useState } from 'react';
import BookCard from './BookCard.jsx';
import BookCardSkeleton from './BookCardSkeleton.jsx';

const API_URL = import.meta.env.VITE_API_URL;
const PAGE_SIZE = 12;

export default function BookGrid({ genreId, search, sortBy, page, onPageChange, onReset }) {
  const [books, setBooks] = useState([]);
  const [meta, setMeta] = useState(null);
  const [status, setStatus] = useState('loading'); // loading | error | success
  const [errorMessage, setErrorMessage] = useState('');
  const [attempt, setAttempt] = useState(0); // bumped by "Try again"

  useEffect(() => {
    const controller = new AbortController();

    const params = new URLSearchParams({
      page: String(page),
      limit: String(PAGE_SIZE),
      sortBy,
    });
    if (genreId) params.set('genreId', genreId);
    if (search) params.set('search', search);

    setStatus('loading');
    fetch(`${API_URL}/books?${params}`, { signal: controller.signal })
      .then((res) => {
        if (!res.ok) throw new Error(`The catalog returned an error (status ${res.status}).`);
        return res.json();
      })
      .then((json) => {
        setBooks(json.data);
        setMeta(json.meta);
        setStatus('success');
      })
      .catch((err) => {
        if (err.name === 'AbortError') return; // a newer request replaced this one
        setErrorMessage(
          err instanceof TypeError
            ? 'The catalog server can\u2019t be reached. Check that the API is running and try again.'
            : err.message,
        );
        setStatus('error');
      });

    // Cancel the old request when filters change so results never arrive out of order.
    return () => controller.abort();
  }, [genreId, search, sortBy, page, attempt]);

  if (status === 'loading') {
    return (
      <div aria-busy="true">
        <p className="sr-only" role="status">Loading books</p>
        <ul className="grid">
          {Array.from({ length: 8 }, (_, i) => (
            <li key={i}>
              <BookCardSkeleton />
            </li>
          ))}
        </ul>
      </div>
    );
  }

  if (status === 'error') {
    return (
      <div className="state" role="alert">
        <h2>Couldn&rsquo;t load the books</h2>
        <p>{errorMessage}</p>
        <button type="button" className="btn" onClick={() => setAttempt((n) => n + 1)}>
          Try again
        </button>
      </div>
    );
  }

  if (books.length === 0) {
    const filtered = Boolean(genreId || search);
    return (
      <div className="state">
        <h2>{filtered ? 'No books match your search' : 'The catalog is empty'}</h2>
        <p>
          {filtered
            ? 'Try a different title or author, or remove the genre filter.'
            : 'No books have been added yet. Check back soon.'}
        </p>
        {filtered && (
          <button type="button" className="btn" onClick={onReset}>
            Clear search and filters
          </button>
        )}
      </div>
    );
  }

  return (
    <>
      <p className="result-count" role="status">
        {meta.total} {meta.total === 1 ? 'book' : 'books'}
      </p>
      <ul className="grid">
        {books.map((book) => (
          <li key={book.id}>
            <BookCard book={book} />
          </li>
        ))}
      </ul>
      {meta.totalPages > 1 && (
        <nav className="pager" aria-label="Pagination">
          <button
            type="button"
            className="btn"
            disabled={meta.page <= 1}
            onClick={() => onPageChange(meta.page - 1)}
          >
            Previous
          </button>
          <span>
            Page {meta.page} of {meta.totalPages}
          </span>
          <button
            type="button"
            className="btn"
            disabled={meta.page >= meta.totalPages}
            onClick={() => onPageChange(meta.page + 1)}
          >
            Next
          </button>
        </nav>
      )}
    </>
  );
}
