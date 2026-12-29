import {
  cleanTrack,
  createRunResponseSchema,
  runZones,
  trackDistanceM,
  type CreateRunRequest,
  type CreateRunResponse,
  type TrackPoint,
} from '@forge/shared';
import { useEffect } from 'react';
import { AppState } from 'react-native';
import { createMMKV } from 'react-native-mmkv';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { api, ApiRequestError } from './api';
import { forgeKey } from './forge';
import { queryClient } from './query';
import { useSession } from './session';
import { uuid } from './workout';

/**
 * La carrera en curso (T-29). El recorrido exacto vive solo acá, en el teléfono: a la API van lo
 * que encerró, la distancia y el tiempo. Cada punto se guarda al llegar, así una carrera no se pierde
 * aunque el sistema cierre la app.
 */

type ActiveRun = {
  id: string;
  userId: string;
  startedAt: number;
  /** Sube con cada pausa: entre un tramo y otro no se mide. */
  leg: number;
  /** Desde cuándo corre el reloj. `null` en pausa. */
  runningSince: number | null;
  /** Lo corrido antes de la última pausa. */
  elapsedMs: number;
  lastFixAt: number | null;
  mocked: boolean;
};

/** Una carrera terminada: lo que se manda y, cuando llega, lo que contestó la API. */
type FinishedRun = { request: CreateRunRequest; userId: string; result: CreateRunResponse | null };

type RunState = {
  active: ActiveRun | null;
  /** La última, para el resumen. Su recorrido se borra al empezar otra. */
  last: FinishedRun | null;
  /** Terminadas sin señal, para subir después. */
  pending: FinishedRun[];
  /** Puntos y metros de la carrera en curso o de la última. */
  track: TrackPoint[];
  distanceM: number;
  begin: (userId: string) => void;
  pause: (at?: number) => void;
  resume: () => void;
  finish: () => void;
  discard: () => void;
};

const storage = createMMKV({ id: 'forge-run' });

// Los puntos van aparte y de a tandas: escribirlos todos cada 3 segundos gastaría batería.
const CHUNK = 60;
const chunkKey = (index: number) => `track-${index}`;

function saveLastChunk(track: TrackPoint[]): void {
  const index = Math.floor((track.length - 1) / CHUNK);
  storage.set(chunkKey(index), JSON.stringify(track.slice(index * CHUNK)));
}

function readTrack(): TrackPoint[] {
  const track: TrackPoint[] = [];
  for (let index = 0; ; index += 1) {
    const chunk = storage.getString(chunkKey(index));
    if (!chunk) return track;
    track.push(...(JSON.parse(chunk) as TrackPoint[]));
  }
}

function clearTrack(): void {
  for (let index = 0; storage.contains(chunkKey(index)); index += 1)
    storage.remove(chunkKey(index));
}

type TrackingListener = { onFix: () => void; onPause: () => void };
let listener: TrackingListener | null = null;
/** `run-tracking.ts` se entera de cada posición para saber si se pierde el GPS. */
export const setTrackingListener = (next: TrackingListener) => {
  listener = next;
};

const initialTrack = readTrack();

export const useRun = create<RunState>()(
  persist(
    (set, get) => ({
      active: null,
      last: null,
      pending: [],
      track: initialTrack,
      distanceM: trackDistanceM(initialTrack),

      begin: (userId) => {
        clearTrack();
        const now = Date.now();
        set({
          active: {
            id: uuid(),
            userId,
            startedAt: now,
            leg: 0,
            runningSince: now,
            elapsedMs: 0,
            lastFixAt: null,
            mocked: false,
          },
          last: null,
          track: [],
          distanceM: 0,
        });
      },

      pause: (at = Date.now()) => {
        const { active } = get();
        if (!active || active.runningSince === null) return;
        const elapsedMs = active.elapsedMs + Math.max(0, at - active.runningSince);
        set({ active: { ...active, elapsedMs, runningSince: null } });
        listener?.onPause();
      },

      resume: () => {
        const { active } = get();
        if (!active || active.runningSince !== null) return;
        set({
          active: { ...active, leg: active.leg + 1, runningSince: Date.now(), lastFixAt: null },
        });
      },

      finish: () => {
        get().pause();
        const { active, track, distanceM, pending } = get();
        if (!active) return;
        const finished: FinishedRun = {
          userId: active.userId,
          request: {
            id: active.id,
            startedAt: new Date(active.startedAt).toISOString(),
            durationSec: Math.max(1, Math.round(active.elapsedMs / 1000)),
            distanceM: Math.round(distanceM),
            zones: runZones(track),
            mocked: active.mocked,
          },
          result: null,
        };
        set({ active: null, last: finished, pending: [...pending, finished] });
        void uploadRuns();
      },

      discard: () => {
        get().pause();
        clearTrack();
        set({ active: null, last: null, track: [], distanceM: 0 });
      },
    }),
    {
      name: 'state',
      storage: createJSONStorage(() => ({
        getItem: (name) => storage.getString(name) ?? null,
        setItem: (name, value) => storage.set(name, value),
        removeItem: (name) => {
          storage.remove(name);
        },
      })),
      partialize: ({ active, last, pending }) => ({ active, last, pending }),
    },
  ),
);

