import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { BorrowStatus } from '../generated/prisma/enums.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { calculateFine } from './fine-calculator.js';
import { CreateBorrowRequestDto } from './dto/create-borrow-request.dto.js';
import { UpdateBorrowRequestDto } from './dto/update-borrow-request.dto.js';

const activeStatuses = [
  BorrowStatus.REQUESTED,
  BorrowStatus.APPROVED,
  BorrowStatus.BORROWED,
  BorrowStatus.OVERDUE,
];

@Injectable()
export class BorrowRequestsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(userId: string, dto: CreateBorrowRequestDto) {
    const readingListItem = await this.prisma.readingListItem.findUnique({
      where: { userId_bookId: { userId, bookId: dto.bookId } },
      include: { book: { select: { title: true, author: true } } },
    });
    if (!readingListItem) {
      throw new NotFoundException(
        'Add this book to your reading list before requesting it.',
      );
    }

    const existingRequest = await this.prisma.borrowRequest.findFirst({
      where: { userId, bookId: dto.bookId, status: { in: activeStatuses } },
      select: { id: true },
    });
    if (existingRequest) {
      throw new ConflictException(
        'You already have an active request for this book.',
      );
    }

    return this.prisma.borrowRequest.create({
      data: {
        userId,
        bookId: dto.bookId,
        bookTitle: readingListItem.book.title,
        bookAuthor: readingListItem.book.author,
      },
    });
  }

  listForUser(userId: string) {
    return this.prisma.borrowRequest.findMany({
      where: { userId },
      orderBy: { requestDate: 'desc' },
    });
  }

  listAll() {
    return this.prisma.borrowRequest.findMany({
      include: {
        user: { select: { id: true, name: true, email: true } },
      },
      orderBy: { requestDate: 'desc' },
    });
  }

  async update(id: string, dto: UpdateBorrowRequestDto) {
    const borrowRequest = await this.prisma.borrowRequest.findUnique({
      where: { id },
      select: { id: true, status: true, dueDate: true },
    });
    if (!borrowRequest) {
      throw new NotFoundException('Borrow request was not found.');
    }
    if (borrowRequest.status === BorrowStatus.RETURNED) {
      throw new ConflictException('A returned request cannot be changed.');
    }

    const dueDate = dto.dueDate ? new Date(dto.dueDate) : borrowRequest.dueDate;
    if (dto.status === BorrowStatus.RETURNED && !dueDate) {
      throw new BadRequestException(
        'Set a due date before marking this request returned.',
      );
    }

    const returnDate =
      dto.status === BorrowStatus.RETURNED ? new Date() : undefined;

    return this.prisma.borrowRequest.update({
      where: { id },
      data: {
        status: dto.status,
        ...(dto.dueDate && { dueDate }),
        ...(returnDate && dueDate && {
          returnDate,
          fineAmount: calculateFine(dueDate, returnDate),
        }),
      },
    });
  }
}
