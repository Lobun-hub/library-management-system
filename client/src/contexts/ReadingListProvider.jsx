import { useCallback, useEffect, useReducer, useState } from 'react';
import { api, getErrorMessage } from '../api.js';
import { useAuth } from '../hooks/useAuth.js';
import {
  ReadingListContext,
  readingListReducer,
} from './readingListContext.js';

export function ReadingListProvider({ children }) {
  const { user, loading: authLoading } = useAuth();
  const [books, dispatch] = useReducer(readingListReducer, []);
  const [result, setResult] = useState({ key: '', error: '' });
  const [actionError, setActionError] = useState('');
  const [retry, setRetry] = useState(0);
  const requestKey = user?.role === 'PATRON' ? `${user.id}:${retry}` : '';
  const loading =
    authLoading || (Boolean(requestKey) && result.key !== requestKey);
  const readingList = requestKey && result.key === requestKey ? books : [];
  const error = result.key === requestKey ? result.error : '';

  useEffect(() => {
    if (authLoading || !requestKey) {
      return undefined;
    }

    const controller = new AbortController();
    api
      .get('/users/reading-list', { signal: controller.signal })
      .then(({ data }) => {
        dispatch({ type: 'SET_LIST', payload: data.map(({ book }) => book) });
        setResult({ key: requestKey, error: '' });
      })
      .catch((requestError) => {
        if (!controller.signal.aborted) {
          setResult({
            key: requestKey,
            error: getErrorMessage(requestError),
          });
        }
      });

    return () => controller.abort();
  }, [authLoading, requestKey]);

  const addBook = useCallback(
    async (book) => {
      setActionError('');
      try {
        const { data } = await api.post(
          `/users/reading-list/${encodeURIComponent(book.id)}`,
        );
        dispatch({ type: 'ADD_BOOK', payload: data.book });
        setResult({ key: requestKey, error: '' });
      } catch (requestError) {
        setActionError(getErrorMessage(requestError));
      }
    },
    [requestKey],
  );

  const removeBook = useCallback(
    async (bookId) => {
      setActionError('');
      try {
        await api.delete(`/users/reading-list/${encodeURIComponent(bookId)}`);
        dispatch({ type: 'REMOVE_BOOK', payload: bookId });
        setResult({ key: requestKey, error: '' });
      } catch (requestError) {
        setActionError(getErrorMessage(requestError));
      }
    },
    [requestKey],
  );
  const clearReadingList = useCallback(async () => {
    setActionError('');
    try {
      await api.delete('/users/reading-list');
      dispatch({ type: 'CLEAR_LIST' });
    } catch (requestError) {
      setActionError(getErrorMessage(requestError));
    }
  }, []);
  const retryLoad = useCallback(() => setRetry((value) => value + 1), []);

  return (
    <ReadingListContext.Provider
      value={{
        readingList,
        addBook,
        removeBook,
        clearReadingList,
        loading,
        error,
        actionError,
        retryLoad,
      }}
    >
      {children}
    </ReadingListContext.Provider>
  );
}
