import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api, getErrorMessage } from '../api.js';
import { Button } from '../components/ui/Button.jsx';
import { Card } from '../components/ui/Card.jsx';

const GENERIC_RESPONSE =
  'If an account exists for that email, a password reset link has been sent.';

function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setSubmitting(true);
    setError('');
    setMessage('');

    try {
      const { data } = await api.post('/auth/forgot-password', {
        email: email.trim(),
      });
      setMessage(data.message || GENERIC_RESPONSE);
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
          Forgot your password?
        </h1>
        <p className="mt-3 max-w-xl text-sm leading-6 text-muted-foreground">
          Enter the email address linked to your library account. If it exists,
          we’ll send you a secure password reset link.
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
              Return to sign in
            </Link>
          </div>
        ) : (
          <form className="mt-6 space-y-4" onSubmit={handleSubmit}>
            <label className="block space-y-2 text-sm font-medium" htmlFor="reset-email">
              Email address
              <input
                autoComplete="email"
                className="h-11 w-full rounded-lg border border-border bg-background px-3 text-foreground outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-primary/40"
                id="reset-email"
                maxLength={254}
                onChange={(event) => setEmail(event.target.value)}
                required
                type="email"
                value={email}
              />
            </label>
            {error && (
              <p className="text-sm text-danger" role="alert">
                {error}
              </p>
            )}
            <Button className="w-full sm:w-auto" disabled={submitting} type="submit">
              {submitting ? 'Sending...' : 'Send reset link'}
            </Button>
          </form>
        )}

        <p className="mt-6 text-sm text-muted-foreground">
          Remembered it?{' '}
          <Link className="font-medium text-primary hover:underline" to="/login">
            Sign in
          </Link>
        </p>
      </Card>
    </section>
  );
}

export default ForgotPasswordPage;
