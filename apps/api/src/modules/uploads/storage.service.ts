import {
  BadRequestException,
  Injectable,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  uploadErrorCodes,
  type PresignUploadRequest,
  type PresignUploadResponse,
  type UploadContentType,
  type UploadKind,
} from '@forge/shared';
import { StorageClient } from '@supabase/storage-js';
import { randomUUID } from 'node:crypto';
import type { Env } from '../../config/env';

/** Bucket público con tope de tamaño y de tipos: lo crea `scripts/setup-storage.mjs`. */
export const PHOTOS_BUCKET = 'fotos';

/** Lo que dura la firma de Supabase. */
const SIGNATURE_MS = 2 * 60 * 60 * 1000;

const extensions: Record<UploadContentType, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

const fileName = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}\.(jpg|png|webp)$/;

const unavailable = () =>
  new ServiceUnavailableException({
    error: {
      code: uploadErrorCodes.unavailable,
      message: 'Ahora no se pueden subir fotos. Prueba más tarde.',
    },
  });

/** Las fotos en Supabase Storage (T-18, docs/04-arquitectura.md §5). */
@Injectable()
export class StorageService {
  private readonly logger = new Logger(StorageService.name);
  private readonly bucket: ReturnType<StorageClient['from']> | null;

  constructor(config: ConfigService<Env, true>) {
    const url = config.get('SUPABASE_URL', { infer: true });
    const key = config.get('SUPABASE_SECRET_KEY', { infer: true });
    this.bucket =
      url && key
        ? new StorageClient(`${url.replace(/\/+$/, '')}/storage/v1`, {
            apikey: key,
            Authorization: `Bearer ${key}`,
          }).from(PHOTOS_BUCKET)
        : null;
  }

  /** Permiso para subir un archivo, en la carpeta de esa persona. */
  async presign(
    userId: string,
    { kind, contentType }: PresignUploadRequest,
  ): Promise<PresignUploadResponse> {
    if (!this.bucket) throw unavailable();
    const path = `${kind}/${userId}/${randomUUID()}.${extensions[contentType]}`;
    const expiresAt = new Date(Date.now() + SIGNATURE_MS).toISOString();
    const { data, error } = await this.bucket.createSignedUploadUrl(path);
    if (error) {
      this.logger.error(`Supabase Storage no firmó la subida: ${error.message}`);
      throw unavailable();
    }
    return {
      uploadUrl: data.signedUrl,
      // El nombre nunca se repite: el teléfono puede guardar la foto para siempre.
      headers: { 'content-type': contentType, 'cache-control': 'max-age=31536000' },
      publicUrl: this.publicUrl(path),
      expiresAt,
    };
  }

  /** Falla si el link no es de una foto de ese tipo subida por esa persona. */
  assertOwn(url: string, kind: UploadKind, userId: string): void {
    const folder = this.bucket && this.publicUrl(`${kind}/${userId}/`);
    if (folder && url.startsWith(folder) && fileName.test(url.slice(folder.length))) return;
    throw new BadRequestException({
      error: {
        code: uploadErrorCodes.notYours,
        message: 'No pudimos usar esa foto. Elígela de nuevo.',
      },
    });
  }

  /** Borra archivos que ya no usa nadie. Si falla no molesta a la persona: queda en el registro. */
  async remove(urls: readonly (string | null)[]): Promise<void> {
    if (!this.bucket) return;
    const root = this.publicUrl('');
    const paths = urls.flatMap((url) => (url?.startsWith(root) ? [url.slice(root.length)] : []));
    if (paths.length === 0) return;
    const { error } = await this.bucket.remove(paths);
    if (error) this.logger.error(`No se borraron ${paths.length} fotos: ${error.message}`);
  }

  private publicUrl(path: string): string {
    if (!this.bucket) throw unavailable();
    // Con la ruta vacía la librería saca la barra del final.
    const probe = this.bucket.getPublicUrl('x').data.publicUrl;
    return `${probe.slice(0, -1)}${path}`;
  }
}
