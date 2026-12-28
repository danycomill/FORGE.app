import { useEffect } from 'react';
import { AppState } from 'react-native';

import { useSession } from './session';
import { requestSync, useWorkout } from './workout';

/**
 * Mantiene el entreno en curso al día con la API (T-11):
 * - al abrir la app y al volver a primer plano, manda lo que quedó pendiente;
 * - el entreno es de una cuenta: si la persona cierra sesión o entra otra, se descarta del teléfono;
 * - si la sesión venció sola, el entreno espera a que esa cuenta vuelva a entrar.
 */
export function useWorkoutSync(): void {
  const userId = useSession((s) => s.user?.id ?? null);
  const status = useSession((s) => s.status);
  const closedByUser = useSession((s) => s.closedByUser);

  useEffect(() => {
    const { active, clear } = useWorkout.getState();
    if (status === 'signedOut') {
      if (!active || closedByUser) clear();
      return;
    }
    if (status !== 'signedIn') return;
    // Sin señal la sesión arranca sin usuario: se sincroniza igual y la cola reintenta sola.
    if (active && userId) {
      if (active.userId && active.userId !== userId) clear();
      else if (!active.userId) useWorkout.setState({ active: { ...active, userId } });
    }
    requestSync(0);
  }, [status, userId, closedByUser]);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') requestSync(0);
    });
    return () => subscription.remove();
  }, []);
}
