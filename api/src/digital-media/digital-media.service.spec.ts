import { BadRequestException } from '@nestjs/common';
import { Test, type TestingModule } from '@nestjs/testing';
import { DigitalMediaKind } from '../generated/prisma/enums.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { UploadDigitalMediaDto } from './dto/upload-digital-media.dto.js';
import { DigitalMediaService } from './digital-media.service.js';
import { SupabaseStorageService } from './supabase-storage.service.js';
import type { UploadedDigitalMediaFile } from './digital-media.types.js';

describe('DigitalMediaService', () => {
  const bookFindUnique = vi.fn();
  const assetCreate = vi.fn();
  const storageUpload = vi.fn();
  const storageRemove = vi.fn();
  let service: DigitalMediaService;
  let module: TestingModule;

  beforeEach(async () => {
    bookFindUnique.mockResolvedValue({ id: 'book-1' });
    assetCreate.mockResolvedValue({
      id: 'asset-1',
      title: 'Sample ebook',
      kind: DigitalMediaKind.EBOOK,
      mimeType: 'application/pdf',
      sizeBytes: 6,
      createdAt: new Date('2026-01-01T00:00:00.000Z'),
    });
    storageUpload.mockResolvedValue(undefined);
    storageRemove.mockResolvedValue(undefined);
    module = await Test.createTestingModule({
      providers: [
        DigitalMediaService,
        {
          provide: PrismaService,
          useValue: {
            book: { findUnique: bookFindUnique },
            digitalMediaAsset: { create: assetCreate },
          },
        },
        {
          provide: SupabaseStorageService,
          useValue: { upload: storageUpload, remove: storageRemove },
        },
      ],
    }).compile();
    service = module.get(DigitalMediaService);
  });

  afterEach(async () => {
    vi.clearAllMocks();
    await module.close();
  });

  it('rejects files that do not have a supported media signature', async () => {
    const invalidFile = {
      originalname: 'ebook.pdf',
      mimetype: 'application/pdf',
      size: 6,
      buffer: Buffer.from('notpdf'),
    } satisfies UploadedDigitalMediaFile;

    await expect(
      service.upload('book-1', { title: 'Sample ebook' }, invalidFile),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(storageUpload).not.toHaveBeenCalled();
    expect(assetCreate).not.toHaveBeenCalled();
  });

  it('stores valid PDF metadata and uses the server-validated content type', async () => {
    const dto: UploadDigitalMediaDto = { title: 'Sample ebook' };
    const pdfFile = {
      originalname: 'ebook.pdf',
      mimetype: 'application/pdf',
      size: 6,
      buffer: Buffer.from('%PDF-1'),
    } satisfies UploadedDigitalMediaFile;

    await service.upload('book-1', dto, pdfFile);

    expect(storageUpload).toHaveBeenCalledWith(
      expect.stringMatching(/^book-1\/.+\.pdf$/),
      pdfFile.buffer,
      'application/pdf',
    );
    expect(assetCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          bookId: 'book-1',
          title: 'Sample ebook',
          kind: DigitalMediaKind.EBOOK,
          mimeType: 'application/pdf',
          sizeBytes: 6,
        }),
        select: expect.objectContaining({
          id: true,
          title: true,
          mimeType: true,
        }),
      }),
    );
  });
});
