import { BadRequestException, ConflictException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { BookingStatus } from '../generated/prisma/enums.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { BookingsService } from './bookings.service.js';

describe('BookingsService', () => {
  it('cancels a confirmed booking', async () => {
    const booking = {
      updateMany: vi.fn().mockResolvedValue({ count: 1 }),
    };
    const module = await Test.createTestingModule({
      providers: [
        BookingsService,
        { provide: PrismaService, useValue: { booking } },
      ],
    }).compile();
    const service = module.get(BookingsService);

    await expect(service.cancel('booking-1')).resolves.toEqual({
      id: 'booking-1',
      status: BookingStatus.CANCELLED,
    });
    expect(booking.updateMany).toHaveBeenCalledWith({
      where: { id: 'booking-1', status: BookingStatus.CONFIRMED },
      data: { status: BookingStatus.CANCELLED },
    });
    await module.close();
  });

  it('rejects cancelling a booking that is missing or already cancelled', async () => {
    const booking = {
      updateMany: vi.fn().mockResolvedValue({ count: 0 }),
      findUnique: vi.fn().mockResolvedValueOnce(null).mockResolvedValueOnce({
        id: 'booking-1',
      }),
    };
    const module = await Test.createTestingModule({
      providers: [
        BookingsService,
        { provide: PrismaService, useValue: { booking } },
      ],
    }).compile();
    const service = module.get(BookingsService);

    await expect(service.cancel('missing')).rejects.toThrow(
      'Booking was not found.',
    );
    await expect(service.cancel('booking-1')).rejects.toThrow(
      'Only confirmed bookings can be cancelled.',
    );
    await module.close();
  });

  it('creates a booking for the requesting patron when the time is available', async () => {
    const booking = {
      findFirst: vi.fn().mockResolvedValue(null),
      create: vi.fn().mockImplementation(({ data }) =>
        Promise.resolve({
          id: 'booking-1',
          ...data,
          space: { name: 'Quiet Study Room' },
        }),
      ),
    };
    const $transaction = vi.fn(
      async (callback: (tx: { booking: typeof booking }) => Promise<unknown>) =>
        callback({ booking }),
    );
    const module = await Test.createTestingModule({
      providers: [
        BookingsService,
        { provide: PrismaService, useValue: { $transaction } },
      ],
    }).compile();
    const service = module.get(BookingsService);
    const date = new Date(Date.now() + 86_400_000).toISOString().slice(0, 10);

    await expect(
      service.create('patron-1', {
        spaceId: 'quiet-room',
        date,
        startTime: '09:00',
        endTime: '10:00',
      }),
    ).resolves.toMatchObject({
      id: 'booking-1',
      userId: 'patron-1',
      spaceName: 'Quiet Study Room',
    });
    expect(booking.findFirst).toHaveBeenCalledWith({
      where: {
        spaceId: 'quiet-room',
        date: new Date(`${date}T00:00:00.000Z`),
        status: BookingStatus.CONFIRMED,
        startTime: { lt: '10:00' },
        endTime: { gt: '09:00' },
      },
      select: { id: true },
    });
    await module.close();
  });

  it('rejects invalid time ranges and overlapping bookings', async () => {
    const booking = {
      findFirst: vi.fn().mockResolvedValue({ id: 'existing-booking' }),
      create: vi.fn(),
    };
    const $transaction = vi.fn(
      async (callback: (tx: { booking: typeof booking }) => Promise<unknown>) =>
        callback({ booking }),
    );
    const module = await Test.createTestingModule({
      providers: [
        BookingsService,
        { provide: PrismaService, useValue: { $transaction } },
      ],
    }).compile();
    const service = module.get(BookingsService);
    const date = new Date(Date.now() + 86_400_000).toISOString().slice(0, 10);

    await expect(
      service.create('patron-1', {
        spaceId: 'quiet-room',
        date,
        startTime: '10:00',
        endTime: '09:00',
      }),
    ).rejects.toThrow(BadRequestException);
    await expect(
      service.create('patron-1', {
        spaceId: 'quiet-room',
        date,
        startTime: '09:00',
        endTime: '10:00',
      }),
    ).rejects.toThrow(ConflictException);
    expect(booking.create).not.toHaveBeenCalled();
    await module.close();
  });
});
