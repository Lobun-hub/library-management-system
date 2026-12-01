import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '../generated/prisma/client.js';
import { BookingStatus } from '../generated/prisma/enums.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateBookingDto } from './dto/create-booking.dto.js';

function isSerializationFailure(
  error: unknown,
): error is Prisma.PrismaClientKnownRequestError {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === 'P2034'
  );
}

@Injectable()
export class BookingsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(userId: string, dto: CreateBookingDto) {
    if (dto.startTime >= dto.endTime) {
      throw new BadRequestException('End time must be later than start time.');
    }

    const date = new Date(`${dto.date}T00:00:00.000Z`);
    if (
      Number.isNaN(date.getTime()) ||
      date.toISOString().slice(0, 10) !== dto.date
    ) {
      throw new BadRequestException('Choose a valid booking date.');
    }
    if (dto.date < new Date().toISOString().slice(0, 10)) {
      throw new BadRequestException('Booking date cannot be in the past.');
    }

    try {
      const booking = await this.prisma.$transaction(
        async (transaction) => {
          const conflictingBooking = await transaction.booking.findFirst({
            where: {
              spaceId: dto.spaceId,
              date,
              status: BookingStatus.CONFIRMED,
              startTime: { lt: dto.endTime },
              endTime: { gt: dto.startTime },
            },
            select: { id: true },
          });
          if (conflictingBooking) {
            throw new ConflictException(
              'That space is already booked for part of this time.',
            );
          }

          return transaction.booking.create({
            data: {
              userId,
              spaceId: dto.spaceId,
              date,
              startTime: dto.startTime,
              endTime: dto.endTime,
            },
            include: { space: true },
          });
        },
        { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
      );

      return {
        ...booking,
        spaceName: booking.space.name,
      };
    } catch (error) {
      if (isSerializationFailure(error)) {
        throw new ConflictException(
          'The booking schedule changed during this request. Please try again.',
        );
      }
      throw error;
    }
  }

  listForUser(userId: string) {
    return this.prisma.booking.findMany({
      where: { userId },
      include: { space: true },
      orderBy: [{ date: 'asc' }, { startTime: 'asc' }],
    });
  }

  listAll() {
    return this.prisma.booking.findMany({
      include: {
        space: true,
        user: { select: { id: true, name: true, email: true } },
      },
      orderBy: [{ date: 'asc' }, { startTime: 'asc' }],
    });
  }

  async cancel(id: string) {
    const result = await this.prisma.booking.updateMany({
      where: { id, status: BookingStatus.CONFIRMED },
      data: { status: BookingStatus.CANCELLED },
    });
    if (result.count === 0) {
      const booking = await this.prisma.booking.findUnique({
        where: { id },
        select: { id: true },
      });
      if (!booking) {
        throw new NotFoundException('Booking was not found.');
      }
      throw new ConflictException('Only confirmed bookings can be cancelled.');
    }
    return { id, status: BookingStatus.CANCELLED };
  }
}
