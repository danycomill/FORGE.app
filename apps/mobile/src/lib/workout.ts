import { useEffect } from 'react';
import {
  detectRecords,
  exerciseHistorySchema,
  exercisesResponseSchema,
  finishWorkoutResponseSchema,
  workoutErrorCodes,
  workoutSchema,
  workoutSetSchema,
  workoutVolumeKg,
  type Coordinates,
  type Exercise,
  type ExerciseHistory,
  type FinishWorkoutResponse,
  type PastSet,
  type RecordMarks,
  type Routine,
  type SetValues,
  type StartWorkoutRequest,
} from '@forge/shared';
import { createMMKV } from 'react-native-mmkv';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { api, ApiRequestError } from './api';
import { feedKey } from './feed';
import { forgeKey } from './forge';
import { leaderboardsKey } from './leaderboards';
import { currentLocation } from './location';
import { queryClient } from './query';
import { useSession } from './session';
import { userKey } from './users';

/**
 * Entreno en vivo (T-11). Todo vive primero en el teléfono (MMKV): si la app se cierra a mitad de
 * entreno, al abrirla sigue igual. Una cola manda los cambios a la API serie por serie y reintenta
 * cuando no hay señal. El `clientId` de cada serie lo genera la app, así reenviar no duplica.
 */

/** Descanso por defecto al marcar una serie. */
export const REST_SECONDS = 90;
/** Los números de una serie y el tope de cada uno, el mismo del contrato. */
const MAX_VALUE = { weightKg: 1000, reps: 1000, durationSec: 86_400 };
type SetField = keyof typeof MAX_VALUE;
/** Topes para que el orden de cada serie entre en el contrato (`order` de 0 a 500). */
export const MAX_EXERCISES = 25;
export const MAX_SETS = 20;

export type LiveSet = {
  clientId: string;
  weightKg: number | null;
  reps: number | null;
  durationSec: number | null;
  /** Marcada con ✓. */
  completedAt: string | null;
};

export type LiveExercise = { exerciseId: string; sets: LiveSet[] };

export type ActiveWorkout = {
  /** Dueño del entreno. `null` si empezó sin señal antes de saber la cuenta. */
  userId: string | null;
  /** Id de la API. `null` hasta que el servidor confirma el inicio (puede empezar sin señal). */
  serverId: string | null;
  /** Rutina de la que salió, si no empezó vacío. */
  routineId?: string | null;
  title: string;
  startedAt: string;
  /** Resultado del check-in (T-10), cuando el servidor confirma el inicio. */
  verified?: boolean;
  gymName?: string | null;
  exercises: LiveExercise[];
  rest: { endsAt: string; totalSec: number } | null;
};

/** Lo que falta mandar a la API. */
type Outbox = {
  /** Series creadas o editadas, con un número que sube en cada cambio. */
  dirty: Record<string, number>;
  /** Series borradas que el servidor puede tener todavía. */
  deleted: string[];
  finish: { publish: boolean; title?: string } | null;
  discard: boolean;
};

/** Cómo terminó el último intento. Mientras reintenta no cambia: el aviso de sin señal no parpadea. */
export type SyncStatus = 'idle' | 'offline' | 'error';

type WorkoutState = {
  active: ActiveWorkout | null;
  outbox: Outbox;
  /** Catálogo de ejercicios, guardado para poder elegir sin señal. */
  catalog: Record<string, Exercise>;
  /** Historial por ejercicio: columna "Anterior", Modo Fantasma y PR en vivo. */
  history: Record<string, ExerciseHistory>;
  /** Último entreno terminado, para la pantalla de resumen. */
  lastResult: FinishWorkoutResponse | null;
  sync: { status: SyncStatus; error: string | null };

  /** Empieza vacío, o precargado con las series de una rutina. */
  start: (userId: string | null, routine?: Routine) => void;
  addExercise: (exercise: Exercise) => void;
  removeExercise: (exerciseId: string) => void;
  addSet: (exerciseId: string) => void;
  updateSet: (clientId: string, patch: Partial<Pick<LiveSet, SetField>>) => void;
  /** Suma o resta desde lo guardado, no desde lo que se ve: así ningún toque seguido se pierde. */
  stepSet: (clientId: string, field: SetField, by: number) => void;
  toggleSet: (clientId: string) => void;
  removeSet: (clientId: string) => void;
  addRest: (seconds: number) => void;
  skipRest: () => void;
  finish: (options: { publish: boolean; title?: string }) => void;
  discard: () => void;
  clear: () => void;
};

