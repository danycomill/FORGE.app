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

/** Períodos que admite cada métrica. El primero es el que se usa si no se pide otro. */
export const leaderboardMetricPeriods = {
  streak: ['all_time'],
  weekly_volume: ['week'],
  weekly_attendance: ['week'],
  bench: ['all_time', 'week'],
  squat: ['all_time', 'week'],
  deadlift: ['all_time', 'week'],
  total: ['all_time', 'week'],
  camera_pushups: ['all_time', 'week'],
  camera_squats: ['all_time', 'week'],
  duel_elo: ['all_time'],
} as const satisfies Record<
  LeaderboardMetric,
  readonly [LeaderboardPeriod, ...LeaderboardPeriod[]]
>;

/** El período que se muestra: el pedido, o el de la métrica si no lo admite. */
export function resolveLeaderboardPeriod(
  metric: LeaderboardMetric,
  period?: LeaderboardPeriod,
): LeaderboardPeriod {
  const periods: readonly LeaderboardPeriod[] = leaderboardMetricPeriods[metric];
  return period && periods.includes(period) ? period : leaderboardMetricPeriods[metric][0];
}

/** `GET /leaderboards?metric=&scope=&period=` (T-23). Gym, ciudad y país salen del perfil propio. */
export const leaderboardQuerySchema = z.object({
  metric: leaderboardMetricSchema,
  scope: leaderboardScopeSchema,
  /** Ver `leaderboardMetricPeriods`. */
  period: leaderboardPeriodSchema.optional(),
  cursor: z.string().min(1).max(200).optional(),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});

export const leaderboardRowSchema = z.object({
  rank: z.number().int().min(1),
  user: userSummarySchema,
  gymName: z.string().nullable(),
  /** Días, kg, reps o puntos de ELO, según la métrica. */
  value: z.number(),
  /** Puestos ganados (+) o perdidos (−) desde el último snapshot. `null` si no estaba. */
  rankDelta: z.number().int().nullable(),
});

export const leaderboardSchema = z.object({
  metric: leaderboardMetricSchema,
  scope: leaderboardScopeSchema,
  /** El que se usó: puede no ser el pedido (ver `resolveLeaderboardPeriod`). */
  period: leaderboardPeriodSchema,
  /** Nombre del gym, la ciudad o el país. `null` en amigos y mundo, y si falta en el perfil. */
  scopeName: z.string().nullable(),
  /** Atletas con marca en este ranking. */
  athletes: z.number().int().min(0),
  /** Los tres primeros, en todas las páginas. */
  podium: z.array(leaderboardRowSchema).max(3),
  /** Desde el cuarto. */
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
