import {
  publishRoutineResponseSchema,
  routineListSchema,
  routineSchema,
  type Exercise,
  type Routine,
  type RoutineSummary,
  type SaveRoutineRequest,
} from '@forge/shared';
import { useInfiniteQuery, useMutation, useQuery } from '@tanstack/react-query';
import { create } from 'zustand';

import { api } from './api';
import { feedKey } from './feed';
import { plural } from './labels';
import { pagePath, paging, queryClient } from './query';
import { useSession } from './session';
import { userKey } from './users';
import { MAX_EXERCISES, MAX_SETS } from './workout';

/** Rutinas (T-13): lista, detalle, guardar, publicar y copiar, contra la API de T-12. */

const keys = {
  mine: ['routines', 'mine'] as const,
  detail: (id: string) => ['routines', 'detail', id] as const,
};

const routineQuery = (id: string) => ({
  queryKey: keys.detail(id),
  queryFn: () => api(`/routines/${id}`, { schema: routineSchema }),
});

/** Mis rutinas, de la más nueva a la más vieja. */
export function useMyRoutines() {
  return useInfiniteQuery({
    queryKey: keys.mine,
    queryFn: ({ pageParam }) =>
      api(pagePath('/routines', 20, pageParam), { schema: routineListSchema }),
    ...paging,
  });
}

export const useRoutine = (id: string) => useQuery(routineQuery(id));

/** La rutina completa, de memoria si está fresca. Para empezarla desde la lista. */
export const fetchRoutine = (id: string): Promise<Routine> =>
  queryClient.fetchQuery(routineQuery(id));

/** Refresca donde aparecen mis rutinas: "Mis rutinas", mi perfil y el feed. */
function refreshMine(): void {
  const me = useSession.getState().user?.id;
  void queryClient.invalidateQueries({ queryKey: keys.mine });
  void queryClient.invalidateQueries({ queryKey: [...userKey(me), 'routines'] });
  void queryClient.invalidateQueries({ queryKey: feedKey });
}

/** Guarda una rutina que devolvió la API y refresca las listas. */
function remember(routine: Routine): void {
  queryClient.setQueryData(keys.detail(routine.id), routine);
  refreshMine();
}

export const useSaveRoutine = () =>
  useMutation({
    mutationFn: ({ id, input }: { id: string | null; input: SaveRoutineRequest }) =>
      api(id ? `/routines/${id}` : '/routines', {
        method: id ? 'PUT' : 'POST',
        body: input,
        schema: routineSchema,
      }),
    onSuccess: remember,
  });

export const usePublishRoutine = () =>
  useMutation({
    mutationFn: (id: string) =>
      api(`/routines/${id}/publish`, {
        method: 'POST',
        body: {},
        schema: publishRoutineResponseSchema,
      }),
    onSuccess: ({ routine }) => remember(routine),
  });

/** Guarda una rutina ajena en las mías. Repetirlo devuelve la misma copia. */
export const useCopyRoutine = () =>
  useMutation({
    mutationFn: (id: string) =>
      api(`/routines/${id}/copy`, { method: 'POST', schema: routineSchema }),
    onSuccess: (copy, originalId) => {
      remember(copy);
      // El original sumó una copia.
      void queryClient.invalidateQueries({ queryKey: keys.detail(originalId) });
    },
  });

export const useDeleteRoutine = () =>
  useMutation({
    mutationFn: (id: string) => api(`/routines/${id}`, { method: 'DELETE' }),
    onSuccess: refreshMine,
  });

// ─── Textos ─────────────────────────────────────────────────────────────────────

export const exercisesLabel = (count: number) => plural(count, 'ejercicio', 'ejercicios');
export const copiesLabel = (count: number) => plural(count, 'copia', 'copias');

/** "5 ejercicios · Publicada · 3 copias". Donde todas son públicas no hace falta decirlo. */
export function routineSubtitle(routine: RoutineSummary, allPublic = false): string {
  const visibility = routine.isPublic ? 'Publicada' : routine.copiedFromId ? 'Guardada' : 'Privada';
  return [
    exercisesLabel(routine.exercisesCount),
    allPublic ? null : visibility,
    routine.copiesCount > 0 ? copiesLabel(routine.copiesCount) : null,
  ]
    .filter(Boolean)
    .join(' · ');
}

