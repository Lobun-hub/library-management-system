import {
  Injectable,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

@Injectable()
export class SupabaseStorageService {
  private readonly logger = new Logger(SupabaseStorageService.name);
  private client?: SupabaseClient;

  async upload(
    path: string,
    buffer: Buffer,
    contentType: string,
  ): Promise<void> {
    const { error } = await this.getClient()
      .storage.from(this.getBucketName())
      .upload(path, buffer, { contentType, upsert: false });

    if (error) {
      this.logger.error(`Supabase Storage upload failed: ${error.message}`);
      throw new ServiceUnavailableException(
        'Digital media storage is temporarily unavailable.',
      );
    }
  }

  async remove(path: string): Promise<void> {
    const { error } = await this.getClient()
      .storage.from(this.getBucketName())
      .remove([path]);

    if (error) {
      this.logger.error(`Supabase Storage removal failed: ${error.message}`);
      throw new ServiceUnavailableException(
        'Digital media storage is temporarily unavailable.',
      );
    }
  }

  async createSignedUrl(path: string, expiresIn: number): Promise<string> {
    const { data, error } = await this.getClient()
      .storage.from(this.getBucketName())
      .createSignedUrl(path, expiresIn);

    if (error || !data?.signedUrl) {
      this.logger.error(
        `Supabase Storage signed URL creation failed: ${error?.message ?? 'No URL returned.'}`,
      );
      throw new ServiceUnavailableException(
        'Digital media storage is temporarily unavailable.',
      );
    }
    return data.signedUrl;
  }

  private getClient(): SupabaseClient {
    if (this.client) {
      return this.client;
    }

    const url = process.env.SUPABASE_URL;
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!url || !serviceRoleKey) {
      throw new ServiceUnavailableException(
        'Digital media storage is not configured.',
      );
    }

    this.client = createClient(url, serviceRoleKey, {
      auth: {
        autoRefreshToken: false,
        detectSessionInUrl: false,
        persistSession: false,
      },
    });
    return this.client;
  }

  private getBucketName(): string {
    return process.env.SUPABASE_MEDIA_BUCKET?.trim() || 'library-digital-media';
  }
}
