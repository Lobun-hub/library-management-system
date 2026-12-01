import {
  cleanup,
  fireEvent,
  render,
  screen,
} from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { api } from '../api.js';
import AdminBookingsPage from './AdminBookingsPage.jsx';

vi.mock('../api.js', () => ({
  api: { get: vi.fn(), patch: vi.fn() },
  getErrorMessage: vi.fn((error) => error.message),
}));

function renderPage() {
  return render(
    <MemoryRouter>
      <AdminBookingsPage />
    </MemoryRouter>,
  );
}

describe('AdminBookingsPage', () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  beforeEach(() => {
    api.get.mockResolvedValue({
      data: [
        {
          id: 'booking-1',
          date: '2026-12-03T00:00:00.000Z',
          startTime: '09:00',
          endTime: '10:00',
          status: 'CONFIRMED',
          space: { name: 'Quiet Study Room', detail: '1–2 people' },
          user: { name: 'Patron One', email: 'patron@example.test' },
        },
      ],
    });
    api.patch.mockResolvedValue({ data: { status: 'CANCELLED' } });
  });

  it('lets librarians cancel a confirmed booking', async () => {
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    renderPage();

    fireEvent.click(
      await screen.findByRole('button', { name: 'Cancel booking' }),
    );

    expect(api.patch).toHaveBeenCalledWith(
      '/admin/bookings/booking-1/cancel',
    );
    expect(await screen.findByText('CANCELLED')).toBeTruthy();
  });
});