const emptyOutbox: Outbox = { dirty: {}, deleted: [], finish: null, discard: false };

/** UUID v4. React Native no trae `crypto.randomUUID`. */
export function uuid(): string {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16);
  });
}

const storage = createMMKV({ id: 'forge-workout' });

/**
 * Dónde empezó el entreno, para el check-in (T-10). Se toma al empezar aunque no haya señal, y vive
 * solo en memoria: si la app se cierra antes de subir el inicio, ese entreno queda sin verificar.
 */
let startedFrom: { startedAt: string; location: Promise<Coordinates | null> } | null = null;

/** Marca como pendientes de envío las series dadas. */
function markDirty(outbox: Outbox, clientIds: readonly string[]): Outbox {
  const dirty = { ...outbox.dirty };
  for (const id of clientIds) dirty[id] = (dirty[id] ?? 0) + 1;
  return { ...outbox, dirty };
}

/** Todas las series desde una posición del entreno: cambian de orden si algo anterior se borra. */
function setIdsFrom(exercises: readonly LiveExercise[], exerciseIndex: number, setIndex = 0) {
  return exercises.flatMap((exercise, i) =>
    i < exerciseIndex
      ? []
      : exercise.sets.slice(i === exerciseIndex ? setIndex : 0).map((set) => set.clientId),
  );
}

/** Lo que se hizo la última vez en esa serie; si ahora hay más series, lo de la última. */
const pastSet = (history: ExerciseHistory | undefined, index: number): PastSet | undefined =>
  history?.lastSets[index] ?? history?.lastSets.at(-1);

/**
 * Las series de una rutina, listas para entrenar (T-13): las reps objetivo y, si pesa, el peso de la
 * última vez. Si repite un ejercicio, sus series van juntas: en el entreno cada uno aparece una vez.
 */
function exercisesFrom(routine: Routine, history: Record<string, ExerciseHistory>): LiveExercise[] {
  const tracking = new Map(routine.exercises.map((e) => [e.id, e.trackingType]));
  const sets = new Map<string, LiveSet[]>();
  for (const item of [...routine.items].sort((a, b) => a.order - b.order)) {
    const type = tracking.get(item.exerciseId);
    const list = sets.get(item.exerciseId) ?? [];
    for (let i = 0; i < item.targetSets && list.length < MAX_SETS; i += 1) {
      const past = pastSet(history[item.exerciseId], list.length);
      list.push({
        clientId: uuid(),
        weightKg: type === 'weight_reps' ? (past?.weightKg ?? null) : null,
        reps: type === 'time' ? null : item.targetReps,
        durationSec: type === 'time' ? item.targetReps : null,
        completedAt: null,
      });
    }
    sets.set(item.exerciseId, list);
  }
  return [...sets]
    .slice(0, MAX_EXERCISES)
    .map(([exerciseId, exerciseSets]) => ({ exerciseId, sets: exerciseSets }));
}

