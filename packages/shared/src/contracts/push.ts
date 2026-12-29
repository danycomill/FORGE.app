import { z } from 'zod';
import { dateTimeSchema, idSchema, paginated, userSummarySchema } from './common';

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

/** `DELETE /me/push-tokens`: al cerrar sesión, ese teléfono deja de recibir avisos de la cuenta. */
export const removePushTokenRequestSchema = registerPushTokenRequestSchema.pick({ token: true });

/** `PUT /me/notification-settings`: `true` prendido, `false` apagado. Lo que falta no cambia. */
export const notificationSettingsSchema = z.partialRecord(notificationTypeSchema, z.boolean());

/** Respuesta de `GET` y `PUT /me/notification-settings`: todos los tipos, con su valor. */
export const allNotificationSettingsSchema = z.record(notificationTypeSchema, z.boolean());

/** Lo que falta en lo guardado cuenta como prendido. */
export const withDefaultSettings = (saved: NotificationSettings): AllNotificationSettings => ({
  new_follower: true,
  likes: true,
  comments: true,
  duel_challenge: true,
  duel_result: true,
  duel_expiring: true,
  streak_at_risk: true,
  ...saved,
});

/** Un aviso de la campana (T-25). Los "me gusta" y los comentarios van agrupados por publicación. */
export const notificationSchema = z.object({
  id: idSchema,
  type: notificationTypeSchema,
  /** Quién lo causó; en un grupo, el último. `null` si no viene de una persona. */
  actor: userSummarySchema.nullable(),
  /** Cuántas personas hay en el grupo, contando a `actor`. */
  count: z.number().int().min(1),
  postId: idSchema.nullable(),
  read: z.boolean(),
  /** Cuándo pasó lo último del grupo. */
  at: dateTimeSchema,
});

/** `GET /me/notifications`: del más nuevo al más viejo. */
export const notificationListSchema = paginated(notificationSchema);

/** `GET /me/notifications/unread`: para el punto de la campana. */
export const unreadNotificationsSchema = z.object({ count: z.number().int().min(0) });

/** Lo que viaja en un push, para saber qué abrir al tocarlo. */
export const pushDataSchema = z.object({
  type: notificationTypeSchema,
  postId: idSchema.nullable(),
  actorId: idSchema.nullable(),
});

export type AllNotificationSettings = z.infer<typeof allNotificationSettingsSchema>;
export type AppNotification = z.infer<typeof notificationSchema>;
export type NotificationList = z.infer<typeof notificationListSchema>;
export type UnreadNotifications = z.infer<typeof unreadNotificationsSchema>;
export type PushData = z.infer<typeof pushDataSchema>;
export type NotificationType = z.infer<typeof notificationTypeSchema>;
export type RegisterPushTokenRequest = z.infer<typeof registerPushTokenRequestSchema>;
export type NotificationSettings = z.infer<typeof notificationSettingsSchema>;
