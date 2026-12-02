import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { api } from '../api.js';
import { useAuth } from '../hooks/useAuth.js';
import { useReadingList } from '../hooks/useReadingList.js';
import BookDetail from './BookDetail.jsx';

vi.mock('../api.js', () => ({
  api: { get: vi.fn() },
  getErrorMessage: vi.fn((error) => error.message),
}));
vi.mock('../hooks/useAuth.js', () => ({ useAuth: vi.fn() }));
vi.mock('../hooks/useReadingList.js', () => ({ useReadingList: vi.fn() }));

function renderPage() {
  return render(
    <MemoryRouter initialEntries={['/books/book-1']}>
      <Routes>
        <Route path="/books/:id" element={<BookDetail />} />
      </Routes>
    </MemoryRouter>,
  );
}

describe('BookDetail', () => {
  afterEach(cleanup);

  beforeEach(() => {
    api.get.mockReturnValue(new Promise(() => {}));
    useAuth.mockReturnValue({
      user: { id: 'patron-1', role: 'PATRON' },
      loading: false,
      error: '',
    });
    useReadingList.mockReturnValue({
      readingList: [],
      addBook: vi.fn(),
      removeBook: vi.fn(),
      loading: false,
      actionError: '',
    });
  });

  it('keeps the loading state renderable for an authenticated patron', () => {
    renderPage();

    expect(screen.getByRole('status').textContent).toBe('Opening this book...');
  });
});
