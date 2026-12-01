import { ConflictException, NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { hash } from 'bcryptjs';
import { PrismaService } from '../prisma/prisma.service.js';
import { DeleteProfileDto } from './dto/delete-profile.dto.js';
import { UsersService } from './users.service.js';

describe('UsersService', () => {
  it('creates a seven-day loan and decrements only available inventory', async () => {
    const borrowing = {
      book: {
        findUnique: vi
          .fn()
          .mockResolvedValue({ id: 'book-1', availableCopies: 2 }),
        updateMany: vi.fn().mockResolvedValue({ count: 1 }),
      },
      borrowing: {
        findFirst: vi.fn().mockResolvedValue(null),
        create: vi
          .fn()
          .mockImplementation(({ data }) =>
            Promise.resolve({ id: 'loan-1', ...data }),
          ),
      },
    };
    const $transaction = vi.fn(
      async (callback: (transaction: typeof borrowing) => Promise<unknown>) =>
        callback(borrowing),
    );
    const module = await Test.createTestingModule({
      providers: [
        UsersService,
        { provide: PrismaService, useValue: { $transaction } },
      ],
    }).compile();
    const service = module.get(UsersService);

    await service.borrowBook('member-1', 'book-1');

    expect(borrowing.borrowing.findFirst).toHaveBeenCalledWith({
      where: { userId: 'member-1', bookId: 'book-1', returnedAt: null },
      select: { id: true },
    });
    expect(borrowing.book.updateMany).toHaveBeenCalledWith({
      where: { id: 'book-1', availableCopies: { gt: 0 } },
      data: { availableCopies: { decrement: 1 } },
    });
    const dueAt = borrowing.borrowing.create.mock.calls[0]?.[0].data.dueAt;
    expect(dueAt).toBeInstanceOf(Date);
    expect(dueAt?.getTime()).toBeGreaterThan(
      Date.now() + 6 * 24 * 60 * 60 * 1000,
    );
    expect(dueAt?.getTime()).toBeLessThan(Date.now() + 8 * 24 * 60 * 60 * 1000);
    await module.close();
  });

  it('scopes returns to the authenticated user', async () => {
    const borrowing = {
      borrowing: {
        findFirst: vi.fn().mockResolvedValue(null),
        updateMany: vi.fn(),
      },
      book: { update: vi.fn() },
    };
    const $transaction = vi.fn(
      async (callback: (transaction: typeof borrowing) => Promise<unknown>) =>
        callback(borrowing),
    );
    const module = await Test.createTestingModule({
      providers: [
        UsersService,
        { provide: PrismaService, useValue: { $transaction } },
      ],
    }).compile();
    const service = module.get(UsersService);

    await expect(
      service.returnBook('member-1', 'another-members-loan'),
    ).rejects.toThrow(NotFoundException);
    expect(borrowing.borrowing.findFirst).toHaveBeenCalledWith({
      where: { id: 'another-members-loan', userId: 'member-1' },
      select: { id: true, bookId: true, returnedAt: true },
    });
    expect(borrowing.book.update).not.toHaveBeenCalled();
    await module.close();
  });

  it('scopes reading-list removal to the authenticated user', async () => {
    const deleteMany = vi.fn().mockResolvedValue({ count: 1 });
    const module = await Test.createTestingModule({
      providers: [
        UsersService,
        {
          provide: PrismaService,
          useValue: { readingListItem: { deleteMany } },
        },
      ],
    }).compile();
    const service = module.get(UsersService);

    await service.removeFromReadingList('member-1', 'book-1');

    expect(deleteMany).toHaveBeenCalledWith({
      where: { userId: 'member-1', bookId: 'book-1' },
    });
    await module.close();
  });

  it('blocks profile deletion while the member has an active loan', async () => {
    const password = 'correct-horse-battery';
    const user = {
      findUnique: vi.fn().mockResolvedValue({
        id: 'member-1',
        password: await hash(password, 4),
      }),
    };
    const transaction = {
      borrowing: { count: vi.fn().mockResolvedValue(1) },
      user: { delete: vi.fn() },
    };
    const $transaction = vi.fn(
      async (callback: (tx: typeof transaction) => Promise<unknown>) =>
        callback(transaction),
    );
    const module = await Test.createTestingModule({
      providers: [
        UsersService,
        { provide: PrismaService, useValue: { user, $transaction } },
      ],
    }).compile();
    const service = module.get(UsersService);
    const dto: DeleteProfileDto = { password };

    await expect(service.deleteProfile('member-1', dto)).rejects.toThrow(
      ConflictException,
    );
    expect(transaction.user.delete).not.toHaveBeenCalled();
    await module.close();
  });
});
