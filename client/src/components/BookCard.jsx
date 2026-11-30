import { Link } from 'react-router-dom';
import BookCover from './BookCover.jsx';
import { useAuth } from '../hooks/useAuth.js';
import { useReadingList } from '../hooks/useReadingList.js';

function BookCard({ book }) {
  const { user, loading: authLoading, error: authError } = useAuth();
  const {
    readingList,
    addBook,
    removeBook,
    loading: listLoading,
  } = useReadingList();
  const isSaved = readingList.some((savedBook) => savedBook.id === book.id);

  return (
    <article className="book-card">
      <Link
        className="book-card-link"
        to={`/books/${encodeURIComponent(book.id)}`}
        aria-label={`View ${book.title} by ${book.author}`}
      >
        <BookCover book={book} />
        <div className="book-card-body">
          <div className="book-card-meta">
            <span className="genre-label">
              {book.genre?.name || 'Uncategorized'}
            </span>
            {book.publishedYear && <span>{book.publishedYear}</span>}
          </div>
          <h3>{book.title}</h3>
          <p className="book-author">by {book.author}</p>
          <span className="card-arrow" aria-hidden="true">
            ↗
          </span>
        </div>
      </Link>
      {user?.role === 'PATRON' ? (
        <button
          className={
            isSaved ? 'reading-list-toggle saved' : 'reading-list-toggle'
          }
          aria-pressed={isSaved}
          disabled={listLoading}
          onClick={() => (isSaved ? removeBook(book.id) : addBook(book))}
          type="button"
        >
          {isSaved ? 'Remove from list' : 'Add to reading list'}
        </button>
      ) : !user && !authLoading && !authError ? (
        <button
          className={
            isSaved ? 'reading-list-toggle saved' : 'reading-list-toggle'
          }
          aria-pressed={isSaved}
          disabled={listLoading}
          onClick={() => (isSaved ? removeBook(book.id) : addBook(book))}
          type="button"
        >
          {isSaved ? 'Remove from list' : 'Add to reading list'}
        </button>
      ) : null}
    </article>
  );
}

export default BookCard;
