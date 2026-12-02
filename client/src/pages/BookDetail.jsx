import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { api, getErrorMessage } from '../api.js';
import BookCover from '../components/BookCover.jsx';
import Feedback from '../components/Feedback.jsx';
import { useAuth } from '../hooks/useAuth.js';
import { useReadingList } from '../hooks/useReadingList.js';

function BookDetail() {
  const { id } = useParams();
  const location = useLocation();
  const { user, loading: authLoading, error: authError } = useAuth();
  const {
    readingList,
    addBook,
    removeBook,
    loading: readingListLoading,
    actionError,
  } = useReadingList();
  const [result, setResult] = useState({ key: '', book: null, error: '' });
  const [retry, setRetry] = useState(0);
  const [activeBorrowingResult, setActiveBorrowingResult] = useState({
    key: '',
    borrowing: null,
  });
  const [borrowError, setBorrowError] = useState('');
  const [borrowing, setBorrowing] = useState(false);
  const [mediaResult, setMediaResult] = useState({
    bookId: '',
    items: [],
    error: '',
  });
  const [activeMedia, setActiveMedia] = useState(null);
  const [mediaLoadingId, setMediaLoadingId] = useState('');
  const [mediaAccessError, setMediaAccessError] = useState({
    bookId: '',
    message: '',
  });
  const requestKey = `${id}\u0000${retry}`;
  const loading = result.key !== requestKey;
  const book = loading ? null : result.book;
  const error = loading ? '' : result.error;
  const isSaved =
    book && readingList.some((savedBook) => savedBook.id === book.id);
  const borrowingKey = `${user?.id || ''}:${book?.id || ''}`;
  const activeBorrowing =
    activeBorrowingResult.key === borrowingKey
      ? activeBorrowingResult.borrowing
      : null;
  const currentMediaResult =
    mediaResult.bookId === book?.id ? mediaResult : null;
  const digitalMedia = currentMediaResult?.items || [];
  const mediaError =
    currentMediaResult?.error ||
    (mediaAccessError.bookId === book?.id ? mediaAccessError.message : '');
  const currentActiveMedia =
    user &&
    book &&
    activeMedia &&
    activeMedia.bookId === book.id &&
    activeMedia.userId === user.id
      ? activeMedia
      : null;

  useEffect(() => {
    if (user?.role !== 'PATRON' || !book) {
      return undefined;
    }

    const controller = new AbortController();
    api
      .get('/users/borrowed-books', { signal: controller.signal })
      .then(({ data }) => {
        setActiveBorrowingResult({
          key: borrowingKey,
          borrowing:
            data.find((loan) => loan.bookId === book.id && !loan.returnedAt) ||
            null,
        });
      })
      .catch((requestError) => {
        if (!controller.signal.aborted) {
          setBorrowError(getErrorMessage(requestError));
        }
      });

    return () => controller.abort();
  }, [book, user, borrowingKey]);

  async function borrowBook() {
    setBorrowing(true);
    setBorrowError('');
    try {
      const { data } = await api.post(
        `/users/borrowed-books/${encodeURIComponent(book.id)}`,
      );
      setActiveBorrowingResult({ key: borrowingKey, borrowing: data });
      setResult((current) => ({
        ...current,
        book: data.book,
      }));
    } catch (requestError) {
      setBorrowError(getErrorMessage(requestError));
    } finally {
      setBorrowing(false);
    }
  }

  useEffect(() => {
    const controller = new AbortController();

    api
      .get(`/books/${encodeURIComponent(id)}`, { signal: controller.signal })
      .then(({ data }) => setResult({ key: requestKey, book: data, error: '' }))
      .catch((requestError) => {
        if (!controller.signal.aborted) {
          setResult({
            key: requestKey,
            book: null,
            error: getErrorMessage(requestError),
          });
        }
      });

    return () => controller.abort();
  }, [id, retry, requestKey]);

  useEffect(() => {
    if (!book?.id) {
      return undefined;
    }

    const controller = new AbortController();
    api
      .get(`/books/${encodeURIComponent(book.id)}/digital-media`, {
        signal: controller.signal,
      })
      .then(({ data }) =>
        setMediaResult({ bookId: book.id, items: data, error: '' }),
      )
      .catch((requestError) => {
        if (!controller.signal.aborted) {
          setMediaResult({
            bookId: book.id,
            items: [],
            error: getErrorMessage(requestError),
          });
        }
      });

    return () => controller.abort();
  }, [book?.id]);

  async function openDigitalMedia(asset) {
    setMediaLoadingId(asset.id);
    setMediaAccessError({ bookId: book.id, message: '' });
    try {
      const { data } = await api.get(
        `/books/${encodeURIComponent(book.id)}/digital-media/${encodeURIComponent(asset.id)}/access`,
      );
      setActiveMedia({
        ...data.asset,
        bookId: book.id,
        userId: user.id,
        url: data.url,
      });
    } catch (requestError) {
      setMediaAccessError({
        bookId: book.id,
        message: getErrorMessage(requestError),
      });
    } finally {
      setMediaLoadingId('');
    }
  }

  return (
    <section className="detail-section">
      <div className="detail-inner mx-auto w-full max-w-[1180px] px-5">
        <Link className="back-link" to="/">
          <span aria-hidden="true">←</span> Back to the catalog
        </Link>

        {loading ? (
          <div className="detail-loading" role="status">
            Opening this book...
          </div>
        ) : error ? (
          <Feedback
            title="We couldn’t open this book"
            action={() => setRetry((value) => value + 1)}
          >
            {error}
          </Feedback>
        ) : book ? (
          <div className="book-detail">
            <div className="detail-cover-wrap">
              <BookCover book={book} large />
              <span className="detail-cover-caption">
                FROM THE LOBUN COLLECTION
              </span>
            </div>
            <div className="detail-copy">
              <p className="eyebrow">
                <span /> BOOK NO. {book.id.slice(0, 6).toUpperCase()}
              </p>
              <h1>{book.title}</h1>
              <p className="detail-author">
                Written by <strong>{book.author}</strong>
              </p>
              <Link
                className="genre-pill"
                to={`/?genreId=${encodeURIComponent(book.genreId)}`}
              >
                {book.genre?.name || 'Uncategorized'}{' '}
                <span aria-hidden="true">↗</span>
              </Link>

              <div className="detail-divider" />
              {book.description?.trim() && (
                <p className="detail-intro">{book.description}</p>
              )}
              {actionError && (
                <p className="form-message form-error" role="alert">
                  {actionError}
                </p>
              )}
              {borrowError && (
                <p className="form-message form-error" role="alert">
                  {borrowError}
                </p>
              )}

              <dl className="book-facts">
                <div>
                  <dt>ISBN</dt>
                  <dd>{book.isbn}</dd>
                </div>
                <div>
                  <dt>Published</dt>
                  <dd>{book.publishedYear || 'Not listed'}</dd>
                </div>
                <div>
                  <dt>Available</dt>
                  <dd>
                    {book.availableCopies} of {book.totalCopies}
                  </dd>
                </div>
              </dl>

              {(digitalMedia.length > 0 || mediaError) && (
                <section className="book-digital-media" aria-labelledby="digital-editions-title">
                  <div className="digital-media-heading">
                    <div>
                      <p className="eyebrow">READ OR LISTEN</p>
                      <h2 id="digital-editions-title">Digital editions</h2>
                    </div>
                    {currentActiveMedia && (
                      <button
                        className="button button-outline"
                        onClick={() => setActiveMedia(null)}
                        type="button"
                      >
                        Close
                      </button>
                    )}
                  </div>
                  {mediaError && (
                    <p className="form-message form-error" role="alert">
                      {mediaError}
                    </p>
                  )}
                  <ul className="digital-media-options">
                    {digitalMedia.map((asset) => (
                      <li key={asset.id}>
                        <div>
                          <strong>{asset.title}</strong>
                          <span>
                            {asset.kind === 'EBOOK' ? 'PDF e-book' : 'MP3 audiobook'}
                          </span>
                        </div>
                        {user ? (
                          <button
                            className="button button-outline"
                            disabled={mediaLoadingId === asset.id}
                            onClick={() => openDigitalMedia(asset)}
                            type="button"
                          >
                            {mediaLoadingId === asset.id
                              ? 'Opening…'
                              : asset.kind === 'EBOOK'
                                ? 'Read'
                                : 'Listen'}
                          </button>
                        ) : (
                          <Link
                            className="button button-outline"
                            state={{ from: location }}
                            to="/login"
                          >
                            Sign in
                          </Link>
                        )}
                      </li>
                    ))}
                  </ul>
                  {currentActiveMedia?.kind === 'EBOOK' && (
                    <iframe
                      className="digital-media-reader"
                      referrerPolicy="no-referrer"
                      src={currentActiveMedia.url}
                      title={`${currentActiveMedia.title} PDF reader`}
                    />
                  )}
                  {currentActiveMedia?.kind === 'AUDIOBOOK' && (
                    <div className="digital-media-player">
                      <p>{currentActiveMedia.title}</p>
                      <audio controls preload="metadata">
                        <source
                          src={currentActiveMedia.url}
                          type={currentActiveMedia.mimeType}
                        />
                        Your browser does not support audio playback.
                      </audio>
                    </div>
                  )}
                </section>
              )}

              {user?.role === 'PATRON' ? (
                <>
                  <button
                    className="button button-outline detail-reading-list"
                    aria-pressed={Boolean(isSaved)}
                    disabled={readingListLoading}
                    onClick={() =>
                      isSaved ? removeBook(book.id) : addBook(book)
                    }
                    type="button"
                  >
                    {isSaved
                      ? 'Remove from reading list'
                      : 'Add to reading list'}
                  </button>
                  {activeBorrowing ? (
                    <p className="loan-status">
                      Borrowed until{' '}
                      {new Date(activeBorrowing.dueAt).toLocaleDateString()}.
                      <Link to="/borrowed-books"> View your loans</Link>
                    </p>
                  ) : (
                    <button
                      className="button button-dark detail-browse"
                      disabled={borrowing || book.availableCopies < 1}
                      onClick={borrowBook}
                      type="button"
                    >
                      {borrowing
                        ? 'Requesting...'
                        : book.availableCopies < 1
                          ? 'No copies available'
                          : 'Borrow this book'}
                    </button>
                  )}
                </>
              ) : !user && !authLoading && !authError ? (
                <>
                  <button
                    className="button button-outline detail-reading-list"
                    aria-pressed={Boolean(isSaved)}
                    disabled={readingListLoading}
                    onClick={() =>
                      isSaved ? removeBook(book.id) : addBook(book)
                    }
                    type="button"
                  >
                    {isSaved
                      ? 'Remove from reading list'
                      : 'Add to reading list'}
                  </button>
                  <Link
                    className="button button-dark detail-browse"
                    state={{ from: location }}
                    to="/login"
                  >
                    Log in to borrow
                  </Link>
                </>
              ) : user?.role === 'LIBRARIAN' ? (
                <Link
                  className="button button-outline detail-reading-list"
                  to="/admin/books"
                >
                  Manage catalog
                </Link>
              ) : null}

              <Link className="button button-dark detail-browse" to="/">
                Keep exploring <span aria-hidden="true">↗</span>
              </Link>
            </div>
          </div>
        ) : null}
      </div>
    </section>
  );
}

export default BookDetail;
