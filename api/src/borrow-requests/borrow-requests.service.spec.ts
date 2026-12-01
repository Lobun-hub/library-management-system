import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { BorrowStatus } from '../generated/prisma/enums.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { BorrowRequestsService } from './borrow-requests.service.js';

describe('BorrowRequestsService', () => {
  function createService(prisma: object) {
    return Test.createTestingModule({
      providers: [
        BorrowRequestsService,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();
  }

  it('creates a request using book details from the patron reading list', async () => {
    const prisma = {
      readingListItem: {
        findUnique: vi.fn().mockResolvedValue({
          book: { title: 'The Book', author: 'A. Writer' },
        }),
      },
      borrowRequest: {
        findFirst: vi.fn().mockResolvedValue(null),
        create: vi.fn().mockImplementation(({ data }) =>
          Promise.resolve({
            id: 'request-1',
            ...data,
            status: BorrowStatus.REQUESTED,
          }),
        ),
      },
    };
    const module = await createService(prisma);
    const service = module.get(BorrowRequestsService);

    await expect(
      service.create('patron-1', { bookId: 'book-1' }),
    ).resolves.toMatchObject({
      userId: 'patron-1',
      bookId: 'book-1',
      bookTitle: 'The Book',
      bookAuthor: 'A. Writer',
      status: BorrowStatus.REQUESTED,
    });
    expect(prisma.borrowRequest.create).toHaveBeenCalledWith({
      data: {
        userId: 'patron-1',
        bookId: 'book-1',
        bookTitle: 'The Book',
        bookAuthor: 'A. Writer',
      },
    });
    await module.close();
  });

  it('rejects books outside the reading list and duplicate active requests', async () => {
    const prisma = {
      readingListItem: {
        findUnique: vi
          .fn()
          .mockResolvedValueOnce(null)
          .mockResolvedValueOnce({
            book: { title: 'The Book', author: 'A. Writer' },
          }),
      },
      borrowRequest: {
        findFirst: vi.fn().mockResolvedValue({ id: 'existing-request' }),
        create: vi.fn(),
      },
    };
    const module = await createService(prisma);
    const service = module.get(BorrowRequestsService);

    await expect(
      service.create('patron-1', { bookId: 'book-1' }),
    ).rejects.toThrow(NotFoundException);
    await expect(
      service.create('patron-1', { bookId: 'book-1' }),
    ).rejects.toThrow(ConflictException);
    expect(prisma.borrowRequest.create).not.toHaveBeenCalled();
    await module.close();
  });

  it('calculates fines using the stored due date on return', async () => {
    const dueDate = new Date('2026-01-10T00:00:00.000Z');
    const prisma = {
      borrowRequest: {
        findUnique: vi.fn().mockResolvedValue({
          id: 'request-1',
          status: BorrowStatus.BORROWED,
          dueDate,
        }),
        update: vi.fn().mockImplementation(({ data }) =>
          Promise.resolve({ id: 'request-1', ...data }),
        ),
      },
    };
    const module = await createService(prisma);
    const service = module.get(BorrowRequestsService);
    vi.setSystemTime(new Date('2026-01-13T00:00:00.000Z'));

    await expect(
      service.update('request-1', { status: BorrowStatus.RETURNED }),
    ).resolves.toMatchObject({
      status: BorrowStatus.RETURNED,
      fineAmount: 30,
    });
    expect(prisma.borrowRequest.update).toHaveBeenCalledWith({
      where: { id: 'request-1' },
      data: {
        status: BorrowStatus.RETURNED,
        returnDate: new Date('2026-01-13T00:00:00.000Z'),
        fineAmount: 30,
      },
    });
    vi.useRealTimers();
    await module.close();
  });

  it('requires a due date before a request can be marked returned', async () => {
    const prisma = {
      borrowRequest: {
        findUnique: vi.fn().mockResolvedValue({
          id: 'request-1',
          status: BorrowStatus.BORROWED,
          dueDate: null,
        }),
        update: vi.fn(),
      },
    };
    const module = await createService(prisma);
    const service = module.get(BorrowRequestsService);

    await expect(
      service.update('request-1', { status: BorrowStatus.RETURNED }),
    ).rejects.toThrow(BadRequestException);
    expect(prisma.borrowRequest.update).not.toHaveBeenCalled();
    await module.close();
  });
});
