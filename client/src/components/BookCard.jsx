import { Link } from 'react-router-dom';
import BookCover from './BookCover.jsx';

export function availabilityText(book) {
  return book.copiesAvailable > 0
    ? `${book.copiesAvailable} of ${book.totalCopies} available`
    : 'All copies checked out';
}

export default function BookCard({ book }) {
  return (
    <Link to={`/books/${book.id}`} className="card">
      <BookCover book={book} />
      <span className="card-genre">{book.genre?.name}</span>
      <span className={book.copiesAvailable > 0 ? 'card-stock' : 'card-stock out'}>
        {availabilityText(book)}
      </span>
    </Link>
  );
}
