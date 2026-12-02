import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { api } from '../api.js';
import ForgotPasswordPage from './ForgotPasswordPage.jsx';
import ResetPasswordPage from './ResetPasswordPage.jsx';

vi.mock('../api.js', () => ({
  api: { post: vi.fn() },
  getErrorMessage: vi.fn((error) => error.message),
}));

describe('password recovery pages', () => {
  afterEach(() => {
    cleanup();
    window.history.replaceState({}, '', '/');
  });

  beforeEach(() => {
    api.post.mockReset();
  });

  it('submits the email address and shows the non-enumerating response', async () => {
    api.post.mockResolvedValue({
      data: {
        message:
          'If an account exists for that email, a password reset link has been sent.',
      },
    });
    render(
      <MemoryRouter>
        <ForgotPasswordPage />
      </MemoryRouter>,
    );

    fireEvent.change(screen.getByLabelText('Email address'), {
      target: { value: 'reader@example.com' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Send reset link' }));

    expect(await screen.findByRole('status')).toBeTruthy();
    expect(api.post).toHaveBeenCalledWith('/auth/forgot-password', {
      email: 'reader@example.com',
    });
  });

  it('submits a matching password using the token from the URL fragment', async () => {
    window.history.replaceState({}, '', '/reset-password#token=secure-reset-token');
    api.post.mockResolvedValue({
      data: { message: 'Your password has been reset. You can now sign in.' },
    });
    render(
      <MemoryRouter>
        <ResetPasswordPage />
      </MemoryRouter>,
    );

    expect(window.location.hash).toBe('');
    fireEvent.change(screen.getByLabelText('New password'), {
      target: { value: 'a-new-secure-password' },
    });
    fireEvent.change(screen.getByLabelText('Confirm new password'), {
      target: { value: 'a-new-secure-password' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Reset password' }));

    expect(await screen.findByRole('status')).toBeTruthy();
    expect(api.post).toHaveBeenCalledWith('/auth/reset-password', {
      token: 'secure-reset-token',
      password: 'a-new-secure-password',
    });
  });

  it('does not submit when password confirmation does not match', () => {
    window.history.replaceState({}, '', '/reset-password#token=secure-reset-token');
    render(
      <MemoryRouter>
        <ResetPasswordPage />
      </MemoryRouter>,
    );

    fireEvent.change(screen.getByLabelText('New password'), {
      target: { value: 'a-new-secure-password' },
    });
    fireEvent.change(screen.getByLabelText('Confirm new password'), {
      target: { value: 'a-different-password' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Reset password' }));

    expect(screen.getByRole('alert').textContent).toBe(
      'The passwords do not match.',
    );
    expect(api.post).not.toHaveBeenCalled();
  });
});
