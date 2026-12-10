import { z } from 'zod';

/** Tipos de notificación que el usuario puede apagar desde Ajustes (T-25). */
export const notificationTypes = [
  'new_follower',
  'likes',
  'comments',
  'duel_challenge',
  'duel_result',
  'duel_expiring',
  'streak_at_risk',
] as const;
export const notificationTypeSchema = z.enum(notificationTypes);

/** `POST /me/push-tokens`. Registrar el mismo token de nuevo no lo duplica. */
export const registerPushTokenRequestSchema = z.object({
  token: z.string().regex(/^Expo(nent)?PushToken\[.+\]$/, 'Token de Expo inválido.'),
  platform: z.enum(['ios', 'android']),
});

/** `PUT /me/notification-settings`: `true` prendido, `false` apagado. Lo que falta no cambia. */
export const notificationSettingsSchema = z.partialRecord(notificationTypeSchema, z.boolean());

export type NotificationType = z.infer<typeof notificationTypeSchema>;
export type RegisterPushTokenRequest = z.infer<typeof registerPushTokenRequestSchema>;
export type NotificationSettings = z.infer<typeof notificationSettingsSchema>;
