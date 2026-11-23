import { Link } from 'react-router-dom';
import BookCard from '../components/BookCard.jsx';
import Feedback from '../components/Feedback.jsx';
import { useReadingList } from '../hooks/useReadingList.js';

function ReadingListPage() {
  const {
    readingList,
    loading,
    error,
    actionError,
    clearReadingList,
    retryLoad,
  } = useReadingList();

  return (
    <section className="collection-page">
      <div className="collection-inner">
        <p className="eyebrow">
          <span /> YOUR SAVED BOOKS
        </p>
        <div className="collection-heading">
          <div>
            <h1>Reading list</h1>
            <p>
              {loading
                ? 'Loading your saved books...'
                : `${readingList.length} ${readingList.length === 1 ? 'book' : 'books'} saved for later.`}
            </p>
          </div>
          {readingList.length > 0 && !loading && (
            <button
              className="button button-outline"
              onClick={clearReadingList}
              type="button"
            >
              Clear list
            </button>
          )}
        </div>

        {actionError && (
          <p className="form-message form-error" role="alert">
            {actionError}
          </p>
        )}
        {error ? (
          <Feedback title="Reading list unavailable" action={retryLoad}>
            {error}
          </Feedback>
        ) : loading ? (
          <div className="detail-loading" role="status">
            Loading your reading list...
          </div>
        ) : readingList.length === 0 ? (
          <div className="collection-empty">
            <h2>Your list is waiting for a story.</h2>
            <p>
              Save books from the catalog and they’ll be here when you return.
            </p>
            <Link className="button button-dark" to="/">
              Explore the catalog
            </Link>
          </div>
        ) : (
          <div className="book-grid">
            {readingList.map((book) => (
              <BookCard key={book.id} book={book} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

export default ReadingListPage;