/** "4 series × 10 reps", o "3 series × 60 s" en los ejercicios por tiempo. */
export function targetLabel(
  exercise: Exercise | undefined,
  item: { targetSets: number; targetReps: number },
): string {
  const unit = exercise?.trackingType === 'time' ? 's' : item.targetReps === 1 ? 'rep' : 'reps';
  return `${plural(item.targetSets, 'serie', 'series')} × ${item.targetReps} ${unit}`;
}

// ─── Borrador del editor ────────────────────────────────────────────────────────

export type DraftItem = {
  exerciseId: string;
  targetSets: number;
  targetReps: number;
  notes: string;
};

type RoutineDraft = {
  /** `null` si es una rutina nueva. */
  id: string | null;
  title: string;
  description: string;
  items: DraftItem[];
  exercises: Record<string, Exercise>;
  /** Hay cambios sin guardar. */
  dirty: boolean;

  /** Abre el editor en blanco o con una rutina propia. */
  open: (routine?: Routine) => void;
  setText: (patch: Partial<Pick<RoutineDraft, 'title' | 'description'>>) => void;
  addExercise: (exercise: Exercise) => void;
  updateItem: (exerciseId: string, patch: Partial<Omit<DraftItem, 'exerciseId'>>) => void;
  /** Suma o resta desde lo guardado, no desde lo que se ve: así ningún toque seguido se pierde. */
  stepItem: (exerciseId: string, field: 'targetSets' | 'targetReps', by: number) => void;
  /** Sube (-1) o baja (+1) un ejercicio. */
  move: (exerciseId: string, by: -1 | 1) => void;
  remove: (exerciseId: string) => void;
};

const blank = { id: null, title: '', description: '', items: [], exercises: {}, dirty: false };

export const MAX_TARGET_REPS = 100;
export const MAX_ROUTINE_EXERCISES = MAX_EXERCISES;

/** Rutina que se está editando. Vive fuera de la pantalla porque el selector le suma ejercicios. */
export const useRoutineDraft = create<RoutineDraft>()((set, get) => ({
  ...blank,

  open: (routine) =>
    set(
      routine
        ? {
            id: routine.id,
            title: routine.title,
            description: routine.description ?? '',
            items: [...routine.items]
              .sort((a, b) => a.order - b.order)
              // Un ejercicio por rutina: es la clave de cada fila del editor.
              .filter(
                (item, i, all) => all.findIndex((x) => x.exerciseId === item.exerciseId) === i,
              )
              .map(({ exerciseId, targetSets, targetReps, notes }) => ({
                exerciseId,
                targetSets,
                targetReps,
                notes: notes ?? '',
              })),
            exercises: Object.fromEntries(routine.exercises.map((e) => [e.id, e])),
            dirty: false,
          }
        : blank,
    ),

  setText: (patch) => set({ ...patch, dirty: true }),

  addExercise: (exercise) =>
    set((draft) =>
      draft.items.length >= MAX_ROUTINE_EXERCISES ||
      draft.items.some((item) => item.exerciseId === exercise.id)
        ? draft
        : {
            items: [
              ...draft.items,
              {
                exerciseId: exercise.id,
                targetSets: 3,
                targetReps: exercise.trackingType === 'time' ? 30 : 10,
                notes: '',
              },
            ],
            exercises: { ...draft.exercises, [exercise.id]: exercise },
            dirty: true,
          },
    ),

  updateItem: (exerciseId, patch) =>
    set((draft) => ({
      items: draft.items.map((item) => {
        if (item.exerciseId !== exerciseId) return item;
        const next = { ...item, ...patch };
        return {
          ...next,
          targetSets: Math.min(MAX_SETS, Math.max(1, next.targetSets)),
          targetReps: Math.min(MAX_TARGET_REPS, Math.max(1, next.targetReps)),
        };
      }),
      dirty: true,
    })),

  stepItem: (exerciseId, field, by) => {
    const item = get().items.find((i) => i.exerciseId === exerciseId);
    if (item) get().updateItem(exerciseId, { [field]: item[field] + by });
  },

  move: (exerciseId, by) =>
    set((draft) => {
      const from = draft.items.findIndex((item) => item.exerciseId === exerciseId);
      const moved = draft.items[from];
      const to = from + by;
      if (!moved || to < 0 || to >= draft.items.length) return draft;
      const items = draft.items.filter((_, i) => i !== from);
      items.splice(to, 0, moved);
      return { items, dirty: true };
    }),

  remove: (exerciseId) =>
    set((draft) => ({
      items: draft.items.filter((item) => item.exerciseId !== exerciseId),
      dirty: true,
    })),
}));
