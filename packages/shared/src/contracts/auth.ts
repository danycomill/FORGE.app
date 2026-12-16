import { z } from 'zod';

/** Códigos de error propios de auth. */
export const authErrorCodes = {
  invalidCredentials: 'INVALID_CREDENTIALS',
  invalidRefreshToken: 'INVALID_REFRESH_TOKEN',
  usernameTaken: 'USERNAME_TAKEN',
  accountUnavailable: 'ACCOUNT_UNAVAILABLE',
} as const;

/** Duraciones de los tokens, en segundos. */
export const authTokenTtl = {
  access: 15 * 60,
  refresh: 30 * 24 * 60 * 60,
} as const;

/**
 * Se guarda en minúsculas: dos emails que solo difieren en mayúsculas son la misma cuenta.
 * Los mensajes van en español porque la app los muestra tal cual debajo del campo.
 */
export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .pipe(z.email('Escribe un email válido.').max(254, 'Usa como máximo 254 caracteres.'));

/** 3 a 20 caracteres: letras, números, punto y guion bajo. Se guarda en minúsculas. */
export const usernameSchema = z
  .string()
  .trim()
  .toLowerCase()
  .pipe(
    z
      .string()
      .regex(
        /^[a-z0-9._]{3,20}$/,
        'Usa de 3 a 20 caracteres: letras, números, punto o guion bajo.',
      ),
  );

/** El tope evita que alguien mande contraseñas enormes para gastar CPU en el hash. */
export const passwordSchema = z
  .string()
  .min(8, 'Usa al menos 8 caracteres.')
  .max(128, 'Usa como máximo 128 caracteres.');

export const registerRequestSchema = z.object({
  email: emailSchema,
  password: passwordSchema,
  username: usernameSchema,
  displayName: z.string().trim().min(1).max(40),
});

/** Al iniciar sesión no se valida el largo de la contraseña: una errónea responde 401, no 400. */
export const loginRequestSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, 'Escribe tu contraseña.').max(128, 'Usa como máximo 128 caracteres.'),
});

export const refreshRequestSchema = z.object({
  refreshToken: z.string().min(1).max(200),
});

export const logoutRequestSchema = refreshRequestSchema;

/** Datos de la cuenta propia: `GET /me`, `PATCH /me` y las respuestas de auth. */
export const meSchema = z.object({
  id: z.uuid(),
  email: z.email(),
  username: z.string(),
  displayName: z.string(),
  avatarUrl: z.url().nullable(),
  bio: z.string().nullable(),
  gymId: z.uuid().nullable(),
  city: z.string().nullable(),
  country: z.string().nullable(),
  timezone: z.string(),
  weeklyGoal: z.number().int(),
  bodyweightKg: z.number().nullable(),
  createdAt: z.iso.datetime(),
});

export const authTokensSchema = z.object({
  accessToken: z.string(),
  accessTokenExpiresAt: z.iso.datetime(),
  refreshToken: z.string(),
  refreshTokenExpiresAt: z.iso.datetime(),
});

/** Respuesta de registro, login y refresh. */
export const authResponseSchema = z.object({
  user: meSchema,
  tokens: authTokensSchema,
});

export type RegisterRequest = z.infer<typeof registerRequestSchema>;
export type LoginRequest = z.infer<typeof loginRequestSchema>;
export type RefreshRequest = z.infer<typeof refreshRequestSchema>;
export type LogoutRequest = z.infer<typeof logoutRequestSchema>;
export type Me = z.infer<typeof meSchema>;
export type AuthTokens = z.infer<typeof authTokensSchema>;
export type AuthResponse = z.infer<typeof authResponseSchema>;
