import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { PrismaModule } from '../prisma/prisma.module.js';
import {
  AdminBorrowRequestsController,
  BorrowRequestsController,
} from './borrow-requests.controller.js';
import { BorrowRequestsService } from './borrow-requests.service.js';

@Module({
  imports: [AuthModule, PrismaModule],
  controllers: [BorrowRequestsController, AdminBorrowRequestsController],
  providers: [BorrowRequestsService],
})
export class BorrowRequestsModule {}
