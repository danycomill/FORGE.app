import { focusManager, QueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { AppState } from 'react-native';

import { ApiRequestError } from './api';
import { useSession } from './session';

/** Datos del servidor (listas, detalles). El entreno en curso no va acá: vive en `workout.ts`. */
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      // Un 404 o un 400 no se arreglan reintentando; un corte de red, puede ser.
      retry: (failures, error) => {
        const permanent =
          error instanceof ApiRequestError && error.status >= 400 && error.status < 500;
        return !permanent && failures < 2;
      },
    },
  },
});

/** Refresca al volver a la app y borra todo al cerrar sesión: los datos son de una cuenta. */
export function useQueryLifecycle(): void {
  const status = useSession((s) => s.status);

  useEffect(() => {
    if (status === 'signedOut') queryClient.clear();
  }, [status]);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) =>
      focusManager.setFocused(state === 'active'),
    );
    return () => subscription.remove();
  }, []);
}

/** Mensaje para mostrar de cualquier error. */
export const errorMessage = (error: unknown): string =>
  error instanceof ApiRequestError ? error.message : 'Algo salió mal. Prueba de nuevo.';