export const useWorkout = create<WorkoutState>()(
  persist(
    (set, get) => {
      /** Aplica un cambio al entreno activo y pide sincronizar. */
      const change = (
        recipe: (
          active: ActiveWorkout,
          outbox: Outbox,
        ) => { active: ActiveWorkout; outbox: Outbox },
      ) => {
        const { active, outbox } = get();
        if (!active || outbox.finish || outbox.discard) return;
        set(recipe(active, outbox));
        requestSync();
      };

      return {
        active: null,
        outbox: emptyOutbox,
        catalog: {},
        history: {},
        lastResult: null,
        sync: { status: 'idle', error: null },

        start: (userId, routine) => {
          if (get().active) return;
          const exercises = routine ? exercisesFrom(routine, get().history) : [];
          const startedAt = new Date().toISOString();
          startedFrom = { startedAt, location: currentLocation({ ask: true }) };
          const fromRoutine = Object.fromEntries(routine?.exercises.map((e) => [e.id, e]) ?? []);
          set({
            active: {
              userId,
              serverId: null,
              routineId: routine?.id ?? null,
              title: routine?.title ?? 'Entreno',
              startedAt,
              exercises,
              rest: null,
            },
            outbox: markDirty(emptyOutbox, setIdsFrom(exercises, 0)),
            catalog: { ...get().catalog, ...fromRoutine },
            lastResult: null,
          });
          for (const { exerciseId } of exercises) void loadHistory(exerciseId);
          requestSync(0);
        },

        addExercise: (exercise) => {
          set({ catalog: { ...get().catalog, [exercise.id]: exercise } });
          void loadHistory(exercise.id);
          change((active, outbox) => {
            if (
              active.exercises.length >= MAX_EXERCISES ||
              active.exercises.some((e) => e.exerciseId === exercise.id)
            ) {
              return { active, outbox };
            }
            // La primera serie arranca con lo que hizo la última vez: es lo más probable.
            const last = pastSet(get().history[exercise.id], 0);
            const first: LiveSet = {
              clientId: uuid(),
              weightKg: last?.weightKg ?? null,
              reps: last?.reps ?? null,
              durationSec: last?.durationSec ?? null,
              completedAt: null,
            };
            return {
              active: {
                ...active,
                exercises: [...active.exercises, { exerciseId: exercise.id, sets: [first] }],
              },
              outbox: markDirty(outbox, [first.clientId]),
            };
          });
        },

        removeExercise: (exerciseId) =>
          change((active, outbox) => {
            const index = active.exercises.findIndex((e) => e.exerciseId === exerciseId);
            const removed = active.exercises[index];
            if (!removed) return { active, outbox };
            const exercises = active.exercises.filter((_, i) => i !== index);
            const removedIds = removed.sets.map((s) => s.clientId);
            const dirty = { ...outbox.dirty };
            for (const id of removedIds) delete dirty[id];
            return {
              active: { ...active, exercises },
              outbox: markDirty(
                { ...outbox, dirty, deleted: [...outbox.deleted, ...removedIds] },
                setIdsFrom(exercises, index),
              ),
            };
          }),

        addSet: (exerciseId) =>
          change((active, outbox) => {
            const exercises = active.exercises.map((exercise) => {
              if (exercise.exerciseId !== exerciseId || exercise.sets.length >= MAX_SETS) {
                return exercise;
              }
              // Copia la serie anterior: casi siempre se repite el peso.
              const previous = exercise.sets.at(-1);
              const next: LiveSet = {
                clientId: uuid(),
                weightKg: previous?.weightKg ?? null,
                reps: previous?.reps ?? null,
                durationSec: previous?.durationSec ?? null,
                completedAt: null,
              };
              return { ...exercise, sets: [...exercise.sets, next] };
            });
            const added = exercises.find((e) => e.exerciseId === exerciseId)?.sets.at(-1)?.clientId;
            return {
              active: { ...active, exercises },
              outbox: added ? markDirty(outbox, [added]) : outbox,
            };
          }),

        updateSet: (clientId, patch) =>
          change((active, outbox) => ({
            active: {
              ...active,
              exercises: active.exercises.map((exercise) => ({
                ...exercise,
                sets: exercise.sets.map((s) => (s.clientId === clientId ? { ...s, ...patch } : s)),
              })),
            },
            outbox: markDirty(outbox, [clientId]),
          })),

        stepSet: (clientId, field, by) => {
          const sets = get().active?.exercises.flatMap((exercise) => exercise.sets);
          const current = sets?.find((s) => s.clientId === clientId);
          if (!current) return;
          const value = Math.max(0, Math.min(MAX_VALUE[field], (current[field] ?? 0) + by));
          get().updateSet(clientId, { [field]: value });
        },

        toggleSet: (clientId) =>
          change((active, outbox) => {
            let completed = false;
            const changed = [clientId];
            const exercises = active.exercises.map((exercise) => {
              const done = exercise.sets.findIndex((s) => s.clientId === clientId);
              const doneSet = exercise.sets[done];
              if (!doneSet) return exercise;
              completed = doneSet.completedAt === null;
              const sets = exercise.sets.map((s, i) => {
                if (i === done) {
                  return { ...s, completedAt: completed ? new Date().toISOString() : null };
                }
                // Rutina sin historial: el peso de esta serie pasa a las siguientes, que están vacías.
                const inherits =
                  completed && i > done && s.completedAt === null && s.weightKg === null;
                if (!inherits || doneSet.weightKg === null) return s;
                changed.push(s.clientId);
                return { ...s, weightKg: doneSet.weightKg };
              });
              return { ...exercise, sets };
            });
            // Marcar una serie arranca el descanso; desmarcarla no lo toca.
            const rest = completed
              ? {
                  endsAt: new Date(Date.now() + REST_SECONDS * 1000).toISOString(),
                  totalSec: REST_SECONDS,
                }
              : active.rest;
            return {
              active: { ...active, exercises, rest },
              outbox: markDirty(outbox, changed),
            };
          }),

        removeSet: (clientId) =>
          change((active, outbox) => {
            const exerciseIndex = active.exercises.findIndex((e) =>
              e.sets.some((s) => s.clientId === clientId),
            );
            const exercise = active.exercises[exerciseIndex];
            if (!exercise) return { active, outbox };
            const setIndex = exercise.sets.findIndex((s) => s.clientId === clientId);
            const exercises = active.exercises.map((e, i) =>
              i === exerciseIndex ? { ...e, sets: e.sets.filter((_, j) => j !== setIndex) } : e,
            );
            const dirty = { ...outbox.dirty };
            delete dirty[clientId];
            return {
              active: { ...active, exercises },
              outbox: markDirty(
                { ...outbox, dirty, deleted: [...outbox.deleted, clientId] },
                setIdsFrom(exercises, exerciseIndex, setIndex),
              ),
            };
          }),

        addRest: (seconds) => {
          const { active } = get();
          if (!active?.rest) return;
          const endsAt = new Date(Date.parse(active.rest.endsAt) + seconds * 1000).toISOString();
          set({
            active: {
              ...active,
              rest: { endsAt, totalSec: active.rest.totalSec + seconds },
            },
          });
        },

        skipRest: () => {
          const { active } = get();
          if (active?.rest) set({ active: { ...active, rest: null } });
        },

        finish: (options) => {
          const { active, outbox } = get();
          if (!active || outbox.finish || outbox.discard) return;
          set({ outbox: { ...outbox, finish: options }, lastResult: null });
          requestSync(0);
        },

        discard: () => {
          const { active, outbox } = get();
          if (!active) return;
          if (!active.serverId) {
            // Nunca llegó al servidor: alcanza con borrarlo del teléfono.
            set({ active: null, outbox: emptyOutbox });
            return;
          }
          set({ outbox: { ...outbox, discard: true } });
          requestSync(0);
        },

        // El historial es de la cuenta: si queda, la próxima que entre hereda estas marcas.
        clear: () => set({ active: null, outbox: emptyOutbox, lastResult: null, history: {} }),
      };
    },
    {
      name: 'workout',
      storage: createJSONStorage(() => ({
        getItem: (name) => storage.getString(name) ?? null,
        setItem: (name, value) => storage.set(name, value),
        removeItem: (name) => {
          storage.remove(name);
        },
      })),
      partialize: ({ active, outbox, catalog, history, lastResult }) => ({
        active,
        outbox,
        catalog,
        history,
        lastResult,
      }),
    },
  ),
);

