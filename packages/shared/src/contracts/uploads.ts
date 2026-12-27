import { z } from 'zod';

/** Tope de tamaño de una imagen (T-18). */
export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;

export const uploadKinds = ['avatar', 'post_image', 'comment_image'] as const;
export const uploadContentTypes = ['image/jpeg', 'image/png', 'image/webp'] as const;

export const uploadErrorCodes = {
  /** El servidor no tiene dónde guardar fotos, o el storage no responde. */
  unavailable: 'UPLOADS_UNAVAILABLE',
  /** El link no es de una foto que haya subido esa persona. */
  notYours: 'IMAGE_NOT_ALLOWED',
} as const;

/** `POST /uploads/presign`: pide permiso para subir una imagen directo al storage. */
export const presignUploadRequestSchema = z.object({
  kind: z.enum(uploadKinds),
  contentType: z.enum(uploadContentTypes),
  sizeBytes: z.number().int().min(1).max(MAX_UPLOAD_BYTES),
});

/**
 * La app sube el archivo con un `PUT` a `uploadUrl` (con los `headers` indicados) y después guarda
 * `publicUrl` donde corresponda (avatar, post).
 */
export const presignUploadResponseSchema = z.object({
  uploadUrl: z.url(),
  headers: z.record(z.string(), z.string()),
  publicUrl: z.url(),
  expiresAt: z.iso.datetime(),
});

export type UploadKind = (typeof uploadKinds)[number];
export type UploadContentType = (typeof uploadContentTypes)[number];
export type PresignUploadRequest = z.infer<typeof presignUploadRequestSchema>;
export type PresignUploadResponse = z.infer<typeof presignUploadResponseSchema>;
