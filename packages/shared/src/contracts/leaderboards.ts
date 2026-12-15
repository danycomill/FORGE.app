import { z } from 'zod';
import { userSummarySchema } from './common';

/** Métricas de Ligas (docs/05-reglas.md §5). */
export const leaderboardMetrics = [
  'streak',
  'weekly_volume',
  'weekly_attendance',
  'bench',
  'squat',
  'deadlift',
  'total',
  'camera_pushups',
  'camera_squats',
  'duel_elo',
] as const;

export const leaderboardScopes = ['friends', 'gym', 'city', 'country', 'world'] as const;
export const leaderboardPeriods = ['week', 'all_time'] as const;

export const leaderboardMetricSchema = z.enum(leaderboardMetrics);
export const leaderboardScopeSchema = z.enum(leaderboardScopes);
export const leaderboardPeriodSchema = z.enum(leaderboardPeriods);

/** `GET /leaderboards?metric=&scope=&period=` (T-23). Gym, ciudad y país salen del perfil propio. */
export const leaderboardQuerySchema = z.object({
  metric: leaderboardMetricSchema,
  scope: leaderboardScopeSchema,
  period: leaderboardPeriodSchema.default('week'),
  cursor: z.string().min(1).max(200).optional(),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});

export const leaderboardRowSchema = z.object({
  rank: z.number().int().min(1),
  user: userSummarySchema,
  gymName: z.string().nullable(),
  value: z.number(),
  /** Puestos ganados (+) o perdidos (−) desde el último snapshot. `null` si no estaba. */
  rankDelta: z.number().int().nullable(),
});

export const leaderboardSchema = z.object({
  metric: leaderboardMetricSchema,
  scope: leaderboardScopeSchema,
  period: leaderboardPeriodSchema,
  podium: z.array(leaderboardRowSchema).max(3),
  rows: z.array(leaderboardRowSchema),
  nextCursor: z.string().nullable(),
  /** Tu fila, aunque no esté en la página. `null` si no tienes marca en esta métrica. */
  me: leaderboardRowSchema.nullable(),
});

export type LeaderboardMetric = z.infer<typeof leaderboardMetricSchema>;
export type LeaderboardScope = z.infer<typeof leaderboardScopeSchema>;
export type LeaderboardPeriod = z.infer<typeof leaderboardPeriodSchema>;
export type LeaderboardQuery = z.infer<typeof leaderboardQuerySchema>;
export type LeaderboardRow = z.infer<typeof leaderboardRowSchema>;
export type Leaderboard = z.infer<typeof leaderboardSchema>;