// ─── Lecturas ───────────────────────────────────────────────────────────────────

export const toSetValues = (set: LiveSet): SetValues => ({
  weightKg: set.weightKg,
  reps: set.reps,
  completed: set.completedAt !== null,
});

/** Marcas vigentes de un ejercicio según su historial. */
export function marksFrom(history: ExerciseHistory | undefined): RecordMarks {
  const marks: RecordMarks = {};
  if (history?.best.maxWeightKg != null) marks.max_weight = history.best.maxWeightKg;
  if (history?.best.est1rmKg != null) marks.est_1rm = history.best.est1rmKg;
  if (history?.best.maxReps != null) marks.max_reps = history.best.maxReps;
  return marks;
}

/**
 * Qué series son PR, con la misma función que usa la API al terminar (docs/05-reglas.md §3).
 * Sin el historial todavía no se sabe la marca anterior: no se marca ninguna.
 */
export function livePRs(
  exercise: Exercise | undefined,
  history: ExerciseHistory | undefined,
  sets: readonly LiveSet[],
): boolean[] {
  if (!exercise || !history) return sets.map(() => false);
  return detectRecords(exercise.trackingType, marksFrom(history), sets.map(toSetValues)).isPR;
}

/**
 * La serie que sigue ("Press de banca · serie 3"), para el aviso del descanso: primero en el
 * ejercicio de la última serie marcada, después en los que vienen y al final en los de antes.
 */
