import type { Routine } from '@forge/shared';
import { router } from 'expo-router';
import { useState } from 'react';
import { Alert } from 'react-native';

import { errorMessage } from './query';
import { fetchRoutine } from './routines';
import { useSession } from './session';
import { useWorkout } from './workout';

/**
 * Empieza un entreno, vacío o desde una rutina, y abre su pantalla. Hay uno por usuario: si ya hay
 * uno en curso ofrece volver a él, y si el anterior todavía se está subiendo, avisa. Con
 * `replace` cierra la pantalla actual (la hoja del "+").
 */
export function startWorkout(routine?: Routine, { replace = false } = {}): void {
  const { active, outbox, start } = useWorkout.getState();
  if (outbox.finish || outbox.discard) {
    Alert.alert(
      'Tu entreno anterior se está guardando',
      'Cuando tengas señal se sube solo y puedes empezar otro.',
    );
    return;
  }
  if (active && routine) {
    Alert.alert('Ya tienes un entreno en curso', 'Termínalo o descártalo para empezar la rutina.', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Volver al entreno', onPress: () => router.navigate('/entreno') },
    ]);
    return;
  }
  if (!active) start(useSession.getState().user?.id ?? null, routine);
  if (replace) router.replace('/entreno');
  else router.navigate('/entreno');
}

/**
 * Empezar una rutina con un toque desde una lista o una publicación. Ahí no están sus ejercicios: se
 * piden recién al empezar. `starting` es el id de la que se está abriendo.
 */
export function useStartRoutine() {
  const [starting, setStarting] = useState<string | null>(null);
  const start = async (routineId: string) => {
    setStarting(routineId);
    try {
      startWorkout(await fetchRoutine(routineId));
    } catch (error) {
      Alert.alert('No pudimos abrir la rutina', errorMessage(error));
    } finally {
      setStarting(null);
    }
  };
  return { starting, start: (routineId: string) => void start(routineId) };
}
