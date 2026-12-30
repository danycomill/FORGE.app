import {
  forgeSchema,
  formatKg,
  friendsTrainingResponseSchema,
  type Forge,
  type FriendTraining,
  type WeekDay,
} from '@forge/shared';
import { useQuery } from '@tanstack/react-query';
import { useIsFocused } from 'expo-router';

import type { DayCell } from '@/ui/heatmaps';

import { api } from './api';
import { lowerFirst, plural } from './labels';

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
  return `${name} va en ${lowerFirst(friend.lastSet.exerciseName)}`;
}

/** "Recién empezó", "Hace 25 min", "Hace 1 h 5 min". */
export function startedLabel(startedAt: string, now: number): string {
  const minutes = Math.floor((now - Date.parse(startedAt)) / 60_000);
  if (minutes < 1) return 'Recién empezó';
  if (minutes < 60) return `Hace ${minutes} min`;
  return `Hace ${Math.floor(minutes / 60)} h ${minutes % 60} min`;
}

/** Lo que te dice la brasa hoy, en un título corto y una frase. Sale de tus datos: nunca promete ni reta. */
export function dayMood(forge: Forge): { title: string; message: string } {
  const { streakDays, longestStreak, trainedThisWeek, weeklyGoal, week } = forge;
  if (longestStreak === 0) {
    return { title: 'Hola, soy tu brasa', message: 'Entrena 10 minutos y me enciendo contigo.' };
  }
  if (streakDays === 0) {
    return {
      title: 'Me estoy enfriando',
      message: `Tu mejor racha fue de ${plural(longestStreak, 'día', 'días')}. Con un entreno vuelvo a arder.`,
    };
  }
  const left = Math.max(0, weeklyGoal - trainedThisWeek);
  const goal =
    left === 0
      ? 'Ya cumpliste tu meta de la semana.'
      : `Te ${left === 1 ? 'falta 1 día' : `faltan ${left} días`} para cumplir tu semana.`;
  if (week.some(({ isToday, state }) => isToday && state === 'trained')) {
    return { title: '¡Qué calor hoy!', message: goal };
  }
  if (left === 0)
    return { title: 'Semana cumplida', message: 'Hoy descansa sin culpa: yo guardo el calor.' };
  return { title: '¿Encendemos hoy?', message: goal };
}