export function nextSetLabel(
  active: ActiveWorkout,
  catalog: Record<string, Exercise>,
): string | null {
  const { exercises } = active;
  let latest = '';
  let from = 0;
  exercises.forEach((exercise, index) => {
    for (const { completedAt } of exercise.sets) {
      if (completedAt && completedAt > latest) {
        latest = completedAt;
        from = index;
      }
    }
  });
  for (const exercise of [...exercises.slice(from), ...exercises.slice(0, from)]) {
    const pending = exercise.sets.findIndex((s) => s.completedAt === null);
    if (pending >= 0) {
      return `${catalog[exercise.exerciseId]?.name ?? 'Ejercicio'} · serie ${pending + 1}`;
    }
  }
  return null;
}

/** Totales del header: kilos, series marcadas y PRs. */
export function workoutTotals(
  active: ActiveWorkout,
  catalog: Record<string, Exercise>,
  history: Record<string, ExerciseHistory>,
) {
  const all = active.exercises.flatMap((e) => e.sets);
  const prs = active.exercises.reduce(
    (total, e) =>
      total + livePRs(catalog[e.exerciseId], history[e.exerciseId], e.sets).filter(Boolean).length,
    0,
  );
  return {
    volumeKg: workoutVolumeKg(all.map(toSetValues)),
    setsCount: all.filter((s) => s.completedAt !== null).length,
    prCount: prs,
  };
}

// ─── Datos de la API ────────────────────────────────────────────────────────────

/** Trae el catálogo y lo guarda para usarlo sin señal. */
export async function loadCatalog(): Promise<void> {
  const { items } = await api('/exercises', { schema: exercisesResponseSchema });
  useWorkout.setState({ catalog: Object.fromEntries(items.map((e) => [e.id, e])) });
}

/** Historial de un ejercicio. Sin señal queda para el próximo intento de sincronización. */
async function loadHistory(exerciseId: string): Promise<void> {
  try {
    const loaded = await api(`/exercises/${exerciseId}/history`, {
      schema: exerciseHistorySchema,
    });
    useWorkout.setState((state) => ({
      history: { ...state.history, [exerciseId]: loaded },
      // Solo la primera vez: si ya había historial, las series arrancaron con esos valores.
      ...(state.history[exerciseId] ? {} : fillFromHistory(state, loaded)),
    }));
    requestSync();
  } catch {
    // Se reintenta en la sincronización.
  }
}

/** Completa lo que quedó vacío en las series sin marcar con lo que se hizo la última vez. */
function fillFromHistory(
  { active, outbox, catalog }: WorkoutState,
  loaded: ExerciseHistory,
): Pick<WorkoutState, 'active' | 'outbox'> {
  if (!active || outbox.finish || outbox.discard) return { active, outbox };
  const weighted = catalog[loaded.exerciseId]?.trackingType === 'weight_reps';
  const filled: string[] = [];
  const exercises = active.exercises.map((exercise) => {
    if (exercise.exerciseId !== loaded.exerciseId) return exercise;
    const sets = exercise.sets.map((set, index) => {
      const past = pastSet(loaded, index);
      if (set.completedAt || !past) return set;
      const next: LiveSet = {
        ...set,
        weightKg: set.weightKg ?? (weighted ? past.weightKg : null),
        reps: set.reps ?? past.reps,
        durationSec: set.durationSec ?? past.durationSec,
      };
      const changed =
        next.weightKg !== set.weightKg ||
        next.reps !== set.reps ||
        next.durationSec !== set.durationSec;
      if (!changed) return set;
      filled.push(set.clientId);
      return next;
    });
    return { ...exercise, sets };
  });
  if (filled.length === 0) return { active, outbox };
  return { active: { ...active, exercises }, outbox: markDirty(outbox, filled) };
}

