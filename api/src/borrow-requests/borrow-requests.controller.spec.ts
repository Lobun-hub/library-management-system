import { GUARDS_METADATA } from '@nestjs/common/constants.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { ROLES_KEY } from '../auth/roles.decorator.js';
import { RolesGuard } from '../auth/roles.guard.js';
import { Role } from '../generated/prisma/enums.js';
import {
  AdminBorrowRequestsController,
  BorrowRequestsController,
} from './borrow-requests.controller.js';

describe('BorrowRequestsController access metadata', () => {
  it('restricts patron endpoints to authenticated patrons', () => {
    expect(Reflect.getMetadata(GUARDS_METADATA, BorrowRequestsController)).toEqual([
      JwtAuthGuard,
      RolesGuard,
    ]);
    expect(Reflect.getMetadata(ROLES_KEY, BorrowRequestsController)).toEqual([
      Role.PATRON,
    ]);
  });

  it('restricts admin endpoints to authenticated librarians', () => {
    expect(
      Reflect.getMetadata(GUARDS_METADATA, AdminBorrowRequestsController),
    ).toEqual([JwtAuthGuard, RolesGuard]);
    expect(Reflect.getMetadata(ROLES_KEY, AdminBorrowRequestsController)).toEqual([
      Role.LIBRARIAN,
    ]);
  });
});
