import { formatNumber } from '@forge/shared';
import { usePathname } from 'expo-router';
import { useEffect, useMemo } from 'react';
import { AppState } from 'react-native';

import { useRun } from '../run';
import { nextSetLabel, useWorkout } from '../workout';
import { surface } from './surface';
import type { Live } from './types';

export type { Live } from './types';

/**
 * El entreno o la carrera en curso, a la vista en todas partes (T-11 y T-29): la isla dinámica del iPhone, la
 * notificación fija de Android y, dentro de la app, la pastilla sobre la barra de abajo.
 */

type WorkoutState = ReturnType<typeof useWorkout.getState>;
type RunState = ReturnType<typeof useRun.getState>;

const liveWorkout = ({ active, catalog, outbox }: WorkoutState): Live | null => {
  if (!active || outbox.finish || outbox.discard) return null;
  const next = nextSetLabel(active, catalog);
  const { rest } = active;
  if (rest && Date.parse(rest.endsAt) > Date.now()) {
    const endsAt = Date.parse(rest.endsAt);
    return { kind: 'rest', startedAt: endsAt - rest.totalSec * 1000, endsAt, next };
  }
  return { kind: 'workout', title: active.title, startedAt: Date.parse(active.startedAt), next };
};

const liveRun = ({ active, distanceM }: Pick<RunState, 'active' | 'distanceM'>): Live | null => {
  if (!active) return null;
  const { startedAt, elapsedMs, runningSince } = active;
  return {
    kind: 'run',
    // En pausa el reloj queda en lo corrido, contado desde el principio.
    startedAt: runningSince === null ? startedAt : runningSince - elapsedMs,
    pausedAt: runningSince === null ? startedAt + elapsedMs : null,
    distance: `${formatNumber(distanceM / 1000, 2)} km`,
  };
};

/** Corriendo manda la carrera: es lo que se está haciendo con el cuerpo. */
const currentLive = (): Live | null =>
  liveRun(useRun.getState()) ?? liveWorkout(useWorkout.getState());

/** Lo que está en curso, para la pastilla de la app. */
export function useLiveNow(): Live | null {
  const workout = useWorkout();
  const active = useRun((s) => s.active);
  const distanceM = useRun((s) => s.distanceM);
  return useMemo(
    () => liveRun({ active, distanceM }) ?? liveWorkout(workout),
    [active, distanceM, workout],
  );
}

/** Si va la pastilla. Forja ya tiene el entreno en curso y Territorio la vuelta a la carrera. */
export function useIslandVisible(): boolean {
  const path = usePathname();
  const training = useWorkout((s) => Boolean(s.active && !s.outbox.finish && !s.outbox.discard));
  const running = useRun((s) => s.active !== null);
  return running ? path !== '/arena' : training && path !== '/';
}

/** Los metros cambian con cada paso: el sistema limita cuántas veces se puede actualizar la isla. */
const RUN_EVERY_MS = 15_000;

let shown: Live | null = null;
let shownAt = 0;
/** Mostrar y sacar van en orden. */
let queue: Promise<unknown> = Promise.resolve();

function sync(force = false): void {
  if (!surface) return;
  const live = currentLive();
  if (!force) {
    if (JSON.stringify(live) === JSON.stringify(shown)) return;
    const onlyMetres =
      live?.kind === 'run' && shown?.kind === 'run' && live.pausedAt === shown.pausedAt;
    if (onlyMetres && Date.now() - shownAt < RUN_EVERY_MS) return;
  }
  shown = live;
  shownAt = Date.now();
  const target = surface;
  queue = queue
    .then(() => (live ? target.show(live) : target.hide()))
    .then((done) => {
      // Sin permiso o con la isla apagada en Ajustes: se prueba en el próximo cambio.
      if (done === false && shown === live) shown = null;
    })
    .catch((error: unknown) => {
      // Es un acompañamiento: que falle no puede tocar el entreno.
      if (shown === live) shown = null;
      console.warn('No se pudo mostrar lo que está en curso', error);
    });
}

/** Mantiene la isla o la notificación al día. Va una sola vez, en el layout raíz. */
export function useLiveSurface(ready: boolean): void {
  useEffect(() => {
    if (!ready || !surface) return;
    sync(true);
    const stops = [
      useWorkout.subscribe(() => sync()),
      useRun.subscribe(() => sync()),
      surface.onAction((action) => {
        const { addRest, skipRest } = useWorkout.getState();
        if (action === 'mas') addRest(15);
        else skipRest();
      }),
    ];
    // Al volver, el descanso pudo haber terminado con la app dormida.
    const active = AppState.addEventListener('change', (state) => {
      if (state === 'active') sync(true);
    });
    return () => {
      stops.forEach((stop) => stop());
      active.remove();
    };
  }, [ready]);
}
