import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateBookDto } from './dto/create-book.dto.js';
import { FindBooksQueryDto } from './dto/find-books-query.dto.js';
import { UpdateBookDto } from './dto/update-book.dto.js';

function isSerializationFailure(
  error: unknown,
): error is Prisma.PrismaClientKnownRequestError {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === 'P2034'
  );
}

@Injectable()
export class BooksService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateBookDto) {
    await this.ensureGenreExists(dto.genreId);
    return this.prisma.book.create({
      data: {
        title: dto.title,
        author: dto.author,
        description: dto.description,
        isbn: dto.isbn,
        totalCopies: dto.totalCopies,
        genreId: dto.genreId,
        availableCopies: dto.totalCopies,
      },
      include: { genre: true },
    });
  }

  findAll({ genreId, search, page, limit }: FindBooksQueryDto) {
    const where: Prisma.BookWhereInput = {};
    if (genreId) {
      where.genreId = genreId;
    }
    if (search) {
      where.OR = [
        { title: { contains: search, mode: 'insensitive' } },
        { author: { contains: search, mode: 'insensitive' } },
      ];
    }

    return this.prisma.book.findMany({
      where,
      include: { genre: true },
      orderBy: { title: 'asc' },
      skip: (page - 1) * limit,
      take: limit,
    });
  }

  async findOne(id: string) {
    const book = await this.prisma.book.findUnique({
      where: { id },
      include: { genre: true },
    });
    if (!book) {
      throw new NotFoundException(`Book ${id} was not found.`);
    }
    return book;
  }

  async update(id: string, dto: UpdateBookDto) {
    if (dto.genreId) {
      await this.ensureGenreExists(dto.genreId);
    }
    try {
      return await this.prisma.$transaction(
        async (transaction) => {
          const currentBook = await transaction.book.findUnique({
            where: { id },
            select: { id: true },
          });
          if (!currentBook) {
            throw new NotFoundException(`Book ${id} was not found.`);
          }

          let availableCopies: number | undefined;
          if (dto.totalCopies !== undefined) {
            const activeBorrowings = await transaction.borrowing.count({
              where: { bookId: id, returnedAt: null },
            });
            if (dto.totalCopies < activeBorrowings) {
              throw new BadRequestException(
                'Total copies cannot be lower than the number currently borrowed.',
              );
            }
            availableCopies = dto.totalCopies - activeBorrowings;
          }

          return transaction.book.update({
            where: { id },
            data: {
              ...(dto.title !== undefined && { title: dto.title }),
              ...(dto.author !== undefined && { author: dto.author }),
              ...(dto.description !== undefined && {
                description: dto.description,
              }),
              ...(dto.isbn !== undefined && { isbn: dto.isbn }),
              ...(dto.totalCopies !== undefined && {
                totalCopies: dto.totalCopies,
              }),
              ...(dto.genreId !== undefined && { genreId: dto.genreId }),
              ...(availableCopies !== undefined && { availableCopies }),
            },
            include: { genre: true },
          });
        },
        { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
      );
    } catch (error) {
      if (isSerializationFailure(error)) {
        throw new ConflictException(
          'The catalog changed during this update. Please try again.',
        );
      }
      throw error;
    }
  }

  async remove(id: string) {
    try {
      return await this.prisma.$transaction(
        async (transaction) => {
          const book = await transaction.book.findUnique({
            where: { id },
            select: { id: true },
          });
          if (!book) {
            throw new NotFoundException(`Book ${id} was not found.`);
          }

          const borrowing = await transaction.borrowing.findFirst({
            where: { bookId: id },
            select: { id: true },
          });
          if (borrowing) {
            throw new ConflictException(
              'Books with borrowing history cannot be deleted.',
            );
          }
          const digitalMedia = await transaction.digitalMediaAsset.findFirst({
            where: { bookId: id },
            select: { id: true },
          });
          if (digitalMedia) {
            throw new ConflictException(
              'Remove the book’s digital media before deleting it.',
            );
          }
          return transaction.book.delete({ where: { id } });
        },
        { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
      );
    } catch (error) {
      if (isSerializationFailure(error)) {
        throw new ConflictException(
          'The book changed during deletion. Please try again.',
        );
      }
      throw error;
    }
  }

  private async ensureGenreExists(id: string): Promise<void> {
    const genre = await this.prisma.genre.findUnique({
      where: { id },
      select: { id: true },
    });
    if (!genre) {
      throw new NotFoundException(`Genre ${id} was not found.`);
    }
  }
}
