import { GUARDS_METADATA } from '@nestjs/common/constants.js';
import { Role } from '../generated/prisma/enums.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { ROLES_KEY } from '../auth/roles.decorator.js';
import { RolesGuard } from '../auth/roles.guard.js';
import { BooksController } from './books.controller.js';

describe('BooksController access metadata', () => {
  it('restricts create, update, and delete to authenticated librarians', () => {
    for (const method of ['create', 'update', 'remove'] as const) {
      const handler = BooksController.prototype[method];
      expect(Reflect.getMetadata(ROLES_KEY, handler)).toEqual([Role.LIBRARIAN]);
      expect(Reflect.getMetadata(GUARDS_METADATA, handler)).toEqual([
        JwtAuthGuard,
        RolesGuard,
      ]);
    }
  });
});
