import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api, getErrorMessage } from '../api.js';
import { useAuth } from '../hooks/useAuth.js';

function ProfilePage() {
  const { user, updateUser, signOut } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    name: user.name || '',
    email: user.email || '',
    currentPassword: '',
    newPassword: '',
  });
  const [deletePassword, setDeletePassword] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  function handleChange(event) {
    setForm((current) => ({
      ...current,
      [event.target.name]: event.target.value,
    }));
  }

  async function saveProfile(event) {
    event.preventDefault();
    setSaving(true);
    setError('');
    setMessage('');
    if (form.newPassword && !form.currentPassword) {
      setError('Enter your current password to set a new password.');
      setSaving(false);
      return;
    }
    if (form.currentPassword && !form.newPassword) {
      setError('Enter a new password or clear the current password field.');
      setSaving(false);
      return;
    }

    try {
      const payload = {
        name: form.name.trim(),
        email: form.email.trim(),
        ...(form.newPassword && {
          currentPassword: form.currentPassword,
          newPassword: form.newPassword,
        }),
      };
      const { data } = await api.patch('/users/profile', payload);
      updateUser(data);
      setForm((current) => ({
        ...current,
        ...data,
        currentPassword: '',
        newPassword: '',
      }));
      setMessage('Your profile has been updated.');
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setSaving(false);
    }
  }

  async function deleteProfile(event) {
    event.preventDefault();
    setDeleting(true);
    setError('');
    try {
      await api.delete('/users/profile', {
        data: { password: deletePassword },
      });
      signOut();
      navigate('/', { replace: true });
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setDeleting(false);
    }
  }

  return (
    <section className="account-page">
      <div className="account-panel">
        <p className="eyebrow">
          <span /> YOUR ACCOUNT
        </p>
        <h1>Profile</h1>
        <p className="account-intro">
          Signed in as {user.email} ·{' '}
          {user.role === 'LIBRARIAN' ? 'Librarian' : 'Patron'}
        </p>

        <form className="app-form" onSubmit={saveProfile}>
          <label>
            Name
            <input
              autoComplete="name"
              maxLength={100}
              name="name"
              onChange={handleChange}
              required
              value={form.name}
            />
          </label>
          <label>
            Email
            <input
              autoComplete="email"
              maxLength={254}
              name="email"
              onChange={handleChange}
              required
              type="email"
              value={form.email}
            />
          </label>
          <label>
            Current password{' '}
            <span className="field-note">
              Required only to change your password
            </span>
            <input
              autoComplete="current-password"
              maxLength={72}
              minLength={8}
              name="currentPassword"
              onChange={handleChange}
              type="password"
              value={form.currentPassword}
            />
          </label>
          <label>
            New password
            <input
              autoComplete="new-password"
              maxLength={72}
              minLength={8}
              name="newPassword"
              onChange={handleChange}
              type="password"
              value={form.newPassword}
            />
          </label>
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
          <button
            className="button button-dark"
            disabled={saving}
            type="submit"
          >
            {saving ? 'Saving...' : 'Save profile'}
          </button>
        </form>

        <form className="delete-profile-form" onSubmit={deleteProfile}>
          <h2>Delete account</h2>
          <p>
            Return any active loans first. Deleting your account also removes
            your reading list and borrowing history.
          </p>
          <label>
            Confirm password
            <input
              autoComplete="current-password"
              maxLength={72}
              minLength={8}
              onChange={(event) => setDeletePassword(event.target.value)}
              required
              type="password"
              value={deletePassword}
            />
          </label>
          <button
            className="button button-danger"
            disabled={deleting}
            type="submit"
          >
            {deleting ? 'Deleting...' : 'Permanently delete account'}
          </button>
        </form>
      </div>
    </section>
  );
}

export default ProfilePage;
