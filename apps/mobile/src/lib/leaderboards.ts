import {
  formatKg,
  formatNumber,
  leaderboardMetrics,
  leaderboardSchema,
  leaderboardScopes,
  type Leaderboard,
  type LeaderboardMetric,
  type LeaderboardPeriod,
  type LeaderboardScope,
} from '@forge/shared';
import { keepPreviousData, useInfiniteQuery, type InfiniteData } from '@tanstack/react-query';
import { useIsFocused } from 'expo-router';
import { Camera, type LucideIcon } from 'lucide-react-native';

import { api } from './api';
import { plural } from './labels';
import { pagePath, paging } from './query';

/** Ligas (T-24): un ranking por métrica, alcance y período. */

/** Un entreno, seguir a alguien o cambiar de gym mueven los puestos: invalidarla los refresca. */
export const leaderboardsKey = ['leaderboards'] as const;

const PAGE = 30;

/** Las páginas en una sola tabla. Quien cambió de puesto entre una y otra aparece una vez. */
function joinPages({ pages }: InfiniteData<Leaderboard, string | null>): Leaderboard | undefined {
  const first = pages[0];
  if (!first) return undefined;
  const seen = new Set(first.podium.map(({ user }) => user.id));
  const rows = pages
    .flatMap((page) => page.rows)
    .filter(({ user }) => !seen.has(user.id) && seen.add(user.id));
  return { ...first, rows };
}

/** Al cambiar de ranking queda el anterior a la vista hasta que llega el nuevo. */
export function useLeaderboard(
  metric: LeaderboardMetric,
  scope: LeaderboardScope,
  period: LeaderboardPeriod,
) {
  const path = `/leaderboards?metric=${metric}&scope=${scope}&period=${period}`;
  return useInfiniteQuery({
    queryKey: [...leaderboardsKey, metric, scope, period],
    queryFn: ({ pageParam }) => api(pagePath(path, PAGE, pageParam), { schema: leaderboardSchema }),
    ...paging,
    select: joinPages,
    placeholderData: keepPreviousData,
    subscribed: useIsFocused(),
  });
}

// ─── Textos ─────────────────────────────────────────────────────────────────────

type MetricLabel = { label: string; icon?: LucideIcon; accessibilityLabel?: string };

/** Las que cuenta la cámara llevan su ícono: "Sentadillas" no es "Sentadilla". */
const metricLabels: Record<LeaderboardMetric, MetricLabel> = {
  streak: { label: 'Racha' },
  weekly_volume: { label: 'Volumen' },
  weekly_attendance: { label: 'Asistencia' },
  bench: { label: 'Banca' },
  squat: { label: 'Sentadilla' },
  deadlift: { label: 'Peso muerto' },
  total: { label: 'Total' },
  camera_pushups: {
    label: 'Flexiones',
    icon: Camera,
    accessibilityLabel: 'Flexiones con cámara',
  },
  camera_squats: {
    label: 'Sentadillas',
    icon: Camera,
    accessibilityLabel: 'Sentadillas con cámara',
  },
  duel_elo: { label: 'ELO' },
};

export const metricOptions = leaderboardMetrics.map((value) => ({
  value,
  ...metricLabels[value],
}));

const scopeLabels: Record<LeaderboardScope, string> = {
  friends: 'Amigos',
  gym: 'Gym',
  city: 'Ciudad',
  country: 'País',
  world: 'Mundo',
};

export const scopeOptions = leaderboardScopes.map((value) => ({
  value,
  label: scopeLabels[value],
}));

/** "Buenos Aires · 41.902 atletas". Mientras carga o sin nadie, solo el lugar. */
export function standingsTitle(scope: LeaderboardScope, data: Leaderboard | undefined): string {
  if (!data) return scopeLabels[scope];
  const place = data.scopeName ?? scopeLabels[data.scope];
  return data.athletes > 0 ? `${place} · ${plural(data.athletes, 'atleta', 'atletas')}` : place;
}

/** El valor de una fila con su unidad: "187 días", "102,5 kg", "42 reps". */
export function scoreLabel(metric: LeaderboardMetric, value: number): string {
  switch (metric) {
    case 'streak':
    case 'weekly_attendance':
      return plural(value, 'día', 'días');
    case 'camera_pushups':
    case 'camera_squats':
      return plural(value, 'rep', 'reps');
    case 'duel_elo':
      return `${formatNumber(value)} pts`;
    case 'weekly_volume':
      return formatKg(Math.round(value));
    default:
      return formatKg(value);
  }
}

/** Qué hay que hacer para aparecer: solo cuenta lo verificado (docs/05-reglas.md §5). */
export function howToEnter(metric: LeaderboardMetric, period: LeaderboardPeriod): string {
  const lift = (name: string) =>
    `Haz ${name}${period === 'week' ? ' esta semana' : ''} con check-in en tu gym.`;
  switch (metric) {
    case 'streak':
      return 'Entrena 10 minutos con check-in en tu gym y enciende tu racha.';
    case 'weekly_volume':
      return 'Entrena esta semana con check-in en tu gym y suma kilos.';
    case 'weekly_attendance':
      return 'Entrena 10 minutos esta semana con check-in en tu gym.';
    case 'bench':
      return lift('banca');
    case 'squat':
      return lift('sentadilla');
    case 'deadlift':
      return lift('peso muerto');
    case 'total':
      return lift('banca, sentadilla y peso muerto');
    case 'camera_pushups':
      return 'Haz flexiones frente a la cámara en Arena.';
    case 'camera_squats':
      return 'Haz sentadillas frente a la cámara en Arena.';
    case 'duel_elo':
      return 'Juega tu primer duelo en Arena.';
  }
}
