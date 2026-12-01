import {
  Body,
  Controller,
  Delete,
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
import { DeleteProfileDto } from './dto/delete-profile.dto.js';
import { UpdateProfileDto } from './dto/update-profile.dto.js';
import { UsersService } from './users.service.js';

type AuthenticatedRequest = Request & { user: AuthenticatedUser };

@Controller('users')
@UseGuards(JwtAuthGuard)
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get('profile')
  getProfile(@Req() request: AuthenticatedRequest) {
    return this.usersService.getProfile(request.user.id);
  }

  @Patch('profile')
  updateProfile(
    @Req() request: AuthenticatedRequest,
    @Body() dto: UpdateProfileDto,
  ) {
    return this.usersService.updateProfile(request.user.id, dto);
  }

  @Delete('profile')
  deleteProfile(
    @Req() request: AuthenticatedRequest,
    @Body() dto: DeleteProfileDto,
  ) {
    return this.usersService.deleteProfile(request.user.id, dto);
  }

  @Get('reading-list')
  @UseGuards(RolesGuard)
  @Roles(Role.PATRON)
  getReadingList(@Req() request: AuthenticatedRequest) {
    return this.usersService.getReadingList(request.user.id);
  }

  @Post('reading-list/:bookId')
  @UseGuards(RolesGuard)
  @Roles(Role.PATRON)
  addToReadingList(
    @Req() request: AuthenticatedRequest,
    @Param('bookId') bookId: string,
  ) {
    return this.usersService.addToReadingList(request.user.id, bookId);
  }

  @Delete('reading-list')
  @UseGuards(RolesGuard)
  @Roles(Role.PATRON)
  clearReadingList(@Req() request: AuthenticatedRequest) {
    return this.usersService.clearReadingList(request.user.id);
  }

  @Delete('reading-list/:bookId')
  @UseGuards(RolesGuard)
  @Roles(Role.PATRON)
  removeFromReadingList(
    @Req() request: AuthenticatedRequest,
    @Param('bookId') bookId: string,
  ) {
    return this.usersService.removeFromReadingList(request.user.id, bookId);
  }

  @Get('borrowed-books')
  @UseGuards(RolesGuard)
  @Roles(Role.PATRON)
  getBorrowedBooks(@Req() request: AuthenticatedRequest) {
    return this.usersService.getBorrowings(request.user.id);
  }

  @Post('borrowed-books/:bookId')
  @UseGuards(RolesGuard)
  @Roles(Role.PATRON)
  borrowBook(
    @Req() request: AuthenticatedRequest,
    @Param('bookId') bookId: string,
  ) {
    return this.usersService.borrowBook(request.user.id, bookId);
  }

  @Patch('borrowed-books/:borrowingId/return')
  @UseGuards(RolesGuard)
  @Roles(Role.PATRON)
  returnBook(
    @Req() request: AuthenticatedRequest,
    @Param('borrowingId') borrowingId: string,
  ) {
    return this.usersService.returnBook(request.user.id, borrowingId);
  }
}
