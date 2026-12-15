import { meSchema, type AuthResponse, type AuthTokens, type Me } from '@forge/shared';
import { createMMKV } from 'react-native-mmkv';
import { create } from 'zustand';

import { clearTokens, loadTokens, saveTokens } from './secure-session';

/**
 * Datos de la cuenta que no son secretos: el perfil, para abrir la app sin esperar a la red, y qué
 * cuentas terminaron el onboarding en este teléfono. La API no guarda ese paso, así que en un
 * teléfono nuevo el onboarding vuelve a aparecer, con los datos ya cargados.
 */
const accountStorage = createMMKV({ id: 'forge-account' });
const USER_KEY = 'me';
const onboardedKey = (userId: string) => `onboarded:${userId}`;

function readCachedUser(): Me | null {
  const raw = accountStorage.getString(USER_KEY);
  if (!raw) return null;
  try {
    const parsed = meSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

function isOnboarded(userId: string): boolean {
  return accountStorage.getBoolean(onboardedKey(userId)) === true;
}

export type SessionStatus = 'loading' | 'signedOut' | 'signedIn';

type SessionState = {
  status: SessionStatus;
  user: Me | null;
  tokens: AuthTokens | null;
  /** Si la cuenta terminó el onboarding en este teléfono. */
  onboarded: boolean;
  /** Lee la sesión guardada al abrir la app. */
  hydrate: () => Promise<void>;
  /** Guarda la sesión después de registro, login o refresh. */
  setAuth: (auth: AuthResponse) => Promise<void>;
  setUser: (user: Me) => void;
  completeOnboarding: () => void;
  /** Borra la sesión del teléfono. Para cerrarla también en la API, ver `signOutEverywhere`. */
  signOut: () => Promise<void>;
};

export const useSession = create<SessionState>()((set, get) => ({
  status: 'loading',
  user: null,
  tokens: null,
  onboarded: false,

  hydrate: async () => {
    const tokens = await loadTokens();
    const user = readCachedUser();
    const refreshExpired = tokens ? Date.parse(tokens.refreshTokenExpiresAt) <= Date.now() : true;
    // Sin perfil guardado la sesión quedó a medias: se pide login de nuevo.
    if (!tokens || refreshExpired || !user) {
      await get().signOut();
      return;
    }
    set({ status: 'signedIn', tokens, user, onboarded: isOnboarded(user.id) });
  },

  setAuth: async ({ user, tokens }) => {
    await saveTokens(tokens);
    accountStorage.set(USER_KEY, JSON.stringify(user));
    set({ status: 'signedIn', tokens, user, onboarded: isOnboarded(user.id) });
  },

  setUser: (user) => {
    accountStorage.set(USER_KEY, JSON.stringify(user));
    set({ user });
  },

  completeOnboarding: () => {
    const { user } = get();
    if (user) accountStorage.set(onboardedKey(user.id), true);
    set({ onboarded: true });
  },

  signOut: async () => {
    await clearTokens();
    // El flag de onboarding se queda: si la misma cuenta vuelve a entrar, no lo repite.
    accountStorage.remove(USER_KEY);
    set({ status: 'signedOut', user: null, tokens: null, onboarded: false });
  },
}));
