import { Check, LogIn } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';

const REDIRECT_DELAY_SECONDS = 15;

function SignedOutPage() {
  const [secondsRemaining, setSecondsRemaining] = useState(
    REDIRECT_DELAY_SECONDS,
  );
  const navigate = useNavigate();

  useEffect(() => {
    if (secondsRemaining === 0) {
      navigate('/login', { replace: true });
      return undefined;
    }

    const timeout = window.setTimeout(
      () => setSecondsRemaining((remaining) => remaining - 1),
      1000,
    );
    return () => window.clearTimeout(timeout);
  }, [navigate, secondsRemaining]);

  const elapsedSeconds = REDIRECT_DELAY_SECONDS - secondsRemaining;

  return (
    <section className="mx-auto flex min-h-[calc(100vh-12rem)] max-w-3xl items-center px-5 py-12">
      <div className="w-full rounded-2xl border border-border bg-card p-6 shadow-sm sm:p-10">
        <span className="grid h-12 w-12 place-items-center rounded-full bg-emerald-500/10 text-emerald-700 dark:text-emerald-300">
          <Check aria-hidden="true" className="h-6 w-6" />
        </span>
        <p className="mt-6 text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">
          Session ended
        </p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
          You’re signed out
        </h1>
        <p className="mt-3 max-w-xl text-sm leading-6 text-muted-foreground">
          Your account is secure. You can sign in again now, or you’ll be
          redirected automatically in 15 seconds.
        </p>

        <p aria-live="polite" className="mt-6 text-sm font-medium" role="status">
          Redirecting to sign in in {secondsRemaining} seconds.
        </p>
        <div
          aria-label="Automatic redirect countdown"
          aria-valuemax={REDIRECT_DELAY_SECONDS}
          aria-valuemin={0}
          aria-valuenow={elapsedSeconds}
          className="mt-3 h-1.5 overflow-hidden rounded-full bg-muted"
          role="progressbar"
        >
          <div
            className="h-full rounded-full bg-primary transition-[width] duration-1000"
            style={{
              width: `${(elapsedSeconds / REDIRECT_DELAY_SECONDS) * 100}%`,
            }}
          />
        </div>

        <div className="mt-7 flex flex-wrap gap-3">
          <Link
            className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            to="/login"
          >
            <LogIn aria-hidden="true" className="h-4 w-4" />
            Sign in now
          </Link>
          <Link
            className="inline-flex h-10 items-center justify-center rounded-lg border border-border bg-card px-4 text-sm font-medium transition-colors hover:bg-muted focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            to="/"
          >
            Return to catalog
          </Link>
        </div>
      </div>
    </section>
  );
}

export default SignedOutPage;