// ─── Sincronización ─────────────────────────────────────────────────────────────

let timer: ReturnType<typeof setTimeout> | null = null;
let running = false;
let again = false;
let attempt = 0;

/** Pide sincronizar en un rato (los cambios seguidos se juntan en un envío). */
export function requestSync(delayMs = 400): void {
  if (timer) clearTimeout(timer);
  timer = setTimeout(() => void runSync(), delayMs);
}

/** Errores que no se arreglan reintentando: el pedido está mal o ya no aplica. */
const isPermanent = (error: unknown) =>
  error instanceof ApiRequestError &&
  error.status >= 400 &&
  error.status < 500 &&
  ![401, 408, 429].includes(error.status);

async function runSync(): Promise<void> {
  if (running) {
    again = true;
    return;
  }
  running = true;
  try {
    do {
      again = false;
      await syncOnce();
    } while (again);
    attempt = 0;
    useWorkout.setState({ sync: { status: 'idle', error: null } });
  } catch (error) {
    attempt += 1;
    const offline = error instanceof ApiRequestError && error.code === 'NETWORK_ERROR';
    useWorkout.setState({
      sync: {
        status: offline ? 'offline' : 'error',
        error: error instanceof Error ? error.message : 'Algo salió mal.',
      },
    });
    // Reintento con espera creciente: 2, 4, 8, 16 y después cada 30 segundos.
    requestSync(Math.min(30_000, 1000 * 2 ** attempt));
  } finally {
    running = false;
  }
}

async function syncOnce(): Promise<void> {
  const state = useWorkout.getState();
  const { active, outbox } = state;
  // Sin sesión espera en el teléfono: al volver a entrar, `useWorkoutSync` pide sincronizar.
  if (!active || useSession.getState().status === 'signedOut') return;

  if (outbox.discard) {
    if (active.serverId) {
      try {
        await api(`/workouts/${active.serverId}`, { method: 'DELETE' });
      } catch (error) {
        if (!isPermanent(error)) throw error;
      }
    }
    useWorkout.setState({ active: null, outbox: emptyOutbox });
    return;
  }

  let serverId = active.serverId;
  if (!serverId) {
    const location = await checkinLocation(active);
    // Mientras esperaba la ubicación lo pudo descartar: no hay que crearlo.
    if (useWorkout.getState().active?.startedAt !== active.startedAt) return;
    serverId = await createOnServer(active, location);
  }

  // Historiales que no llegaron por falta de señal.
  for (const exercise of active.exercises) {
    if (!useWorkout.getState().history[exercise.exerciseId]) await loadHistory(exercise.exerciseId);
  }

  for (const clientId of outbox.deleted) {
    try {
      await api(`/workouts/${serverId}/sets/${clientId}`, { method: 'DELETE' });
    } catch (error) {
      if (!isPermanent(error)) throw error;
    }
    useWorkout.setState((s) => ({
      outbox: { ...s.outbox, deleted: s.outbox.deleted.filter((id) => id !== clientId) },
    }));
  }

  for (const [clientId, version] of Object.entries(outbox.dirty)) {
    const current = useWorkout.getState().active;
    const exerciseIndex =
      current?.exercises.findIndex((e) => e.sets.some((s) => s.clientId === clientId)) ?? -1;
    const exercise = current?.exercises[exerciseIndex];
    const setIndex = exercise?.sets.findIndex((s) => s.clientId === clientId) ?? -1;
    const liveSet = exercise?.sets[setIndex];
    if (exercise && liveSet) {
      try {
        await api(`/workouts/${serverId}/sets/${clientId}`, {
          method: 'PUT',
          body: {
            exerciseId: exercise.exerciseId,
            order: exerciseIndex * MAX_SETS + setIndex,
            weightKg: liveSet.weightKg,
            reps: liveSet.reps,
            durationSec: liveSet.durationSec,
            completedAt: liveSet.completedAt,
          },
          schema: workoutSetSchema,
        });
      } catch (error) {
        if (!isPermanent(error)) throw error;
      }
    }
    // Si cambió mientras se enviaba, queda pendiente para la próxima vuelta.
    useWorkout.setState((s) => {
      if (s.outbox.dirty[clientId] !== version) return s;
      const dirty = { ...s.outbox.dirty };
      delete dirty[clientId];
      return { outbox: { ...s.outbox, dirty } };
    });
  }

  const latest = useWorkout.getState();
  const pending = Object.keys(latest.outbox.dirty).length + latest.outbox.deleted.length;
  if (pending > 0) {
    again = true;
    return;
  }
  if (latest.outbox.finish) await finishOnServer(serverId, latest.outbox.finish);
}

