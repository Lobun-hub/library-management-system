import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, getErrorMessage } from '../api.js';
import { Button } from '../components/ui/Button.jsx';
import { Card } from '../components/ui/Card.jsx';

function ResetPasswordPage() {
  const [token] = useState(
    () => new URLSearchParams(window.location.hash.slice(1)).get('token') ?? '',
  );
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (token) {
      window.history.replaceState(
        window.history.state,
        '',
        `${window.location.pathname}${window.location.search}`,
      );
    }
  }, [token]);

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');

    if (!token) {
      setError('This reset link is missing its token. Request a new link.');
      return;
    }
    if (password !== confirmation) {
      setError('The passwords do not match.');
      return;
    }
    if (new TextEncoder().encode(password).byteLength > 72) {
      setError('Password must be at most 72 bytes.');
      return;
    }

    setSubmitting(true);
    try {
      const { data } = await api.post('/auth/reset-password', {
        token,
        password,
      });
      setMessage(data.message);
      setPassword('');
      setConfirmation('');
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="mx-auto flex min-h-[calc(100vh-12rem)] max-w-3xl items-center px-5 py-12">
      <Card className="w-full p-6 shadow-sm sm:p-10">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">
          Account recovery
        </p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
          Set a new password
        </h1>
        <p className="mt-3 max-w-xl text-sm leading-6 text-muted-foreground">
          Choose a new password with at least 8 characters. Reset links expire
          after 15 minutes.
        </p>

        {message ? (
          <div className="mt-6 space-y-4">
            <p className="rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300" role="status">
              {message}
            </p>
            <Link
              className="inline-flex text-sm font-medium text-primary underline-offset-4 hover:underline"
              to="/login"
            >
              Continue to sign in
            </Link>
          </div>
        ) : (
          <form className="mt-6 space-y-4" onSubmit={handleSubmit}>
            <label className="block space-y-2 text-sm font-medium" htmlFor="new-password">
              New password
              <input
                autoComplete="new-password"
                className="h-11 w-full rounded-lg border border-border bg-background px-3 text-foreground outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                id="new-password"
                maxLength={72}
                minLength={8}
                onChange={(event) => setPassword(event.target.value)}
                required
                type="password"
                value={password}
              />
            </label>
            <label className="block space-y-2 text-sm font-medium" htmlFor="confirm-password">
              Confirm new password
              <input
                autoComplete="new-password"
                className="h-11 w-full rounded-lg border border-border bg-background px-3 text-foreground outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                id="confirm-password"
                maxLength={72}
                minLength={8}
                onChange={(event) => setConfirmation(event.target.value)}
                required
                type="password"
                value={confirmation}
              />
            </label>
            {error && (
              <p className="text-sm text-danger" role="alert">
                {error}
              </p>
            )}
            <Button className="w-full sm:w-auto" disabled={submitting} type="submit">
              {submitting ? 'Updating password...' : 'Reset password'}
            </Button>
          </form>
        )}

        {!message && (
          <p className="mt-6 text-sm text-muted-foreground">
            Need another link?{' '}
            <Link
              className="font-medium text-primary hover:underline"
              to="/forgot-password"
            >
              Request a new password reset
            </Link>
          </p>
        )}
      </Card>
    </section>
  );
}

export default ResetPasswordPage;
