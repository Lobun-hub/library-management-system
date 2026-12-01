import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import BookCard from '../components/BookCard.jsx';
import Feedback from '../components/Feedback.jsx';
import { api, getErrorMessage } from '../api.js';
import { useAuth } from '../hooks/useAuth.js';
import { useReadingList } from '../hooks/useReadingList.js';

function ReadingListPage() {
  const { user } = useAuth();
  const {
    readingList,
    loading,
    error,
    actionError,
    clearReadingList,
    retryLoad,
  } = useReadingList();
  const [requestResult, setRequestResult] = useState({
    userId: '',
    requests: [],
    error: '',
  });
  const [requestingBookId, setRequestingBookId] = useState('');
  const requestUserId = user?.role === 'PATRON' ? user.id : '';
  const requestIsCurrent = requestResult.userId === requestUserId;
  const borrowRequests = requestIsCurrent ? requestResult.requests : [];
  const requestsLoading = Boolean(requestUserId) && !requestIsCurrent;
  const requestError = requestIsCurrent ? requestResult.error : '';

  useEffect(() => {
    if (user?.role !== 'PATRON') {
      return undefined;
    }

    const controller = new AbortController();
    api
      .get('/borrow-requests', { signal: controller.signal })
      .then(({ data }) =>
        setRequestResult({ userId: user.id, requests: data, error: '' }),
      )
      .catch((requestError) => {
        if (!controller.signal.aborted) {
          setRequestResult({
            userId: user.id,
            requests: [],
            error: getErrorMessage(requestError),
          });
        }
      });

    return () => controller.abort();
  }, [user?.id, user?.role]);

  async function requestBook(book) {
    setRequestingBookId(book.id);
    try {
      const { data } = await api.post('/borrow-requests', {
        bookId: book.id,
      });
      setRequestResult((current) => ({
        userId: requestUserId,
        requests: [
          data,
          ...(current.userId === requestUserId ? current.requests : []),
        ],
        error: '',
      }));
    } catch (requestError) {
      setRequestResult((current) => ({
        userId: requestUserId,
        requests:
          current.userId === requestUserId ? current.requests : [],
        error: getErrorMessage(requestError),
      }));
    } finally {
      setRequestingBookId('');
    }
  }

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
        {requestError && (
          <p className="form-message form-error" role="alert">
            {requestError}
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
            {readingList.map((book) => {
              const activeRequest = borrowRequests.find(
                (request) =>
                  request.bookId === book.id &&
                  ['REQUESTED', 'APPROVED', 'BORROWED', 'OVERDUE'].includes(
                    request.status,
                  ),
              );

              return (
                <div className="reading-list-entry" key={book.id}>
                  <BookCard book={book} />
                  {user?.role === 'PATRON' && (
                    <>
                      {activeRequest && (
                        <p className="loan-status">
                          Request status: {activeRequest.status}
                        </p>
                      )}
                      <button
                        className="reading-list-toggle"
                        disabled={
                          requestsLoading ||
                          Boolean(activeRequest) ||
                          requestingBookId === book.id
                        }
                        onClick={() => requestBook(book)}
                        type="button"
                      >
                        {requestsLoading
                          ? 'Loading requests...'
                          : activeRequest
                            ? 'Request submitted'
                            : requestingBookId === book.id
                              ? 'Submitting request...'
                              : 'Request to borrow'}
                      </button>
                    </>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}

export default ReadingListPage;
