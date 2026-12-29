import { createMMKV } from 'react-native-mmkv';

import { api } from './api';

/** El teléfono registrado para recibir avisos, y a nombre de qué cuenta (T-25). */
const storage = createMMKV({ id: 'forge-push' });
const TOKEN = 'token';
const OWNER = 'owner';

/** Lo registra una sola vez por cuenta: el token no cambia mientras la app siga instalada. */
export async function savePushToken(
  userId: string,
  token: string,
  platform: 'ios' | 'android',
): Promise<void> {
  if (storage.getString(TOKEN) === token && storage.getString(OWNER) === userId) return;
  await api('/me/push-tokens', { method: 'POST', body: { token, platform } });
  storage.set(TOKEN, token);
  storage.set(OWNER, userId);
}

/** Antes de cerrar sesión. Sin señal no se puede avisar: el próximo que entre se queda el token. */
export async function forgetPushToken(): Promise<void> {
  const token = storage.getString(TOKEN);
  storage.clearAll();
  if (!token) return;
  await api('/me/push-tokens', { method: 'DELETE', body: { token } }).catch(() => undefined);
}
