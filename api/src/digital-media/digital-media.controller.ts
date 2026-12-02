import {
  Body,
  Controller,
  Delete,
  Get,
  MaxFileSizeValidator,
  Param,
  ParseFilePipe,
  Post,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { Roles } from '../auth/roles.decorator.js';
import { RolesGuard } from '../auth/roles.guard.js';
import { Role } from '../generated/prisma/enums.js';
import { UploadDigitalMediaDto } from './dto/upload-digital-media.dto.js';
import { DigitalMediaService } from './digital-media.service.js';
import { MAX_DIGITAL_MEDIA_FILE_BYTES } from './digital-media.constants.js';
import type { UploadedDigitalMediaFile } from './digital-media.types.js';

@Controller('books/:bookId/digital-media')
export class DigitalMediaController {
  constructor(private readonly digitalMediaService: DigitalMediaService) {}

  @Get()
  listForBook(@Param('bookId') bookId: string) {
    return this.digitalMediaService.listForBook(bookId);
  }

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.LIBRARIAN)
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: MAX_DIGITAL_MEDIA_FILE_BYTES },
    }),
  )
  upload(
    @Param('bookId') bookId: string,
    @Body() dto: UploadDigitalMediaDto,
    @UploadedFile(
      new ParseFilePipe({
        validators: [
          new MaxFileSizeValidator({ maxSize: MAX_DIGITAL_MEDIA_FILE_BYTES }),
        ],
        fileIsRequired: false,
      }),
    )
    file: UploadedDigitalMediaFile | undefined,
  ) {
    return this.digitalMediaService.upload(bookId, dto, file);
  }

  @Get(':assetId/access')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.PATRON, Role.LIBRARIAN)
  getAccess(
    @Param('bookId') bookId: string,
    @Param('assetId') assetId: string,
  ) {
    return this.digitalMediaService.getAccess(bookId, assetId);
  }

  @Delete(':assetId')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.LIBRARIAN)
  remove(
    @Param('bookId') bookId: string,
    @Param('assetId') assetId: string,
  ) {
    return this.digitalMediaService.remove(bookId, assetId);
  }
}
