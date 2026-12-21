import { router } from 'expo-router';
import { ListChecks, Plus, WifiOff } from 'lucide-react-native';
import { useState } from 'react';
import { Alert } from 'react-native';

import { errorMessage } from '@/lib/query';
import { fetchRoutine, routineSubtitle, useMyRoutines, useRoutineDraft } from '@/lib/routines';
import { startWorkout } from '@/lib/start-workout';
import { BackLink } from '@/ui/back-link';
import { IconButton, LightButton } from '@/ui/buttons';
import { EmptyState, Skeleton } from '@/ui/feedback';
import { RoutineCard } from '@/ui/routine';
import { Screen } from '@/ui/screen';
import { ScreenHeader } from '@/ui/screen-header';

function openNew() {
  useRoutineDraft.getState().open();
  router.push('/rutinas/editar');
}

/** Mis rutinas (T-13): las que creé y las que guardé. Se abre desde el "+" y desde el perfil. */
export default function RutinasScreen() {
  const { data, error, isPending, refetch, hasNextPage, fetchNextPage, isFetchingNextPage } =
    useMyRoutines();
  const [starting, setStarting] = useState<string | null>(null);
  const routines = data?.pages.flatMap((page) => page.items) ?? [];

  // La lista no trae los ejercicios: se piden al empezar.
  const start = async (id: string) => {
    setStarting(id);
    try {
      startWorkout(await fetchRoutine(id));
    } catch (reason) {
      Alert.alert('No pudimos abrir la rutina', errorMessage(reason));
    } finally {
      setStarting(null);
    }
  };

  return (
    <Screen withTabBar={false} scroll>
      <BackLink />
      <ScreenHeader
        title="Mis rutinas"
        right={<IconButton icon={Plus} accessibilityLabel="Nueva rutina" onPress={openNew} />}
      />

      {isPending ? [1, 2, 3].map((i) => <Skeleton key={i} height={78} />) : null}

      {error && routines.length === 0 ? (
        <EmptyState
          icon={WifiOff}
          title="No pudimos cargar tus rutinas"
          message={errorMessage(error)}
          action={{ label: 'Reintentar', onPress: () => void refetch() }}
        />
      ) : null}

      {data && routines.length === 0 ? (
        <EmptyState
          icon={ListChecks}
          title="Todavía no tienes rutinas"
          message="Arma la tuya con tus ejercicios, series y repeticiones, y empieza a entrenar con un toque."
          action={{ label: 'Crear mi primera rutina', onPress: openNew }}
        />
      ) : null}

      {routines.map((routine) => (
        <RoutineCard
          key={routine.id}
          title={routine.title}
          subtitle={routineSubtitle(routine)}
          starting={starting === routine.id}
          onPress={() => router.push(`/rutinas/${routine.id}`)}
          onStart={() => void start(routine.id)}
        />
      ))}

      {hasNextPage ? (
        <LightButton
          label={isFetchingNextPage ? 'Cargando…' : 'Ver más'}
          disabled={isFetchingNextPage}
          onPress={() => void fetchNextPage()}
        />
      ) : null}
    </Screen>
  );
}
