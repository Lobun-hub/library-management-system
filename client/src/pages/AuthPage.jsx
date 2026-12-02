import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { getErrorMessage } from '../api.js';
import { useAuth } from '../hooks/useAuth.js';

function AuthPage({ mode }) {
  const isRegister = mode === 'register';
  const { authenticate, user, loading } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (user && !loading) {
      const destination = location.state?.from?.pathname;
      const search = location.state?.from?.search || '';
      const hash = location.state?.from?.hash || '';
      navigate(destination ? `${destination}${search}${hash}` : '/', {
        replace: true,
      });
    }
  }, [user, loading, location.state, navigate]);

  function handleChange(event) {
    setForm((current) => ({
      ...current,
      [event.target.name]: event.target.value,
    }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setSubmitting(true);
    setError('');

    try {
      await authenticate(mode, {
        ...(isRegister && { name: form.name.trim() }),
        email: form.email.trim(),
        password: form.password,
      });
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="account-page">
      <div className="account-panel">
        <p className="eyebrow">
          <span /> YOUR LOBUN ACCOUNT
        </p>
        <h1>{isRegister ? 'Join the reading room.' : 'Welcome back.'}</h1>
        <p className="account-intro">
          {isRegister
            ? 'Create an account to request a study space and keep your library experience close.'
            : 'Sign in to request a study space and continue exploring.'}
        </p>

        <form className="app-form" onSubmit={handleSubmit}>
          {isRegister && (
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
          )}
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
            Password
            <input
              autoComplete={isRegister ? 'new-password' : 'current-password'}
              maxLength={72}
              minLength={8}
              name="password"
              onChange={handleChange}
              required
              type="password"
              value={form.password}
            />
          </label>
          {error && (
            <p className="form-message form-error" role="alert">
              {error}
            </p>
          )}
          <button
            className="button button-dark"
            disabled={submitting}
            type="submit"
          >
            {submitting
              ? 'Please wait...'
              : isRegister
                ? 'Create account'
                : 'Log in'}
          </button>
        </form>

        {!isRegister && (
          <p className="account-switch">
            Forgot your password?{' '}
            <Link to="/forgot-password">Reset it</Link>
          </p>
        )}

        <p className="account-switch">
          {isRegister ? 'Already have an account?' : 'New to the library?'}{' '}
          <Link state={location.state} to={isRegister ? '/login' : '/register'}>
            {isRegister ? 'Log in' : 'Create an account'}
          </Link>
        </p>
      </div>
    </section>
  );
}

export default AuthPage;
