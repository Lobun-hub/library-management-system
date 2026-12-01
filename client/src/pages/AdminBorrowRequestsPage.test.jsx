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
import AdminBorrowRequestsPage from './AdminBorrowRequestsPage.jsx';

vi.mock('../api.js', () => ({
  api: { get: vi.fn(), patch: vi.fn() },
  getErrorMessage: vi.fn((error) => error.message),
}));

const request = {
  id: 'request-1',
  bookTitle: 'A Test Book',
  bookAuthor: 'A. Writer',
  requestDate: '2026-12-01T10:00:00.000Z',
  status: 'REQUESTED',
  dueDate: null,
  fineAmount: 0,
  user: { name: 'Patron One', email: 'patron@example.test' },
};

function renderPage() {
  return render(
    <MemoryRouter>
      <AdminBorrowRequestsPage />
    </MemoryRouter>,
  );
}

describe('AdminBorrowRequestsPage', () => {
  afterEach(cleanup);

  beforeEach(() => {
    api.get.mockResolvedValue({ data: [request] });
    api.patch.mockImplementation((_url, data) =>
      Promise.resolve({
        data: {
          ...request,
          ...data,
          dueDate: data.dueDate
            ? new Date(`${data.dueDate}T00:00:00.000Z`).toISOString()
            : request.dueDate,
          fineAmount: data.status === 'RETURNED' ? 30 : 0,
        },
      }),
    );
  });

  it('approves, lends and records a return with the calculated fine', async () => {
    renderPage();

    const dueDateInput = await screen.findByLabelText('Due date');
    fireEvent.change(dueDateInput, { target: { value: '2026-12-10' } });
    fireEvent.click(screen.getByRole('button', { name: 'Approve' }));

    await waitFor(() => {
      expect(api.patch).toHaveBeenLastCalledWith(
        '/admin/borrow-requests/request-1',
        { status: 'APPROVED', dueDate: '2026-12-10' },
      );
    });
    fireEvent.click(await screen.findByRole('button', { name: 'Mark borrowed' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Mark returned' }));

    const successMessage = await screen.findByRole('status');
    expect(successMessage.textContent).toContain(
      'Return recorded. Fine calculated: 30.',
    );
    expect(api.patch).toHaveBeenLastCalledWith(
      '/admin/borrow-requests/request-1',
      { status: 'RETURNED' },
    );
  });
});
