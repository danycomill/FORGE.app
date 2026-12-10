import { z } from 'zod';

/** Ids de la API: UUID. */
export const idSchema = z.uuid();

/** Fecha y hora en ISO 8601 (UTC). */
export const dateTimeSchema = z.iso.datetime();

/** Día calendario `YYYY-MM-DD` en la zona horaria del usuario. */
export const localDateSchema = z.iso.date();

/** Kilos con hasta 2 decimales. El tope evita errores de tipeo como 8250 en vez de 82,5. */
export const kgSchema = z.number().min(0).max(1000).multipleOf(0.01);

export const latitudeSchema = z.number().min(-90).max(90);
export const longitudeSchema = z.number().min(-180).max(180);

export const coordinatesSchema = z.object({
  lat: latitudeSchema,
  lng: longitudeSchema,
});

/** `?cursor=&limit=`: paginación por cursor (docs/04-arquitectura.md §4). */
export const paginationQuerySchema = z.object({
  cursor: z.string().min(1).max(200).optional(),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});

/** Página de resultados. `nextCursor` es `null` en la última. */
export function paginated<T extends z.ZodType>(item: T) {
  return z.object({
    items: z.array(item),
    nextCursor: z.string().nullable(),
  });
}

/** Usuario en listas, cards y posts. */
export const userSummarySchema = z.object({
  id: idSchema,
  username: z.string(),
  displayName: z.string(),
  avatarUrl: z.url().nullable(),
});

export type Coordinates = z.infer<typeof coordinatesSchema>;
export type PaginationQuery = z.infer<typeof paginationQuerySchema>;
export type Paginated<T> = { items: T[]; nextCursor: string | null };
export type UserSummary = z.infer<typeof userSummarySchema>;
