import { useCallback, useEffect, useState } from 'react';
import { api, getErrorMessage } from '../api.js';
import BookMediaManager from '../components/BookMediaManager.jsx';

const emptyForm = {
  title: '',
  author: '',
  description: '',
  isbn: '',
  totalCopies: 1,
  genreId: '',
};

function AdminBooksPage() {
  const [books, setBooks] = useState([]);
  const [genres, setGenres] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [retry, setRetry] = useState(0);
  const [mediaBookId, setMediaBookId] = useState('');

  const loadData = useCallback(async (signal) => {
    const [bookResponse, genreResponse] = await Promise.all([
      api.get('/books', { params: { page: 1, limit: 100 }, signal }),
      api.get('/genres', { signal }),
    ]);
    return { books: bookResponse.data, genres: genreResponse.data };
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    async function fetchCatalog() {
      try {
        const data = await loadData(controller.signal);
        setBooks(data.books);
        setGenres(data.genres);
      } catch (requestError) {
        if (!controller.signal.aborted) {
          setError(getErrorMessage(requestError));
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    fetchCatalog();
    return () => controller.abort();
  }, [loadData, retry]);

  function editBook(book) {
    setEditingId(book.id);
    setForm({
      title: book.title,
      author: book.author,
      description: book.description,
      isbn: book.isbn,
      totalCopies: book.totalCopies,
      genreId: book.genreId,
    });
    setMessage('');
  }

  function resetForm() {
    setEditingId('');
    setForm(emptyForm);
    setMessage('');
  }

  async function saveBook(event) {
    event.preventDefault();
    setSaving(true);
    setError('');
    setMessage('');
    const payload = { ...form, totalCopies: Number(form.totalCopies) };
    try {
      if (editingId) {
        await api.patch(`/books/${encodeURIComponent(editingId)}`, payload);
        setMessage('Book updated.');
      } else {
        await api.post('/books', payload);
        setMessage('Book added to the catalog.');
      }
      resetForm();
      const data = await loadData(new AbortController().signal);
      setBooks(data.books);
      setGenres(data.genres);
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setSaving(false);
    }
  }

  async function deleteBook(book) {
    if (!window.confirm(`Delete "${book.title}" from the catalog?`)) {
      return;
    }
    setError('');
    setMessage('');
    try {
      await api.delete(`/books/${encodeURIComponent(book.id)}`);
      setBooks((current) => current.filter((item) => item.id !== book.id));
      if (editingId === book.id) {
        resetForm();
      }
      setMessage('Book deleted.');
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    }
  }

  function handleChange(event) {
    setForm((current) => ({
      ...current,
      [event.target.name]: event.target.value,
    }));
  }

  return (
    <section className="collection-page">
      <div className="collection-inner admin-books-layout">
        <p className="eyebrow">
          <span /> LIBRARIAN WORKSPACE
        </p>
        <h1 className="admin-page-title">Manage the catalog</h1>
        {error && (
          <p className="form-message form-error" role="alert">
            {error}
          </p>
        )}
        {message && (
          <p className="form-message form-success" role="status">
            {message}
          </p>
        )}

        <div className="admin-books-grid">
          <form className="admin-book-form app-form" onSubmit={saveBook}>
            <h2>{editingId ? 'Edit book' : 'Add a book'}</h2>
            <label>
              Title
              <input
                maxLength={200}
                name="title"
                onChange={handleChange}
                required
                value={form.title}
              />
            </label>
            <label>
              Author
              <input
                maxLength={200}
                name="author"
                onChange={handleChange}
                required
                value={form.author}
              />
            </label>
            <label>
              Description
              <textarea
                maxLength={2000}
                name="description"
                onChange={handleChange}
                required
                rows={4}
                value={form.description}
              />
            </label>
            <label>
              ISBN
              <input
                maxLength={20}
                name="isbn"
                onChange={handleChange}
                required
                value={form.isbn}
              />
            </label>
            <label>
              Total copies
              <input
                min={1}
                name="totalCopies"
                onChange={handleChange}
                required
                type="number"
                value={form.totalCopies}
              />
            </label>
            <label>
              Genre
              <select
                name="genreId"
                onChange={handleChange}
                required
                value={form.genreId}
              >
                <option value="">Select a genre</option>
                {genres.map((genre) => (
                  <option key={genre.id} value={genre.id}>
                    {genre.name}
                  </option>
                ))}
              </select>
            </label>
            <div className="admin-form-actions">
              <button
                className="button button-dark"
                disabled={saving}
                type="submit"
              >
                {saving ? 'Saving...' : editingId ? 'Save changes' : 'Add book'}
              </button>
              {editingId && (
                <button
                  className="button button-outline"
                  onClick={resetForm}
                  type="button"
                >
                  Cancel
                </button>
              )}
            </div>
          </form>

          <div className="admin-book-list">
            <h2>Catalog books {loading ? '' : `(${books.length})`}</h2>
            {loading ? (
              <p role="status">Loading catalog...</p>
            ) : error ? (
              <button
                className="button button-outline"
                onClick={() => {
                  setLoading(true);
                  setError('');
                  setRetry((value) => value + 1);
                }}
                type="button"
              >
                Retry
              </button>
            ) : (
              books.map((book) => (
                <article className="admin-book-row" key={book.id}>
                  <div>
                    <h3>{book.title}</h3>
                    <p>
                      {book.author} · {book.availableCopies} of{' '}
                      {book.totalCopies} available
                    </p>
                  </div>
                  <div className="admin-row-actions">
                    <button
                      aria-expanded={mediaBookId === book.id}
                      className="button button-outline"
                      onClick={() =>
                        setMediaBookId((current) =>
                          current === book.id ? '' : book.id,
                        )
                      }
                      type="button"
                    >
                      Digital editions
                    </button>
                    <button
                      className="button button-outline"
                      onClick={() => editBook(book)}
                      type="button"
                    >
                      Edit
                    </button>
                    <button
                      className="button button-danger"
                      onClick={() => deleteBook(book)}
                      type="button"
                    >
                      Delete
                    </button>
                  </div>
                  {mediaBookId === book.id && (
                    <BookMediaManager book={book} />
                  )}
                </article>
              ))
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

export default AdminBooksPage;
