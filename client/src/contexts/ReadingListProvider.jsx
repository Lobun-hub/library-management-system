import {
  useCallback,
  useEffect,
  useReducer,
  useState,
} from 'react';
import { api, getErrorMessage } from '../api.js';
import { useAuth } from '../hooks/useAuth.js';
import {
  ReadingListContext,
  readingListReducer,
} from './readingListContext.js';

const guestStorageKey = 'lobun-reading-list:guest';
const emptyBooks = [];

function getUserStorageKey(userId) {
  return `lobun-reading-list:${userId}`;
}

function readStoredBooks(key) {
  try {
    const stored = window.localStorage.getItem(key);
    if (!stored) {
      return { books: [], error: '' };
    }

    const books = JSON.parse(stored);
    if (
      !Array.isArray(books) ||
      books.some((book) => !book || typeof book.id !== 'string')
    ) {
      return { books: [], error: 'The saved reading list has an invalid format.' };
    }
    return { books, error: '' };
  } catch {
    return {
      books: [],
      error: 'The saved reading list could not be read from this browser.',
    };
  }
}

function writeStoredBooks(key, books) {
  try {
    window.localStorage.setItem(key, JSON.stringify(books));
    return '';
  } catch {
    return 'The reading list could not be saved in this browser.';
  }
}

export function ReadingListProvider({ children }) {
  const { user, loading: authLoading } = useAuth();
  const [guestStorage, setGuestStorage] = useState(() =>
    readStoredBooks(guestStorageKey),
  );
  const [accountBooks, dispatchAccountBooks] = useReducer(
    readingListReducer,
    [],
  );
  const [result, setResult] = useState({ key: '', error: '' });
  const [actionError, setActionError] = useState('');
  const [retry, setRetry] = useState(0);
  const requestKey = user?.role === 'PATRON' ? `${user.id}:${retry}` : '';
  const loading =
    authLoading || (Boolean(requestKey) && result.key !== requestKey);
  const readingList =
    requestKey && result.key === requestKey
      ? accountBooks
      : !authLoading && !user
        ? guestStorage.books
        : emptyBooks;
  const error =
    requestKey
      ? result.key === requestKey
        ? result.error
        : ''
      : !authLoading && !user
        ? guestStorage.error
        : '';

  useEffect(() => {
    if (authLoading || !requestKey) {
      return undefined;
    }

    const controller = new AbortController();
    async function loadReadingList() {
      try {
        const [{ data }, guest] = await Promise.all([
          api.get('/users/reading-list', { signal: controller.signal }),
          Promise.resolve(readStoredBooks(guestStorageKey)),
        ]);
        let accountBooks = data.map(({ book }) => book);
        const unsyncedGuestBooks = guest.books.filter(
          (guestBook) =>
            !accountBooks.some((accountBook) => accountBook.id === guestBook.id),
        );

        if (unsyncedGuestBooks.length) {
          await Promise.all(
            unsyncedGuestBooks.map((book) =>
              api.post(
                `/users/reading-list/${encodeURIComponent(book.id)}`,
                undefined,
                { signal: controller.signal },
              ),
            ),
          );
          const { data: refreshedList } = await api.get('/users/reading-list', {
            signal: controller.signal,
          });
          accountBooks = refreshedList.map(({ book }) => book);
        }

        if (guest.books.length > 0) {
          window.localStorage.removeItem(guestStorageKey);
          setGuestStorage({ books: [], error: '' });
        }
        dispatchAccountBooks({ type: 'SET_LIST', payload: accountBooks });
        setResult({ key: requestKey, error: '' });
        setActionError(
          writeStoredBooks(getUserStorageKey(user.id), accountBooks),
        );
      } catch (requestError) {
        if (!controller.signal.aborted) {
          setResult({
            key: requestKey,
            error: getErrorMessage(requestError),
          });
        }
      }
    }

    loadReadingList();

    return () => controller.abort();
  }, [authLoading, requestKey, user?.id]);

  const addBook = useCallback(
    async (book) => {
      setActionError('');
      if (!user) {
        const nextBooks = guestStorage.books.some(
          (savedBook) => savedBook.id === book.id,
        )
          ? guestStorage.books
          : [...guestStorage.books, book];
        const storageError = writeStoredBooks(guestStorageKey, nextBooks);
        if (storageError) {
          setActionError(storageError);
          return;
        }
        setGuestStorage({ books: nextBooks, error: '' });
        return;
      }

      try {
        const { data } = await api.post(
          `/users/reading-list/${encodeURIComponent(book.id)}`,
        );
        const nextBooks = accountBooks.some(
          (savedBook) => savedBook.id === data.book.id,
        )
          ? accountBooks
          : [...accountBooks, data.book];
        dispatchAccountBooks({ type: 'SET_LIST', payload: nextBooks });
        setResult({ key: requestKey, error: '' });
        setActionError(
          writeStoredBooks(getUserStorageKey(user.id), nextBooks),
        );
      } catch (requestError) {
        setActionError(getErrorMessage(requestError));
      }
    },
    [accountBooks, guestStorage, requestKey, user],
  );

  const removeBook = useCallback(
    async (bookId) => {
      setActionError('');
      if (!user) {
        const nextBooks = guestStorage.books.filter(
          (book) => book.id !== bookId,
        );
        const storageError = writeStoredBooks(guestStorageKey, nextBooks);
        if (storageError) {
          setActionError(storageError);
          return;
        }
        setGuestStorage({ books: nextBooks, error: '' });
        return;
      }

      try {
        await api.delete(`/users/reading-list/${encodeURIComponent(bookId)}`);
        const nextBooks = accountBooks.filter((book) => book.id !== bookId);
        dispatchAccountBooks({ type: 'SET_LIST', payload: nextBooks });
        setResult({ key: requestKey, error: '' });
        setActionError(
          writeStoredBooks(getUserStorageKey(user.id), nextBooks),
        );
      } catch (requestError) {
        setActionError(getErrorMessage(requestError));
      }
    },
    [accountBooks, guestStorage, requestKey, user],
  );
  const clearReadingList = useCallback(async () => {
    setActionError('');
    if (!user) {
      const storageError = writeStoredBooks(guestStorageKey, []);
      if (storageError) {
        setActionError(storageError);
        return;
      }
      setGuestStorage({ books: [], error: '' });
      return;
    }

    try {
      await api.delete('/users/reading-list');
      dispatchAccountBooks({ type: 'CLEAR_LIST' });
      setResult({ key: requestKey, error: '' });
      setActionError(writeStoredBooks(getUserStorageKey(user.id), []));
    } catch (requestError) {
      setActionError(getErrorMessage(requestError));
    }
  }, [requestKey, user]);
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
