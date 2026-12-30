import {
  formatDay,
  formatDuration,
  formatKg,
  formatNumber,
  formatSetTime,
  summarizeExercises,
  workoutShareSchema,
  workTotal,
  type ExerciseSummary,
  type WorkoutShare,
  type WorkTotal,
} from '@forge/shared';
import { useQuery } from '@tanstack/react-query';
import { requireOptionalNativeModule } from 'expo';
import type { RefObject } from 'react';
import { PixelRatio, Platform, type ViewInstance } from 'react-native';

import { storySize, type ShareContent } from '@/ui/share-card';

import { api } from './api';
import { config } from './config';
import { formatClock, plural } from './labels';

/** Compartir un entreno como historia (T-26): lo que dice la tarjeta y a dónde puede ir. */

export const useWorkoutShare = (workoutId: string) =>
  useQuery({
    queryKey: ['workouts', workoutId, 'share'],
    queryFn: () => api(`/workouts/${workoutId}/share`, { schema: workoutShareSchema }),
  });

// ─── Textos ─────────────────────────────────────────────────────────────────────

const repsLabel = (reps: number) => plural(reps, 'rep', 'reps');

/** "82,5 kg × 6", "+10 kg × 12", "12 reps" o "1:30 min". */
function bestLabel({ trackingType, best }: ExerciseSummary): string {
  const { weightKg, reps, durationSec } = best;
  if (trackingType === 'time') return formatSetTime(durationSec ?? 0);
  if (!weightKg) return repsLabel(reps ?? 0);
  // En los ejercicios de peso corporal, los kilos son el lastre.
  return `${trackingType === 'reps' ? '+' : ''}${formatKg(weightKg)} × ${formatNumber(reps ?? 0)}`;
}

/** "1.980 kg", "36 reps" o "3 min". */
function totalLabel({ unit, value }: WorkTotal): string {
  if (unit === 'kg') return formatKg(Math.round(value));
  return unit === 'reps' ? repsLabel(value) : formatSetTime(value);
}

/** Sin kilos, reps ni tiempo anotados, lo que hay para contar son las series. */
function heroOf({ unit, value }: WorkTotal, sets: number): ShareContent['hero'] {
  if (value === 0) return { value: String(sets), label: sets === 1 ? 'serie' : 'series' };
  if (unit === 'kg') return { value: formatNumber(value), label: 'kg levantados' };
  if (unit === 'reps') {
    return { value: formatNumber(value), label: value === 1 ? 'repetición' : 'repeticiones' };
  }
  if (value < 60) return { value: String(value), label: 'segundos' };
  return { value: formatClock(value), label: value < 3600 ? 'minutos' : 'horas' };
}

/** Lo que lleva la tarjeta, ya escrito. */
export function shareContent(share: WorkoutShare, username: string): ShareContent {
  const { workout, number, streakDays } = share;
  const total = workTotal(workout.sets);
  return {
    session: `Sesión #${formatNumber(number)}`,
    day: formatDay(new Date(workout.startedAt)),
    title: workout.title,
    detail: [formatDuration(workout.durationSec ?? 0), workout.gymName].filter(Boolean).join(' · '),
    hero: heroOf(total, workout.sets.length),
    total: total.value === 0 ? plural(workout.sets.length, 'serie', 'series') : totalLabel(total),
    exercises: summarizeExercises(workout).map((exercise) => ({
      id: exercise.exerciseId,
      name: exercise.name,
      isPR: exercise.isPR,
      best: bestLabel(exercise),
      sets: plural(exercise.setsCount, 'serie', 'series'),
      total: totalLabel(exercise.total),
    })),
    streak: streakDays > 0 ? `${plural(streakDays, 'día', 'días')} de racha` : null,
    username: `@${username}`,
  };
}

// ─── Destinos ───────────────────────────────────────────────────────────────────

/** Una development build anterior a T-26 no trae los módulos: la tarjeta se ve, pero no sale. */
const available = requireOptionalNativeModule('ExpoMediaLibraryNext') !== null;

const load = async <T>(module: () => Promise<T>): Promise<T> => {
  if (!available) throw new Error('Hay que instalar una development build más nueva.');
  return module();
};

type Card = RefObject<ViewInstance | null>;

let lastImage: string | null = null;

/** La tarjeta como PNG de 1080 × 1920, en un archivo temporal que dura hasta el siguiente. */
async function captureCard(card: Card): Promise<string> {
  const { captureRef, releaseCapture } = await load(() => import('react-native-view-shot'));
  if (lastImage) releaseCapture(lastImage);
  // Android recibe el tamaño en píxeles y iOS, en puntos.
  const unit = Platform.OS === 'ios' ? PixelRatio.get() : 1;
  lastImage = await captureRef(card, {
    fileName: 'forge-',
    width: storySize.width / unit,
    height: storySize.height / unit,
  });
  return lastImage;
}

/** Abre la hoja del sistema: Instagram, WhatsApp y las demás. */
export async function shareCard(card: Card): Promise<void> {
  const { shareAsync } = await load(() => import('expo-sharing'));
  await shareAsync(await captureCard(card), { mimeType: 'image/png', UTI: 'public.png' });
}

/** Guarda la imagen en las fotos. `false` si no dio el permiso. */
export async function saveCard(card: Card): Promise<boolean> {
  const { Asset, requestPermissionsAsync } = await load(() => import('expo-media-library'));
  // Desde Android 11 una app guarda sus imágenes sin permiso. Donde hace falta, es solo para
  // agregar: FORGE no lee las fotos.
  if (Platform.OS === 'ios' || Number(Platform.Version) < 30) {
    const { granted } = await requestPermissionsAsync(true, []);
    if (!granted) return false;
  }
  await Asset.create(await captureCard(card));
  return true;
}

/** Copia el link de la publicación: la página de la API que la abre en la app (docs/04 §4). */
export async function copyPostLink(postId: string): Promise<void> {
  const { setStringAsync } = await load(() => import('expo-clipboard'));
  await setStringAsync(`${config.apiUrl}/p/${postId}`);
}
