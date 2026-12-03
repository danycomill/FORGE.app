import { apiErrorSchema, type ApiError } from '@forge/shared';

/** Devuelve el error de la API si el cuerpo tiene la forma estándar; si no, `null`. */
export function parseApiError(body: unknown): ApiError['error'] | null {
  const result = apiErrorSchema.safeParse(body);
  return result.success ? result.data.error : null;
}
