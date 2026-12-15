import { authTokensSchema, type AuthTokens } from '@forge/shared';
import * as SecureStore from 'expo-secure-store';

/** Los tokens van en el Keychain / Keystore del teléfono, nunca en MMKV ni en texto plano. */
const TOKENS_KEY = 'forge.session.tokens';

/** Tokens guardados, o `null` si no hay sesión o no se pudieron leer. */
export async function loadTokens(): Promise<AuthTokens | null> {
  try {
    const raw = await SecureStore.getItemAsync(TOKENS_KEY);
    if (!raw) return null;
    const parsed = authTokensSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : null;
  } catch {
    // El Keystore puede fallar, por ejemplo con datos restaurados en otro teléfono: se pide login.
    return null;
  }
}

export async function saveTokens(tokens: AuthTokens): Promise<void> {
  await SecureStore.setItemAsync(TOKENS_KEY, JSON.stringify(tokens));
}

export async function clearTokens(): Promise<void> {
  await SecureStore.deleteItemAsync(TOKENS_KEY);
}
