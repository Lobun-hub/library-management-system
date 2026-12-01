import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import type { Request } from 'express';
import type { AuthenticatedUser } from '../auth/jwt.strategy.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { Roles } from '../auth/roles.decorator.js';
import { RolesGuard } from '../auth/roles.guard.js';
import { Role } from '../generated/prisma/enums.js';
import { BookingsService } from './bookings.service.js';
import { CreateBookingDto } from './dto/create-booking.dto.js';

type AuthenticatedRequest = Request & { user: AuthenticatedUser };

@Controller('bookings')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.PATRON)
export class BookingsController {
  constructor(private readonly bookingsService: BookingsService) {}

  @Get()
  listForUser(@Req() request: AuthenticatedRequest) {
    return this.bookingsService.listForUser(request.user.id);
  }

  @Post()
  create(
    @Req() request: AuthenticatedRequest,
    @Body() dto: CreateBookingDto,
  ) {
    return this.bookingsService.create(request.user.id, dto);
  }
}

@Controller('users/bookings')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.PATRON)
export class UserBookingsController {
  constructor(private readonly bookingsService: BookingsService) {}

  @Get()
  listForUser(@Req() request: AuthenticatedRequest) {
    return this.bookingsService.listForUser(request.user.id);
  }

  @Post()
  create(
    @Req() request: AuthenticatedRequest,
    @Body() dto: CreateBookingDto,
  ) {
    return this.bookingsService.create(request.user.id, dto);
  }
}

@Controller('admin/bookings')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.LIBRARIAN)
export class AdminBookingsController {
  constructor(private readonly bookingsService: BookingsService) {}

  @Get()
  listAll() {
    return this.bookingsService.listAll();
  }

  @Patch(':id/cancel')
  cancel(@Param('id') id: string) {
    return this.bookingsService.cancel(id);
  }
}
