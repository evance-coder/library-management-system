import { Link } from 'react-router-dom';
import { useReadingList } from '../context/ReadingListContext.jsx';

export default function ReadingListPage() {
  const { items, count, removeBook, clearList } = useReadingList();

  const handleClear = () => {
    if (window.confirm('Remove every book from your reading list?')) clearList();
  };

  if (count === 0) {
    return (
      <>
        <h1 className="page-title">Your reading list</h1>
        <div className="state">
          <h2>Your reading list is empty</h2>
          <p>Open a book and choose &ldquo;Add to reading list&rdquo; to save it here.</p>
          <Link className="btn" to="/">
            Browse books
          </Link>
        </div>
      </>
    );
  }

  return (
    <>
      <h1 className="page-title">Your reading list</h1>
      <div className="list-header">
        <p className="muted">
          {count} {count === 1 ? 'book' : 'books'}
        </p>
        <button type="button" className="btn btn-secondary btn-small" onClick={handleClear}>
          Clear list
        </button>
      </div>

      <ul className="reading-list">
        {items.map((book) => (
          <li key={book.id} className="reading-item">
            <div>
              <Link to={`/books/${book.id}`} className="reading-title">
                {book.title}
              </Link>
              <p className="muted">
                {book.author}
                {book.genreName ? `, ${book.genreName}` : ''}
              </p>
            </div>
            <button
              type="button"
              className="btn btn-secondary btn-small"
              onClick={() => removeBook(book.id)}
              aria-label={`Remove ${book.title} from reading list`}
            >
              Remove
            </button>
          </li>
        ))}
      </ul>
    </>
  );
}
