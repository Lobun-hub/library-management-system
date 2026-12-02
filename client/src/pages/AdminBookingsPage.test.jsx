import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { api } from '../api.js';
import AdminBookingsPage from './AdminBookingsPage.jsx';

vi.mock('../api.js', () => ({
  api: { get: vi.fn(), patch: vi.fn() },
  getErrorMessage: vi.fn((error) => error.message),
}));

function dateInCurrentWeek(dayOffset) {
  const date = new Date();
  date.setHours(0, 0, 0, 0);
  date.setDate(date.getDate() - ((date.getDay() + 6) % 7) + dayOffset);
  const localDate = new Date(
    date.getTime() - date.getTimezoneOffset() * 60_000,
  );
  return `${localDate.toISOString().slice(0, 10)}T00:00:00.000Z`;
}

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
          date: dateInCurrentWeek(2),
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

  it('shows bookings in their week and navigates to the next week', async () => {
    api.get.mockResolvedValue({
      data: [
        {
          id: 'booking-current',
          date: dateInCurrentWeek(2),
          startTime: '09:00',
          endTime: '10:00',
          status: 'CONFIRMED',
          space: { name: 'Quiet Study Room' },
          user: { name: 'Current Week Patron' },
        },
        {
          id: 'booking-next',
          date: dateInCurrentWeek(9),
          startTime: '11:00',
          endTime: '12:00',
          status: 'CONFIRMED',
          space: { name: 'Window Desk' },
          user: { name: 'Next Week Patron' },
        },
      ],
    });

    renderPage();
    const calendar = await screen.findByRole('region', {
      name: 'Weekly booking calendar',
    });

    expect(within(calendar).getByText('Current Week Patron')).toBeTruthy();
    expect(within(calendar).queryByText('Next Week Patron')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Next week' }));

    expect(within(calendar).queryByText('Current Week Patron')).toBeNull();
    expect(within(calendar).getByText('Next Week Patron')).toBeTruthy();
  });
});
