import { z } from 'zod';
import { idSchema, kgSchema, paginated, userSummarySchema } from './common';
import { gymSchema } from './gyms';

/** Códigos de error propios de los usuarios (T-17). */
export const userErrorCodes = {
  /** `POST /users/:id/follow` sobre uno mismo. */
  cannotFollowSelf: 'CANNOT_FOLLOW_SELF',
} as const;

/** Zona horaria IANA válida, por ejemplo `America/Argentina/Buenos_Aires`. */
export const timezoneSchema = z.string().refine((value) => {
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: value });
    return true;
  } catch {
    return false;
  }
}, 'Zona horaria inválida.');

/** Meta semanal de la racha: de 3 a 6 días (docs/05-reglas.md §1). */
export const weeklyGoalSchema = z.number().int().min(3).max(6);

/** `GET /users/:id` (T-17): perfil público con contadores. */
export const userProfileSchema = userSummarySchema.extend({
  bio: z.string().nullable(),
  city: z.string().nullable(),
  country: z.string().nullable(),
  gym: gymSchema.omit({ distanceM: true }).nullable(),
  followersCount: z.number().int(),
  followingCount: z.number().int(),
  workoutsCount: z.number().int(),
  /** Si el usuario que pregunta lo sigue. `false` en el perfil propio. */
  isFollowing: z.boolean(),
});

/**
 * `PATCH /me`: onboarding y Ajustes (T-07, T-16). Solo cambia lo que viene. El email, el usuario y
 * la contraseña no se cambian por acá.
 */
export const updateMeRequestSchema = z
  .object({
    displayName: z.string().trim().min(1).max(40),
    bio: z.string().trim().max(160).nullable(),
    avatarUrl: z.url().nullable(),
    city: z.string().trim().min(2).max(80).nullable(),
    country: z.string().trim().min(2).max(80).nullable(),
    timezone: timezoneSchema,
    weeklyGoal: weeklyGoalSchema,
    bodyweightKg: kgSchema.nullable(),
  })
  .partial();

/** `GET /users/search?q=`: por usuario, nombre o gym. */
export const userSearchQuerySchema = z.object({
  q: z.string().trim().min(1).max(60),
  cursor: z.string().min(1).max(200).optional(),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});

export const userListItemSchema = userSummarySchema.extend({
  gymName: z.string().nullable(),
  isFollowing: z.boolean(),
});

/** Resultados de búsqueda y listas de seguidores y seguidos. */
export const userListSchema = paginated(userListItemSchema);

/** Respuesta de `POST/DELETE /users/:id/follow` (idempotentes). */
export const followResponseSchema = z.object({
  isFollowing: z.boolean(),
  /** Seguidores del otro usuario después del cambio. */
  followersCount: z.number().int(),
});

export const userIdParamSchema = z.object({ id: idSchema });

export type UserProfile = z.infer<typeof userProfileSchema>;
export type UpdateMeRequest = z.infer<typeof updateMeRequestSchema>;
export type UserSearchQuery = z.infer<typeof userSearchQuerySchema>;
export type UserListItem = z.infer<typeof userListItemSchema>;
export type UserList = z.infer<typeof userListSchema>;
export type FollowResponse = z.infer<typeof followResponseSchema>;
