import { router } from 'expo-router';

import { useNow } from '@/lib/clock';
import { formatClock } from '@/lib/labels';
import { useIslandVisible, useLiveNow, type Live } from '@/lib/live';
import { useWorkout } from '@/lib/workout';
import { Island, IslandAction } from '@/ui/island';

/** El entreno o la carrera en curso, sobre la barra de tabs: un toque y se vuelve. */
export function LiveIsland() {
  const live = useLiveNow();
  const visible = useIslandVisible();
  return live && visible ? <Running live={live} /> : null;
}

function Running({ live }: { live: Live }) {
  const now = useNow(500);
  if (live.kind === 'run') {
    const paused = live.pausedAt !== null;
    const clock = formatClock(seconds((live.pausedAt ?? now) - live.startedAt));
    return (
      <Island
        object="shoe"
        title={paused ? 'Carrera en pausa' : 'Corriendo'}
        detail={live.distance}
        value={clock}
        accessibilityLabel={`Volver a la carrera, ${live.distance}`}
        onPress={() => router.push('/carrera')}
      />
    );
  }
  const next = live.next ? `Sigue: ${live.next}` : 'Entreno en curso';
  if (live.kind === 'rest' && live.endsAt > now) {
    const left = Math.ceil((live.endsAt - now) / 1000);
    return (
      <Island
        object="clock"
        title="Descanso"
        detail={next}
        value={formatClock(left)}
        left={Math.min(1, (live.endsAt - now) / Math.max(1, live.endsAt - live.startedAt))}
        accessibilityLabel={`Volver al entreno. Descanso, faltan ${left} segundos`}
        onPress={() => router.push('/entreno')}
        action={<IslandAction label="Saltar" onPress={() => useWorkout.getState().skipRest()} />}
      />
    );
  }
  return live.kind === 'rest' ? (
    <Island
      object="dumbbell"
      title="Descanso terminado"
      detail={next}
      value="¡Vamos!"
      accessibilityLabel="Descanso terminado. Volver al entreno"
      onPress={() => router.push('/entreno')}
    />
  ) : (
    <Island
      object="dumbbell"
      title={live.title}
      detail={next}
      value={formatClock(seconds(now - live.startedAt))}
      accessibilityLabel={`Volver al entreno en curso, ${live.title}`}
      onPress={() => router.push('/entreno')}
    />
  );
}

const seconds = (ms: number) => Math.max(0, Math.floor(ms / 1000));
