import { GUARDS_METADATA } from '@nestjs/common/constants.js';
import { Role } from '../generated/prisma/enums.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { ROLES_KEY } from '../auth/roles.decorator.js';
import { UsersController } from './users.controller.js';

describe('UsersController access metadata', () => {
  it('requires authentication for all user routes', () => {
    expect(Reflect.getMetadata(GUARDS_METADATA, UsersController)).toContain(
      JwtAuthGuard,
    );
  });

  it('restricts reading-list and borrowing endpoints to patrons', () => {
    for (const method of [
      'getReadingList',
      'addToReadingList',
      'removeFromReadingList',
      'clearReadingList',
      'getBorrowedBooks',
      'borrowBook',
      'returnBook',
    ] as const) {
      expect(
        Reflect.getMetadata(ROLES_KEY, UsersController.prototype[method]),
      ).toEqual([Role.PATRON]);
    }
  });
});
