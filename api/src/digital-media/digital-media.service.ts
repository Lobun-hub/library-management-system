import { randomUUID } from 'node:crypto';
import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { DigitalMediaKind } from '../generated/prisma/enums.js';
import { PrismaService } from '../prisma/prisma.service.js';
import {
  DIGITAL_MEDIA_SIGNED_URL_TTL_SECONDS,
  MAX_DIGITAL_MEDIA_FILE_BYTES,
} from './digital-media.constants.js';
import { UploadDigitalMediaDto } from './dto/upload-digital-media.dto.js';
import type { UploadedDigitalMediaFile } from './digital-media.types.js';
import { SupabaseStorageService } from './supabase-storage.service.js';

const publicAssetSelect = {
  id: true,
  title: true,
  kind: true,
  mimeType: true,
  sizeBytes: true,
  createdAt: true,
} as const;

interface ValidatedMediaFile {
  extension: 'pdf' | 'mp3';
  kind: DigitalMediaKind;
  mimeType: 'application/pdf' | 'audio/mpeg';
}

@Injectable()
export class DigitalMediaService {
  private readonly logger = new Logger(DigitalMediaService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: SupabaseStorageService,
  ) {}

  listForBook(bookId: string) {
    return this.prisma.digitalMediaAsset.findMany({
      where: { bookId },
      select: publicAssetSelect,
      orderBy: { createdAt: 'desc' },
    });
  }

  async upload(
    bookId: string,
    dto: UploadDigitalMediaDto,
    file: UploadedDigitalMediaFile | undefined,
  ) {
    if (!file) {
      throw new BadRequestException('Select a PDF or MP3 file to upload.');
    }
    if (
      !file.buffer?.length ||
      file.size <= 0 ||
      file.size > MAX_DIGITAL_MEDIA_FILE_BYTES
    ) {
      throw new BadRequestException(
        'The file must be non-empty and no larger than 100 MB.',
      );
    }

    const validatedFile = this.validateFile(file);
    const book = await this.prisma.book.findUnique({
      where: { id: bookId },
      select: { id: true },
    });
    if (!book) {
      throw new NotFoundException(`Book ${bookId} was not found.`);
    }

    const storagePath = `${bookId}/${randomUUID()}.${validatedFile.extension}`;
    await this.storage.upload(storagePath, file.buffer, validatedFile.mimeType);

    try {
      return await this.prisma.digitalMediaAsset.create({
        data: {
          bookId,
          title: dto.title,
          kind: validatedFile.kind,
          mimeType: validatedFile.mimeType,
          storagePath,
          sizeBytes: file.size,
        },
        select: publicAssetSelect,
      });
    } catch (error) {
      try {
        await this.storage.remove(storagePath);
      } catch (cleanupError) {
        this.logger.error(
          `Failed to clean up uploaded media after metadata creation failed for book ${bookId}: ${cleanupError instanceof Error ? cleanupError.message : 'Unknown error.'}`,
        );
      }
      throw error;
    }
  }

  async getAccess(bookId: string, assetId: string) {
    const asset = await this.prisma.digitalMediaAsset.findFirst({
      where: { id: assetId, bookId },
      select: {
        ...publicAssetSelect,
        storagePath: true,
      },
    });
    if (!asset) {
      throw new NotFoundException('Digital media was not found for this book.');
    }

    const url = await this.storage.createSignedUrl(
      asset.storagePath,
      DIGITAL_MEDIA_SIGNED_URL_TTL_SECONDS,
    );
    const { storagePath: _storagePath, ...publicAsset } = asset;
    return {
      asset: publicAsset,
      url,
      expiresIn: DIGITAL_MEDIA_SIGNED_URL_TTL_SECONDS,
    };
  }

  async remove(bookId: string, assetId: string) {
    const asset = await this.prisma.digitalMediaAsset.findFirst({
      where: { id: assetId, bookId },
      select: { id: true, storagePath: true },
    });
    if (!asset) {
      throw new NotFoundException('Digital media was not found for this book.');
    }

    await this.storage.remove(asset.storagePath);
    try {
      await this.prisma.digitalMediaAsset.delete({ where: { id: asset.id } });
    } catch (error) {
      this.logger.error(
        `The storage object for digital media ${asset.id} was removed, but its database record could not be deleted: ${error instanceof Error ? error.message : 'Unknown error.'}`,
      );
      throw new ConflictException(
        'The file was removed, but its catalog record could not be updated. Please retry.',
      );
    }
    return { deleted: true };
  }

  private validateFile(file: UploadedDigitalMediaFile): ValidatedMediaFile {
    const extension = file.originalname.toLowerCase().split('.').pop();
    const mimeType = file.mimetype.toLowerCase();
    const genericMimeType = mimeType === 'application/octet-stream';

    if (
      extension === 'pdf' &&
      file.buffer.subarray(0, 5).toString('ascii') === '%PDF-' &&
      (mimeType === 'application/pdf' || genericMimeType)
    ) {
      return {
        extension: 'pdf',
        kind: DigitalMediaKind.EBOOK,
        mimeType: 'application/pdf',
      };
    }

    const isMp3Signature =
      file.buffer.subarray(0, 3).toString('ascii') === 'ID3' ||
      (file.buffer.length >= 2 &&
        file.buffer[0] === 0xff &&
        (file.buffer[1] & 0xe0) === 0xe0);
    if (
      extension === 'mp3' &&
      isMp3Signature &&
      (mimeType === 'audio/mpeg' ||
        mimeType === 'audio/mp3' ||
        mimeType === 'audio/x-mpeg-3' ||
        genericMimeType)
    ) {
      return {
        extension: 'mp3',
        kind: DigitalMediaKind.AUDIOBOOK,
        mimeType: 'audio/mpeg',
      };
    }

    throw new BadRequestException(
      'Only valid PDF e-books and MP3 audiobooks are supported.',
    );
  }
}
