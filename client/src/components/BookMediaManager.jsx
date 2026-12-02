import { useEffect, useRef, useState } from 'react';
import { api, getErrorMessage } from '../api.js';

function formatFileSize(sizeBytes) {
  return sizeBytes >= 1024 * 1024
    ? `${(sizeBytes / (1024 * 1024)).toFixed(1)} MB`
    : `${Math.max(1, Math.round(sizeBytes / 1024))} KB`;
}

function BookMediaManager({ book }) {
  const [assets, setAssets] = useState([]);
  const [title, setTitle] = useState('');
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [retry, setRetry] = useState(0);
  const fileInputRef = useRef(null);

  useEffect(() => {
    const controller = new AbortController();
    api
      .get(`/books/${encodeURIComponent(book.id)}/digital-media`, {
        signal: controller.signal,
      })
      .then(({ data }) => setAssets(data))
      .catch((requestError) => {
        if (!controller.signal.aborted) {
          setError(getErrorMessage(requestError));
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      });

    return () => controller.abort();
  }, [book.id, retry]);

  async function uploadMedia(event) {
    event.preventDefault();
    if (!file) {
      setError('Choose a PDF or MP3 file first.');
      return;
    }

    const formData = new FormData();
    formData.append('title', title.trim());
    formData.append('file', file);
    setSaving(true);
    setError('');
    setMessage('');
    try {
      const { data } = await api.post(
        `/books/${encodeURIComponent(book.id)}/digital-media`,
        formData,
      );
      setAssets((current) => [data, ...current]);
      setTitle('');
      setFile(null);
      setMessage('Digital edition uploaded.');
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setSaving(false);
    }
  }

  async function removeMedia(asset) {
    if (!window.confirm(`Remove "${asset.title}" from this book?`)) {
      return;
    }
    setError('');
    setMessage('');
    try {
      await api.delete(
        `/books/${encodeURIComponent(book.id)}/digital-media/${encodeURIComponent(asset.id)}`,
      );
      setAssets((current) => current.filter((item) => item.id !== asset.id));
      setMessage('Digital edition removed.');
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    }
  }

  return (
    <section className="digital-media-admin" aria-label={`Digital editions for ${book.title}`}>
      <form className="digital-media-form" onSubmit={uploadMedia}>
        <h4>Add an e-book or audiobook</h4>
        <label>
          Display title
          <input
            maxLength={200}
            onChange={(event) => setTitle(event.target.value)}
            required
            value={title}
          />
        </label>
        <label>
          PDF e-book or MP3 audiobook (max 100 MB)
          <input
            accept=".pdf,.mp3,application/pdf,audio/mpeg"
            onChange={(event) => setFile(event.target.files?.[0] || null)}
            ref={fileInputRef}
            required
            type="file"
          />
        </label>
        <button className="button button-dark" disabled={saving} type="submit">
          {saving ? 'Uploading…' : 'Upload digital edition'}
        </button>
      </form>

      {error && (
        <p className="form-message form-error" role="alert">
          {error}
          {!loading && assets.length === 0 && (
            <button
              className="digital-media-retry"
              onClick={() => {
                setLoading(true);
                setError('');
                setRetry((value) => value + 1);
              }}
              type="button"
            >
              Retry
            </button>
          )}
        </p>
      )}
      {message && (
        <p className="form-message form-success" role="status">
          {message}
        </p>
      )}

      <div className="digital-media-admin-list">
        <h4>Digital editions</h4>
        {loading ? (
          <p role="status">Loading digital editions…</p>
        ) : assets.length === 0 ? (
          <p>No digital editions have been added to this title.</p>
        ) : (
          assets.map((asset) => (
            <article className="digital-media-admin-item" key={asset.id}>
              <div>
                <strong>{asset.title}</strong>
                <span>
                  {asset.kind === 'EBOOK' ? 'PDF e-book' : 'MP3 audiobook'} ·{' '}
                  {formatFileSize(asset.sizeBytes)}
                </span>
              </div>
              <button
                className="button button-danger"
                onClick={() => removeMedia(asset)}
                type="button"
              >
                Remove
              </button>
            </article>
          ))
        )}
      </div>
    </section>
  );
}

export default BookMediaManager;
