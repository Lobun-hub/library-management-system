import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, getErrorMessage } from '../api.js';
import Feedback from '../components/Feedback.jsx';

function formatDate(value) {
  return new Date(value).toLocaleDateString();
}

function BorrowedBooksPage() {
  const [result, setResult] = useState({ key: '', loans: [], error: '' });
  const [retry, setRetry] = useState(0);
  const [returnError, setReturnError] = useState('');
  const [returningId, setReturningId] = useState('');
  const requestKey = String(retry);
  const loading = result.key !== requestKey;
  const loans = loading ? [] : result.loans;
  const error = loading ? '' : result.error;

  const loadLoans = useCallback(
    (signal) => {
      api
        .get('/users/borrowed-books', { signal })
        .then(({ data }) =>
          setResult({ key: requestKey, loans: data, error: '' }),
        )
        .catch((requestError) => {
          if (!signal.aborted) {
            setResult({
              key: requestKey,
              loans: [],
              error: getErrorMessage(requestError),
            });
          }
        });
    },
    [requestKey],
  );

  useEffect(() => {
    const controller = new AbortController();
    loadLoans(controller.signal);
    return () => controller.abort();
  }, [loadLoans]);

  async function returnBook(loan) {
    setReturningId(loan.id);
    setReturnError('');
    try {
      const { data } = await api.patch(
        `/users/borrowed-books/${encodeURIComponent(loan.id)}/return`,
      );
      setResult((current) => ({
        ...current,
        loans: current.loans.map((item) => (item.id === data.id ? data : item)),
      }));
    } catch (requestError) {
      setReturnError(getErrorMessage(requestError));
    } finally {
      setReturningId('');
    }
  }

  return (
    <section className="collection-page">
      <div className="collection-inner">
        <p className="eyebrow">
          <span /> YOUR CHECKOUTS
        </p>
        <div className="collection-heading">
          <div>
            <h1>Borrowed books</h1>
            <p>Your current loans and return history.</p>
          </div>
        </div>

        {returnError && (
          <p className="form-message form-error" role="alert">
            {returnError}
          </p>
        )}
        {error ? (
          <Feedback
            title="Borrowed books unavailable"
            action={() => setRetry((value) => value + 1)}
          >
            {error}
          </Feedback>
        ) : loading ? (
          <div className="detail-loading" role="status">
            Loading your loans...
          </div>
        ) : loans.length === 0 ? (
          <div className="collection-empty">
            <h2>No borrowed books yet.</h2>
            <p>Explore the catalog and borrow an available title.</p>
            <Link className="button button-dark" to="/">
              Explore the catalog
            </Link>
          </div>
        ) : (
          <div className="loan-list">
            {loans.map((loan) => (
              <article className="loan-row" key={loan.id}>
                <div>
                  <Link
                    className="loan-title"
                    to={`/books/${encodeURIComponent(loan.book.id)}`}
                  >
                    {loan.book.title}
                  </Link>
                  <p>by {loan.book.author}</p>
                  <span>
                    Borrowed {formatDate(loan.borrowedAt)} · Due{' '}
                    {formatDate(loan.dueAt)}
                  </span>
                  {loan.returnedAt && (
                    <span className="loan-returned">
                      Returned {formatDate(loan.returnedAt)}
                    </span>
                  )}
                </div>
                {!loan.returnedAt && (
                  <button
                    className="button button-outline"
                    disabled={returningId === loan.id}
                    onClick={() => returnBook(loan)}
                    type="button"
                  >
                    {returningId === loan.id ? 'Returning...' : 'Return book'}
                  </button>
                )}
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

export default BorrowedBooksPage;
