import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { compare, hash } from 'bcryptjs';
import { DeleteProfileDto } from './dto/delete-profile.dto.js';
import { UpdateProfileDto } from './dto/update-profile.dto.js';

const publicProfileSelect = {
  id: true,
  name: true,
  email: true,
  role: true,
  createdAt: true,
} as const;

const activeLoanUniqueError = 'You already have an active loan for this title.';

function isSerializationFailure(
  error: unknown,
): error is Prisma.PrismaClientKnownRequestError {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === 'P2034'
  );
}

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  async getProfile(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: publicProfileSelect,
    });
    if (!user) {
      throw new NotFoundException('Profile was not found.');
    }
    return user;
  }

  async updateProfile(userId: string, dto: UpdateProfileDto) {
    if (!dto.name && !dto.email && !dto.newPassword) {
      throw new BadRequestException('Provide at least one profile change.');
    }
    if (dto.currentPassword && !dto.newPassword) {
      throw new BadRequestException(
        'A new password is required when providing the current password.',
      );
    }
    if (dto.newPassword && !dto.currentPassword) {
      throw new BadRequestException(
        'The current password is required to change your password.',
      );
    }

    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, password: true },
    });
    if (!user) {
      throw new NotFoundException('Profile was not found.');
    }

    let password: string | undefined;
    if (dto.newPassword) {
      if (Buffer.byteLength(dto.newPassword, 'utf8') > 72) {
        throw new BadRequestException('Password must be at most 72 bytes.');
      }
      if (
        !user.password ||
        !(await compare(dto.currentPassword!, user.password))
      ) {
        throw new UnauthorizedException('Current password is incorrect.');
      }
      password = await hash(dto.newPassword, 12);
    }

    try {
      return await this.prisma.user.update({
        where: { id: userId },
        data: {
          ...(dto.name !== undefined && { name: dto.name.trim() }),
          ...(dto.email !== undefined && { email: dto.email.toLowerCase() }),
          ...(password && { password }),
        },
        select: publicProfileSelect,
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException(
          'An account with this email already exists.',
        );
      }
      throw error;
    }
  }

  async deleteProfile(userId: string, dto: DeleteProfileDto): Promise<void> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, password: true },
    });
    if (!user) {
      throw new NotFoundException('Profile was not found.');
    }
    if (!user.password || !(await compare(dto.password, user.password))) {
      throw new UnauthorizedException('Password is incorrect.');
    }

    try {
      await this.prisma.$transaction(
        async (transaction) => {
          const activeBorrowings = await transaction.borrowing.count({
            where: { userId, returnedAt: null },
          });
          if (activeBorrowings > 0) {
            throw new ConflictException(
              'Return all borrowed books before deleting your profile.',
            );
          }
          await transaction.user.delete({ where: { id: userId } });
        },
        { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
      );
    } catch (error) {
      if (isSerializationFailure(error)) {
        throw new ConflictException(
          'Your account changed during deletion. Please try again.',
        );
      }
      throw error;
    }
  }

  getReadingList(userId: string) {
    return this.prisma.readingListItem.findMany({
      where: { userId },
      include: { book: { include: { genre: true } } },
      orderBy: { createdAt: 'desc' },
    });
  }

  async addToReadingList(userId: string, bookId: string) {
    const book = await this.prisma.book.findUnique({
      where: { id: bookId },
      select: { id: true },
    });
    if (!book) {
      throw new NotFoundException(`Book ${bookId} was not found.`);
    }

    return this.prisma.readingListItem.upsert({
      where: { userId_bookId: { userId, bookId } },
      update: {},
      create: { userId, bookId },
      include: { book: { include: { genre: true } } },
    });
  }

  async removeFromReadingList(userId: string, bookId: string): Promise<void> {
    const result = await this.prisma.readingListItem.deleteMany({
      where: { userId, bookId },
    });
    if (result.count === 0) {
      throw new NotFoundException('That book is not in your reading list.');
    }
  }

  clearReadingList(userId: string) {
    return this.prisma.readingListItem.deleteMany({ where: { userId } });
  }

  getBorrowings(userId: string) {
    return this.prisma.borrowing.findMany({
      where: { userId },
      include: { book: { include: { genre: true } } },
      orderBy: { borrowedAt: 'desc' },
    });
  }

  async borrowBook(userId: string, bookId: string) {
    try {
      return await this.prisma.$transaction(
        async (transaction) => {
          const book = await transaction.book.findUnique({
            where: { id: bookId },
            select: { id: true, availableCopies: true },
          });
          if (!book) {
            throw new NotFoundException(`Book ${bookId} was not found.`);
          }

          const existingBorrowing = await transaction.borrowing.findFirst({
            where: { userId, bookId, returnedAt: null },
            select: { id: true },
          });
          if (existingBorrowing) {
            throw new ConflictException(activeLoanUniqueError);
          }

          const inventoryUpdate = await transaction.book.updateMany({
            where: { id: bookId, availableCopies: { gt: 0 } },
            data: { availableCopies: { decrement: 1 } },
          });
          if (inventoryUpdate.count === 0) {
            throw new ConflictException(
              'No copies of this book are available.',
            );
          }

          const dueAt = new Date();
          dueAt.setDate(dueAt.getDate() + 7);
          return transaction.borrowing.create({
            data: { userId, bookId, dueAt },
            include: { book: { include: { genre: true } } },
          });
        },
        { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
      );
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException(activeLoanUniqueError);
      }
      if (isSerializationFailure(error)) {
        throw new ConflictException(
          'The catalog changed during this request. Please try again.',
        );
      }
      throw error;
    }
  }

  async returnBook(userId: string, borrowingId: string) {
    try {
      return await this.prisma.$transaction(
        async (transaction) => {
          const borrowing = await transaction.borrowing.findFirst({
            where: { id: borrowingId, userId },
            select: { id: true, bookId: true, returnedAt: true },
          });
          if (!borrowing) {
            throw new NotFoundException('Borrowed book was not found.');
          }
          if (borrowing.returnedAt) {
            throw new ConflictException('This book has already been returned.');
          }

          const result = await transaction.borrowing.updateMany({
            where: { id: borrowingId, userId, returnedAt: null },
            data: { returnedAt: new Date() },
          });
          if (result.count === 0) {
            throw new ConflictException('This book has already been returned.');
          }

          await transaction.book.update({
            where: { id: borrowing.bookId },
            data: { availableCopies: { increment: 1 } },
          });

          return transaction.borrowing.findUniqueOrThrow({
            where: { id: borrowingId },
            include: { book: { include: { genre: true } } },
          });
        },
        { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
      );
    } catch (error) {
      if (isSerializationFailure(error)) {
        throw new ConflictException(
          'This return was changed by another request. Please refresh and try again.',
        );
      }
      throw error;
    }
  }
}
