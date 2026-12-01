import { GUARDS_METADATA } from '@nestjs/common/constants.js';
import { Role } from '../generated/prisma/enums.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { RolesGuard } from '../auth/roles.guard.js';
import { ROLES_KEY } from '../auth/roles.decorator.js';
import {
  AdminBookingsController,
  BookingsController,
} from './bookings.controller.js';

describe('BookingsController access metadata', () => {
  it('requires authentication and patron access', () => {
    expect(Reflect.getMetadata(GUARDS_METADATA, BookingsController)).toEqual([
      JwtAuthGuard,
      RolesGuard,
    ]);
    expect(Reflect.getMetadata(ROLES_KEY, BookingsController)).toEqual([
      Role.PATRON,
    ]);
  });
});

describe('AdminBookingsController access metadata', () => {
  it('requires authentication and librarian access', () => {
    expect(Reflect.getMetadata(GUARDS_METADATA, AdminBookingsController)).toEqual([
      JwtAuthGuard,
      RolesGuard,
    ]);
    expect(Reflect.getMetadata(ROLES_KEY, AdminBookingsController)).toEqual([
      Role.LIBRARIAN,
    ]);
  });
});
