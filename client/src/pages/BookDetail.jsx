import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import BookCover from '../components/BookCover.jsx';
import { availabilityText } from '../components/BookCard.jsx';
import { useReadingList } from '../context/ReadingListContext.jsx';

const API_URL = import.meta.env.VITE_API_URL;

export default function BookDetail() {
  const { id } = useParams();
  const { addBook, removeBook, hasBook } = useReadingList();
  const [book, setBook] = useState(null);
  const [status, setStatus] = useState('loading'); // loading | not-found | error | success
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setStatus('loading');

    fetch(`${API_URL}/books/${id}`, { signal: controller.signal })
      .then((res) => {
        if (res.status === 404 || res.status === 400) {
          setStatus('not-found');
          return null;
        }
        if (!res.ok) throw new Error(`Status ${res.status}`);
        return res.json();
      })
      .then((data) => {
        if (data) {
          setBook(data);
          setStatus('success');
        }
      })
      .catch((err) => {
        if (err.name !== 'AbortError') setStatus('error');
      });

    return () => controller.abort();
  }, [id, attempt]);

  useEffect(() => {
    document.title = book && status === 'success' ? `${book.title} | Library catalog` : 'Library catalog';
  }, [book, status]);

  const back = (
    <Link to="/" className="back-link">
      Back to catalog
    </Link>
  );

  if (status === 'loading') {
    return (
      <div aria-busy="true">
        {back}
        <p className="sr-only" role="status">Loading book</p>
        <div className="detail" aria-hidden="true">
          <div className="cover-skeleton skeleton" />
          <div>
            <span className="line-skeleton tall skeleton" />
            <span className="line-skeleton skeleton" />
            <span className="line-skeleton short skeleton" />
          </div>
        </div>
      </div>
    );
  }

  if (status === 'not-found') {
    return (
      <>
        {back}
        <div className="state">
          <h2>Book not found</h2>
          <p>This book may have been removed, or the link is wrong.</p>
          <Link className="btn" to="/">
            Browse all books
          </Link>
        </div>
      </>
    );
  }

  if (status === 'error') {
    return (
      <>
        {back}
        <div className="state" role="alert">
          <h2>Couldn&rsquo;t load this book</h2>
          <p>Check that the API is running, then try again.</p>
          <button type="button" className="btn" onClick={() => setAttempt((n) => n + 1)}>
            Try again
          </button>
        </div>
      </>
    );
  }

  return (
    <>
      {back}
      <article className="detail">
        <BookCover book={book} large />
        <div>
          <h1 className="detail-title">{book.title}</h1>
          <p className="detail-author">by {book.author}</p>

          <dl className="facts">
            <dt>Genre</dt>
            <dd>{book.genre?.name}</dd>
            <dt>ISBN</dt>
            <dd>{book.isbn}</dd>
            {book.publishedYear && (
              <>
                <dt>Published</dt>
                <dd>{book.publishedYear}</dd>
              </>
            )}
            <dt>Copies</dt>
            <dd>{book.totalCopies} in the library</dd>
            <dt>Availability</dt>
            <dd className={book.copiesAvailable > 0 ? 'in-stock' : 'out-of-stock'}>
              {availabilityText(book)}
            </dd>
          </dl>

          <div className="detail-actions">
            {hasBook(book.id) ? (
              <button type="button" className="btn btn-secondary" onClick={() => removeBook(book.id)}>
                Remove from reading list
              </button>
            ) : (
              <button type="button" className="btn" onClick={() => addBook(book)}>
                Add to reading list
              </button>
            )}
          </div>
        </div>
      </article>
    </>
  );
}
