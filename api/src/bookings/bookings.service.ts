import {
  BadRequestException,
  ConflictException,
  Injectable,
} from '@nestjs/common';
import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateBookingDto } from './dto/create-booking.dto.js';

const studySpaces = {
  'quiet-room': 'Quiet Study Room',
  'collaboration-table': 'Collaboration Table',
  'window-desk': 'Window Desk',
} as const;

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
          const conflictingBooking = await transaction.spaceBooking.findFirst({
            where: {
              spaceId: dto.spaceId,
              date,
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

          return transaction.spaceBooking.create({
            data: {
              userId,
              spaceId: dto.spaceId,
              date,
              startTime: dto.startTime,
              endTime: dto.endTime,
            },
          });
        },
        { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
      );

      return {
        ...booking,
        spaceName: studySpaces[dto.spaceId],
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
    return this.prisma.spaceBooking.findMany({
      where: { userId },
      orderBy: [{ date: 'asc' }, { startTime: 'asc' }],
    });
  }
}
