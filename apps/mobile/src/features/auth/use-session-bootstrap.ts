import { useEffect } from 'react';

import { useSession, type SessionStatus } from '@/lib/session';

import { authApi } from './auth-api';

/**
 * Lee la sesión guardada al abrir la app y, si hay sesión, actualiza el perfil en segundo plano.
 * Si el access token venció, el cliente HTTP lo renueva solo; si el refresh token ya no sirve, la
 * sesión se cierra y el guard lleva a la bienvenida. Sin conexión sigue con el perfil guardado.
 */
export function useSessionBootstrap(): SessionStatus {
  const status = useSession((state) => state.status);
  const hydrate = useSession((state) => state.hydrate);
  const setUser = useSession((state) => state.setUser);
  const signedIn = status === 'signedIn';

  useEffect(() => {
    void hydrate();
  }, [hydrate]);

  useEffect(() => {
    if (!signedIn) return;
    authApi
      .me()
      .then(setUser)
      .catch(() => undefined);
  }, [signedIn, setUser]);

  return status;
}
