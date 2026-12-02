import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import SignedOutPage from './SignedOutPage.jsx';

function CurrentPath() {
  const location = useLocation();
  return <output data-testid="current-path">{location.pathname}</output>;
}

function renderPage() {
  return render(
    <MemoryRouter initialEntries={['/signed-out']}>
      <Routes>
        <Route path="/signed-out" element={<SignedOutPage />} />
        <Route path="/login" element={<p>Login page</p>} />
      </Routes>
      <CurrentPath />
    </MemoryRouter>,
  );
}

describe('SignedOutPage', () => {
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it('redirects to login after 15 seconds and offers immediate navigation', async () => {
    vi.useFakeTimers();
    renderPage();

    expect(screen.getByText(/Redirecting to sign in in 15 seconds/)).toBeTruthy();

    for (let second = 0; second < 14; second += 1) {
      await act(async () => vi.advanceTimersByTimeAsync(1000));
    }
    expect(screen.getByTestId('current-path').textContent).toBe('/signed-out');

    await act(async () => vi.advanceTimersByTimeAsync(1000));
    expect(screen.getByText('Login page')).toBeTruthy();
    expect(screen.getByTestId('current-path').textContent).toBe('/login');
  });

  it('lets the user skip the countdown', () => {
    renderPage();

    fireEvent.click(screen.getByRole('link', { name: /sign in now/i }));

    expect(screen.getByTestId('current-path').textContent).toBe('/login');
  });
});