/** Tope para el permiso y el GPS juntos: el entreno no espera más que esto para subir. */
const CHECKIN_WAIT_MS = 30_000;

async function checkinLocation({ startedAt }: ActiveWorkout): Promise<Coordinates | null> {
  if (startedFrom?.startedAt !== startedAt) return null;
  let timeout: ReturnType<typeof setTimeout> | undefined;
  const expired = new Promise<null>((resolve) => {
    timeout = setTimeout(() => resolve(null), CHECKIN_WAIT_MS);
  });
  return Promise.race([startedFrom.location, expired]).finally(() => clearTimeout(timeout));
}

/** Crea el entreno en la API. Si ya había uno activo, es este mismo de un intento anterior. */
async function createOnServer(
  { routineId, title: ownTitle }: ActiveWorkout,
  location: Coordinates | null,
): Promise<string> {
  const create = (body: StartWorkoutRequest) =>
    api('/workouts', {
      method: 'POST',
      body: location ? { ...body, location } : body,
      schema: workoutSchema,
    });
  let workout;
  try {
    workout = await create(routineId ? { routineId, title: ownTitle } : {});
  } catch (error) {
    if (!(error instanceof ApiRequestError)) throw error;
    if (error.code === workoutErrorCodes.alreadyActive) {
      workout = await api('/workouts/active', { schema: workoutSchema });
    } else if (routineId && error.status === 404) {
      // Borraron la rutina antes de que esto subiera: el entreno sigue, con su nombre.
      workout = await create({ title: ownTitle });
    } else {
      throw error;
    }
  }
  startedFrom = null;
  const { id, title, verified, gymName } = workout;
  // El título lo pone la API según la hora del usuario ("Entreno de la tarde").
  useWorkout.setState((s) =>
    s.active ? { active: { ...s.active, serverId: id, title, verified, gymName } } : s,
  );
  return id;
}

async function finishOnServer(
  serverId: string,
  options: { publish: boolean; title?: string },
): Promise<void> {
  let result: FinishWorkoutResponse;
  try {
    result = await api(`/workouts/${serverId}/finish`, {
      method: 'POST',
      body: options,
      schema: finishWorkoutResponseSchema,
    });
  } catch (error) {
    if (!(error instanceof ApiRequestError) || error.code !== workoutErrorCodes.notActive) {
      throw error;
    }
    // Ya se había cerrado en un intento anterior cuya respuesta no llegó.
    const workout = await api(`/workouts/${serverId}`, { schema: workoutSchema });
    result = { workout, newRecords: [], postId: null };
  }
  useWorkout.setState({ active: null, outbox: emptyOutbox, lastResult: result });
  // La racha, la temperatura y la semana de Forja cuentan este entreno, y mi perfil y los rankings
  // también. Si se publicó, está en el feed.
  void queryClient.invalidateQueries({ queryKey: forgeKey });
  void queryClient.invalidateQueries({ queryKey: userKey(result.workout.userId) });
  void queryClient.invalidateQueries({ queryKey: feedKey });
  void queryClient.invalidateQueries({ queryKey: leaderboardsKey });
  // Este entreno cambió las marcas: se renuevan ahora que hay señal, para el próximo entreno.
  for (const { id } of result.workout.exercises) void loadHistory(id);
}

/**
 * Busca un ejercicio por su nombre, para dibujarlo donde la API solo manda el nombre. Si el catálogo
 * todavía no está en el teléfono, lo pide; hasta que llega, no hay dibujo.
 */
export function useExerciseNamed(): (name: string) => Exercise | undefined {
  const catalog = useWorkout((s) => s.catalog);
  const missing = Object.keys(catalog).length === 0;
  useEffect(() => {
    if (missing) void loadCatalog().catch(() => undefined);
  }, [missing]);
  return (name) => Object.values(catalog).find((exercise) => exercise.name === name);
}
