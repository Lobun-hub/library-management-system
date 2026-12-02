import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { api } from '../../api.js';
import { AppShell } from './AppShell.jsx';

const mocks = vi.hoisted(() => ({
  get: vi.fn(),
  retryProfile: vi.fn(),
  signOut: vi.fn(),
}));

vi.mock('../../api.js', () => ({
  api: { get: mocks.get },
  getErrorMessage: vi.fn((error) => error.message),
}));
vi.mock('../../hooks/useAuth.js', () => ({
  useAuth: () => ({
    user: { id: 'librarian-1', name: 'Librarian One', role: 'LIBRARIAN' },
    loading: false,
    error: '',
    retryProfile: mocks.retryProfile,
    signOut: mocks.signOut,
  }),
}));
vi.mock('../../hooks/useReadingList.js', () => ({
  useReadingList: () => ({ readingList: [] }),
}));

function CurrentPath() {
  const location = useLocation();
  return <output data-testid="current-path">{location.pathname}</output>;
}

function renderShell() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={['/admin/books']}>
        <AppShell>
          <Routes>
            <Route path="*" element={<p>Route content</p>} />
          </Routes>
          <CurrentPath />
        </AppShell>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe('AppShell', () => {
  const dialogPrototype = window.HTMLDialogElement?.prototype;
  const originalShowModal = dialogPrototype?.showModal;
  const originalClose = dialogPrototype?.close;

  beforeAll(() => {
    if (dialogPrototype && !originalShowModal) {
      dialogPrototype.showModal = function showModal() {
        this.setAttribute('open', '');
      };
    }
    if (dialogPrototype && !originalClose) {
      dialogPrototype.close = function close() {
        this.removeAttribute('open');
        this.dispatchEvent(new Event('close'));
      };
    }
  });

  afterAll(() => {
    if (dialogPrototype) {
      dialogPrototype.showModal = originalShowModal;
      dialogPrototype.close = originalClose;
    }
  });

  afterEach(() => {
    cleanup();
    document.documentElement.classList.remove('dark');
    window.localStorage.clear();
  });

  beforeEach(() => {
    mocks.get.mockReset();
    mocks.retryProfile.mockReset();
    mocks.signOut.mockReset();
  });

  it('shows navigation for the authenticated librarian role', () => {
    renderShell();

    expect(screen.getByRole('link', { name: 'Borrow requests' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Study bookings' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Manage catalog' })).toBeTruthy();
  });

  it('switches the persisted theme', async () => {
    window.localStorage.setItem('lobun-theme', 'light');
    renderShell();

    fireEvent.click(screen.getByRole('button', { name: 'Switch to dark mode' }));

    await waitFor(() =>
      expect(document.documentElement.classList.contains('dark')).toBe(true),
    );
    expect(window.localStorage.getItem('lobun-theme')).toBe('dark');
  });

  it('signs out and opens the delayed redirect screen', () => {
    renderShell();

    fireEvent.click(screen.getByRole('button', { name: 'Sign out' }));

    expect(mocks.signOut).toHaveBeenCalledOnce();
    expect(screen.getByTestId('current-path').textContent).toBe('/signed-out');
  });

  it('searches books and opens the selected catalog detail', async () => {
    mocks.get.mockResolvedValue({
      data: [
        {
          id: 'book-1',
          title: 'The Martian',
          author: 'Andy Weir',
        },
      ],
    });
    renderShell();

    fireEvent.click(screen.getByRole('button', { name: 'Search the catalog' }));
    fireEvent.change(screen.getByRole('textbox', { name: 'Search book titles and authors' }), {
      target: { value: 'martian' },
    });

    const bookResult = await screen.findByRole('button', {
      name: /The Martian Andy Weir/,
    });
    fireEvent.click(bookResult);

    await waitFor(() =>
      expect(screen.getByTestId('current-path').textContent).toBe('/books/book-1'),
    );
    expect(api.get).toHaveBeenCalledWith(
      '/books',
      expect.objectContaining({
        params: { search: 'martian', page: 1, limit: 8 },
      }),
    );
  });
});
