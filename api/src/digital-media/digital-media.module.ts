import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { PrismaModule } from '../prisma/prisma.module.js';
import { DigitalMediaController } from './digital-media.controller.js';
import { DigitalMediaService } from './digital-media.service.js';
import { SupabaseStorageService } from './supabase-storage.service.js';

@Module({
  imports: [AuthModule, PrismaModule],
  controllers: [DigitalMediaController],
  providers: [DigitalMediaService, SupabaseStorageService],
})
export class DigitalMediaModule {}
