import {
  authResponseSchema,
  meSchema,
  type AuthResponse,
  type LoginRequest,
  type Me,
  type RegisterRequest,
  type UpdateMeRequest,
} from '@forge/shared';
import { useEffect } from 'react';
import { AppState } from 'react-native';
import { createMMKV } from 'react-native-mmkv';
import { create } from 'zustand';

import { api, ApiRequestError, setSessionExpiredHandler } from './api';
import { forgetPushToken } from './push-token';
import { clearTokens, loadTokens, saveTokens } from './tokens';

/** Qué cuentas ya pasaron el onboarding en este teléfono. Los tokens van aparte, en SecureStore. */
const sessionStorage = createMMKV({ id: 'forge-session' });
const onboardedKey = (userId: string) => `onboarded:${userId}`;

type SessionStatus = 'loading' | 'signedOut' | 'signedIn';

type SessionState = {
  status: SessionStatus;
  user: Me | null;
  /** Si la cuenta ya completó el onboarding (T-07). */
  onboarded: boolean;
  /** Si la sesión la cerró la persona desde Ajustes. Si venció sola, queda en `false`. */
  closedByUser: boolean;
  /** Al abrir la app: recupera la sesión guardada y trae la cuenta. */
  restore: () => Promise<void>;
  register: (input: RegisterRequest) => Promise<void>;
  login: (input: LoginRequest) => Promise<void>;
  updateMe: (input: UpdateMeRequest) => Promise<void>;
  /** Si la app arrancó sin señal, la sesión no tiene la cuenta: esto la trae cuando hay red. */
  reloadUser: () => Promise<void>;
  completeOnboarding: () => void;
  logout: () => Promise<void>;
};

export const useSession = create<SessionState>()((set, get) => {
  const signedOut = {
    status: 'signedOut' as const,
    user: null,
    onboarded: false,
    closedByUser: false,
  };

  async function start({ user, tokens }: AuthResponse) {
    await saveTokens(tokens);
    set({
      status: 'signedIn',
      user,
      onboarded: sessionStorage.getBoolean(onboardedKey(user.id)) ?? false,
      closedByUser: false,
    });
  }

  setSessionExpiredHandler(() => set(signedOut));

  return {
    status: 'loading',
    user: null,
    onboarded: false,
    closedByUser: false,

    restore: async () => {
      if (!(await loadTokens())) return set(signedOut);
      try {
        const user = await api('/me', { schema: meSchema });
        set({
          status: 'signedIn',
          user,
          onboarded: sessionStorage.getBoolean(onboardedKey(user.id)) ?? false,
        });
      } catch (error) {
        if (error instanceof ApiRequestError && error.status === 401) {
          await clearTokens();
          return set(signedOut);
        }
        // Sin red, o con la API caída, entra con la sesión guardada: `useSessionRecovery` trae la
        // cuenta cuando se pueda.
        set({ status: 'signedIn', onboarded: true });
      }
    },

    register: async (input) =>
      start(
        await api('/auth/register', {
          method: 'POST',
          body: input,
          schema: authResponseSchema,
          auth: false,
        }),
      ),

    login: async (input) => {
      const response = await api('/auth/login', {
        method: 'POST',
        body: input,
        schema: authResponseSchema,
        auth: false,
      });
      // El onboarding es parte del registro (T-07): quien inicia sesión ya tiene cuenta, aunque
      // nunca la haya usado en este teléfono, y va directo a Forja.
      sessionStorage.set(onboardedKey(response.user.id), true);
      await start(response);
    },

    updateMe: async (input) => {
      const user = await api('/me', { method: 'PATCH', body: input, schema: meSchema });
      set({ user });
    },

    reloadUser: async () => {
      if (get().status !== 'signedIn' || get().user) return;
      try {
        const user = await api('/me', { schema: meSchema });
        set({
          user,
          onboarded: sessionStorage.getBoolean(onboardedKey(user.id)) ?? get().onboarded,
        });
      } catch {
        // Sigue sin señal: se vuelve a intentar.
      }
    },

    completeOnboarding: () => {
      const user = get().user;
      if (user) sessionStorage.set(onboardedKey(user.id), true);
      set({ onboarded: true });
    },

    logout: async () => {
      await forgetPushToken();
      const tokens = await loadTokens();
      if (tokens) {
        // Si falla (sin red), igual se cierra en el teléfono: el refresh token vence solo.
        await api('/auth/logout', {
          method: 'POST',
          body: { refreshToken: tokens.refreshToken },
          auth: false,
        }).catch(() => undefined);
      }
      await clearTokens();
      set({ ...signedOut, closedByUser: true });
    },
  };
});

/**
 * Si la sesión arrancó sin señal (sin la cuenta), la trae al volver a primer plano y cada 15
 * segundos hasta lograrlo. Sin esto, la app seguía sin usuario aunque volviera la conexión.
 */
export function useSessionRecovery(): void {
  const missingUser = useSession((s) => s.status === 'signedIn' && s.user === null);

  useEffect(() => {
    if (!missingUser) return;
    const reload = () => void useSession.getState().reloadUser();
    reload();
    const timer = setInterval(reload, 15_000);
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') reload();
    });
    return () => {
      clearInterval(timer);
      subscription.remove();
    };
  }, [missingUser]);
}
