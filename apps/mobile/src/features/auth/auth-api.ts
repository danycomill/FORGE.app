import {
  authResponseSchema,
  meSchema,
  type LoginRequest,
  type RegisterRequest,
  type UpdateMeRequest,
} from '@forge/shared';

import { apiRequest } from '@/lib/api';
import { useSession } from '@/lib/session';

/** Endpoints de auth y de la cuenta propia (T-06 y `PATCH /me`). */
export const authApi = {
  register: (body: RegisterRequest) =>
    apiRequest('/auth/register', { method: 'POST', body, schema: authResponseSchema }),
  login: (body: LoginRequest) =>
    apiRequest('/auth/login', { method: 'POST', body, schema: authResponseSchema }),
  logout: (refreshToken: string) =>
    apiRequest('/auth/logout', { method: 'POST', body: { refreshToken } }),
  me: () => apiRequest('/me', { auth: true, schema: meSchema }),
  updateMe: (body: UpdateMeRequest) =>
    apiRequest('/me', { method: 'PATCH', body, auth: true, schema: meSchema }),
};

/**
 * Cierra la sesión en la API y en el teléfono. Si no hay conexión, igual sale en el teléfono: el
 * refresh token queda vivo en la API hasta que venza, pero ya no está guardado en ningún lado.
 */
export async function signOutEverywhere(): Promise<void> {
  const { tokens, signOut } = useSession.getState();
  if (tokens) await authApi.logout(tokens.refreshToken).catch(() => undefined);
  await signOut();
}