/** Con más error que esto, el punto puede caer en otra cuadra. */
const MAX_ERROR_M = 40;

type Position = {
  lat: number;
  lng: number;
  accuracyM: number | null;
  at: number;
  mocked: boolean;
};

/** Una posición del GPS. Mientras está en pausa se ignora. */
export function addPosition({ lat, lng, accuracyM, at, mocked }: Position): void {
  const { active, track, distanceM } = useRun.getState();
  if (!active || active.runningSince === null) return;
  if (accuracyM !== null && accuracyM > MAX_ERROR_M) return;
  // El sistema puede entregar primero una posición guardada de antes.
  if (at < active.runningSince - 1000) return;
  listener?.onFix();

  const last = track.at(-1);
  const next = cleanTrack([...(last ? [last] : []), { lat, lng, at, leg: active.leg }]);
  const added = last ? next[1] : next[0];
  const state = { active: { ...active, lastFixAt: at, mocked: active.mocked || mocked } };
  if (!added) {
    useRun.setState(state);
    return;
  }
  const grown = [...track, added];
  saveLastChunk(grown);
  useRun.setState({ ...state, track: grown, distanceM: distanceM + trackDistanceM(next) });
}

/** Lo corrido hasta ahora, sin las pausas. */
export const runSeconds = (
  { elapsedMs, runningSince }: Pick<ActiveRun, 'elapsedMs' | 'runningSince'>,
  now: number,
): number => Math.floor((elapsedMs + (runningSince === null ? 0 : now - runningSince)) / 1000);

// ─── Subir ──────────────────────────────────────────────────────────────────────

export const territoryKey = ['territory'] as const;

let uploading: Promise<void> | null = null;

/** Sube las carreras que quedaron pendientes. La API ignora las repetidas. */
export function uploadRuns(): Promise<void> {
  uploading ??= upload().finally(() => {
    uploading = null;
  });
  return uploading;
}

async function upload(): Promise<void> {
  const userId = useSession.getState().user?.id;
  if (!userId) return;
  for (;;) {
    const next = useRun.getState().pending.find((run) => run.userId === userId);
    if (!next) break;
    let result: CreateRunResponse | null = null;
    try {
      result = await api('/runs', {
        method: 'POST',
        body: next.request,
        schema: createRunResponseSchema,
      });
    } catch (error) {
      // Sin señal, la API caída o la sesión vencida: queda para después.
      const { status } = error instanceof ApiRequestError ? error : { status: 0 };
      if (status === 0 || status === 401 || status === 429 || status >= 500) return;
      // Rechazada: reintentar no la arregla y trabaría a las demás.
      console.warn('La API no aceptó una carrera', error);
    }
    useRun.setState(({ pending, last }) => ({
      pending: pending.filter((run) => run.request.id !== next.request.id),
      last: last && result && last.request.id === next.request.id ? { ...last, result } : last,
    }));
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: territoryKey }),
      // Suma un día a la racha.
      queryClient.invalidateQueries({ queryKey: forgeKey }),
    ]);
  }
}

/** Al abrir la app y al volver a ella sube lo que falte; al cambiar de cuenta, limpia. */
export function useRunSync(recover: () => Promise<void>): void {
  const userId = useSession((s) => s.user?.id ?? null);
  const signedOut = useSession((s) => s.status === 'signedOut');
  const closedByUser = useSession((s) => s.closedByUser);

  useEffect(() => {
    void recover();
  }, [recover]);

  useEffect(() => {
    const { active, last, discard } = useRun.getState();
    // El recorrido es de una sola cuenta.
    const owner = active?.userId ?? last?.userId;
    if (owner && ((signedOut && closedByUser) || (userId && owner !== userId))) {
      discard();
      void recover();
    }
    if (!userId) return undefined;
    void uploadRuns();
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') void uploadRuns();
    });
    return () => subscription.remove();
  }, [userId, signedOut, closedByUser, recover]);
}
