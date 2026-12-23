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
    const update = (state: typeof AppState.currentState) =>
      focusManager.setFocused(state === 'active');
    // Salir con "atrás" en Android y volver monta la app de nuevo: ese "active" ya pasó, y sin esto
    // quedaría como si siguiera en segundo plano, sin reintentar ni refrescar nada.
    update(AppState.currentState);
    const subscription = AppState.addEventListener('change', update);
    return () => subscription.remove();
  }, []);
}

/** La ruta de una página de una lista: `?limit=&cursor=`. */
export function pagePath(path: string, limit: number, cursor: string | null): string {
  const next = cursor ? `&cursor=${encodeURIComponent(cursor)}` : '';
  return `${path}${path.includes('?') ? '&' : '?'}limit=${limit}${next}`;
}

/** Lo común a todas las listas infinitas: la API pagina por cursor. */
export const paging = {
  initialPageParam: null as string | null,
  getNextPageParam: (last: { nextCursor: string | null }) => last.nextCursor,
};

/** Mensaje para mostrar de cualquier error. */
export const errorMessage = (error: unknown): string =>
  error instanceof ApiRequestError ? error.message : 'Algo salió mal. Prueba de nuevo.';
