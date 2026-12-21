import { useEffect } from 'react';
import { AppState } from 'react-native';

import { useSession } from './session';
import { requestSync, useWorkout } from './workout';

/**
 * Mantiene el entreno en curso al día con la API (T-11):
 * - al abrir la app y al volver a primer plano, manda lo que quedó pendiente;
 * - el entreno es de una cuenta: si cambia la sesión, se descarta del teléfono.
 */
export function useWorkoutSync(): void {
  const userId = useSession((s) => s.user?.id ?? null);
  const status = useSession((s) => s.status);

  useEffect(() => {
    if (status === 'signedOut') {
      useWorkout.getState().clear();
      return;
    }
    if (status !== 'signedIn') return;
    // Sin señal la sesión arranca sin usuario: se sincroniza igual y la cola reintenta sola.
    const { active } = useWorkout.getState();
    if (active && userId && active.userId && active.userId !== userId)
      useWorkout.getState().clear();
    requestSync(0);
  }, [status, userId]);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') requestSync(0);
    });
    return () => subscription.remove();
  }, []);
}
