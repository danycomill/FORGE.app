import {
  forgeSchema,
  formatKg,
  formatNumber,
  friendsTrainingResponseSchema,
  type Forge,
  type FriendTraining,
  type WeekDay,
} from '@forge/shared';
import { useQuery } from '@tanstack/react-query';
import { useIsFocused } from 'expo-router';

import type { DayCell } from '@/ui/heatmaps';

import { api } from './api';
import { levelLabel, metalLabels } from './labels';

/** Datos de Forja (T-15). Con `subscribed`, una pantalla tapada no pide nada y al volver se refresca. */

export const forgeKey = ['me', 'forge'] as const;

/** Racha, temperatura, escudos y semana. Terminar un entreno la invalida (`workout.ts`). */
export function useForge() {
  return useQuery({
    queryKey: forgeKey,
    queryFn: () => api('/me/forge', { schema: forgeSchema }),
    subscribed: useIsFocused(),
  });
}

/** Seguidos con un entreno en curso. Se renueva cada minuto mientras se ve la pantalla. */
export function useFriendsTraining() {
  return useQuery({
    queryKey: ['me', 'friends-training'],
    queryFn: () => api('/me/friends-training', { schema: friendsTrainingResponseSchema }),
    subscribed: useIsFocused(),
    refetchInterval: 60_000,
  });
}

/** "1.240° · Acero fundido · Titanio en 3 días". */
export function temperatureLabel({
  temperature,
  level,
  heat,
  nextLevel,
  daysToNextLevel: days,
}: Forge): string {
  const now = `${formatNumber(temperature)}° · ${levelLabel(level, heat)}`;
  if (!nextLevel || days === null) return now;
  return `${now} · ${metalLabels[nextLevel]} en ${formatNumber(days)} ${days === 1 ? 'día' : 'días'}`;
}

/** La celda de un día de la semana. La intensidad va de un tercio a 1: un color por tercio. */
export function toDayCell({ state, intensity, isToday }: WeekDay): DayCell {
  if (state === 'trained') {
    return { kind: 'trained', intensity: intensity > 2 / 3 ? 3 : intensity > 1 / 3 ? 2 : 1 };
  }
  if (state === 'frozen') return { kind: 'frozen' };
  return { kind: isToday ? 'today' : 'empty' };
}

/** "Press de banca 40 kg × 8", "Dominadas × 12", "Plancha". */
export function lastSetLabel(set: NonNullable<FriendTraining['lastSet']>): string {
  const weight = set.weightKg === null ? '' : ` ${formatKg(set.weightKg)}`;
  return `${set.exerciseName}${weight}${set.reps === null ? '' : ` × ${set.reps}`}`;
}

/** "Sofi va en sentadilla con barra": el último que empezó y ya marcó una serie. */
export function friendsDetail(friends: readonly FriendTraining[]): string {
  const friend = friends.find(({ lastSet }) => lastSet) ?? friends[0];
  if (!friend) return '';
  const name = friend.user.displayName.split(' ')[0];
  if (!friend.lastSet) return `${name} acaba de empezar`;
  const { exerciseName } = friend.lastSet;
  return `${name} va en ${exerciseName.charAt(0).toLowerCase()}${exerciseName.slice(1)}`;
}

/** "Recién empezó", "Hace 25 min", "Hace 1 h 5 min". */
export function startedLabel(startedAt: string, now: number): string {
  const minutes = Math.floor((now - Date.parse(startedAt)) / 60_000);
  if (minutes < 1) return 'Recién empezó';
  if (minutes < 60) return `Hace ${minutes} min`;
  return `Hace ${Math.floor(minutes / 60)} h ${minutes % 60} min`;
}
