import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { api } from '../api.js';
import { useAuth } from '../hooks/useAuth.js';
import { useReadingList } from '../hooks/useReadingList.js';
import ReadingListPage from './ReadingListPage.jsx';

vi.mock('../api.js', () => ({
  api: { get: vi.fn(), post: vi.fn() },
  getErrorMessage: vi.fn((error) => error.message),
}));
vi.mock('../hooks/useAuth.js', () => ({ useAuth: vi.fn() }));
vi.mock('../hooks/useReadingList.js', () => ({ useReadingList: vi.fn() }));

const book = {
  id: 'book-1',
  title: 'A Test Book',
  author: 'A. Reader',
  genre: { name: 'Fiction' },
};

function renderPage() {
  return render(
    <MemoryRouter>
      <ReadingListPage />
    </MemoryRouter>,
  );
}

describe('ReadingListPage borrow requests', () => {
  afterEach(cleanup);

  beforeEach(() => {
    api.get.mockResolvedValue({ data: [] });
    useAuth.mockReturnValue({
      user: { id: 'patron-1', role: 'PATRON' },
    });
    useReadingList.mockReturnValue({
      readingList: [book],
      loading: false,
      error: '',
      actionError: '',
      addBook: vi.fn(),
      removeBook: vi.fn(),
      clearReadingList: vi.fn(),
      retryLoad: vi.fn(),
    });
  });

  it('submits a borrow request for a saved book and displays its status', async () => {
    api.post.mockResolvedValue({
      data: { id: 'request-1', bookId: book.id, status: 'REQUESTED' },
    });

    renderPage();
    fireEvent.click(await screen.findByRole('button', { name: 'Request to borrow' }));

    expect(await screen.findByText('Request status: REQUESTED')).toBeTruthy();
    expect(api.post).toHaveBeenCalledWith('/borrow-requests', {
      bookId: book.id,
    });
    expect(
      screen.getByRole('button', { name: 'Request submitted' }).hasAttribute('disabled'),
    ).toBe(true);
  });

  it('prevents a second request while a request is active', async () => {
    api.get.mockResolvedValue({
      data: [{ id: 'request-1', bookId: book.id, status: 'APPROVED' }],
    });

    renderPage();

    await waitFor(() => {
      expect(screen.getByText('Request status: APPROVED')).toBeTruthy();
    });
    expect(
      screen.getByRole('button', { name: 'Request submitted' }).hasAttribute('disabled'),
    ).toBe(true);
    expect(api.post).not.toHaveBeenCalled();
  });
});
