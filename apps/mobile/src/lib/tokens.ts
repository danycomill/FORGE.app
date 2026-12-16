import type { AuthTokens } from '@forge/shared';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

/** Clave de los tokens en el llavero del teléfono (Keychain en iOS, Keystore en Android). */
const TOKENS_KEY = 'forge.auth.tokens';

let cache: AuthTokens | null = null;

/**
 * En el teléfono va al llavero. En la vista web (solo para desarrollo) no hay llavero,
 * así que usa localStorage del navegador.
 */
const store =
  Platform.OS === 'web'
    ? {
        getItemAsync: (key: string) => Promise.resolve(localStorage.getItem(key)),
        setItemAsync: (key: string, value: string) =>
          Promise.resolve(localStorage.setItem(key, value)),
        deleteItemAsync: (key: string) => Promise.resolve(localStorage.removeItem(key)),
      }
    : SecureStore;

/** Lee los tokens guardados. Si están corruptos se borran y se arranca sin sesión. */
export async function loadTokens(): Promise<AuthTokens | null> {
  if (cache) return cache;
  const raw = await store.getItemAsync(TOKENS_KEY);
  if (!raw) return null;
  try {
    cache = JSON.parse(raw) as AuthTokens;
    return cache;
  } catch {
    await clearTokens();
    return null;
  }
}

export async function saveTokens(tokens: AuthTokens): Promise<void> {
  cache = tokens;
  await store.setItemAsync(TOKENS_KEY, JSON.stringify(tokens));
}

export async function clearTokens(): Promise<void> {
  cache = null;
  await store.deleteItemAsync(TOKENS_KEY);
}

/** Margen para renovar antes de que venza: evita mandar un token que vence en pleno viaje. */
const EXPIRY_MARGIN_MS = 30_000;

export function isExpired(isoDate: string): boolean {
  return new Date(isoDate).getTime() - EXPIRY_MARGIN_MS <= Date.now();
}
