import { authResponseSchema, type AuthResponse } from '@forge/shared';
import type { z } from 'zod';

import { parseApiError } from './api-error';
import { config } from './config';
import { clearTokens, isExpired, loadTokens, saveTokens } from './tokens';

/** Error de un pedido a la API, con el código estándar (`docs/04`) para decidir qué mostrar. */
export class ApiRequestError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = 'ApiRequestError';
  }
}

type RequestOptions<T> = {
  method?: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';
  body?: unknown;
  /** Schema de la respuesta: si no coincide, el pedido falla en vez de seguir con datos rotos. */
  schema?: z.ZodType<T>;
  /** Manda el access token y renueva la sesión si venció. Por defecto, sí. */
  auth?: boolean;
};

/** Lo llama la sesión: se avisa cuando el refresh token ya no sirve y hay que volver al login. */
let onSessionExpired: () => void = () => {};
export function setSessionExpiredHandler(handler: () => void): void {
  onSessionExpired = handler;
}

/** Un solo refresh a la vez: si varios pedidos ven el token vencido, esperan el mismo. */
let refreshing: Promise<string | null> | null = null;

async function refreshAccessToken(): Promise<string | null> {
  refreshing ??= (async () => {
    const tokens = await loadTokens();
    if (!tokens || isExpired(tokens.refreshTokenExpiresAt)) return null;
    try {
      const response = await send<AuthResponse>('/auth/refresh', {
        method: 'POST',
        body: { refreshToken: tokens.refreshToken },
        schema: authResponseSchema,
        auth: false,
      });
      await saveTokens(response.tokens);
      return response.tokens.accessToken;
    } catch (error) {
      // Solo un 401 dice que el refresh token ya no sirve. Sin red, o con la API caída, la sesión
      // sigue: este pedido falla y el próximo lo vuelve a intentar.
      if (error instanceof ApiRequestError && error.status === 401) return null;
      throw error;
    }
  })().finally(() => {
    refreshing = null;
  });
  return refreshing;
}

async function validAccessToken(): Promise<string | null> {
  const tokens = await loadTokens();
  if (!tokens) return null;
  if (!isExpired(tokens.accessTokenExpiresAt)) return tokens.accessToken;
  return refreshAccessToken();
}

async function expireSession(): Promise<never> {
  await clearTokens();
  onSessionExpired();
  throw new ApiRequestError(401, 'UNAUTHORIZED', 'Tu sesión venció. Inicia sesión de nuevo.');
}

async function send<T>(path: string, options: RequestOptions<T>, token?: string): Promise<T> {
  const headers: Record<string, string> = { Accept: 'application/json' };
  if (options.body !== undefined) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = `Bearer ${token}`;

  let response: Response;
  try {
    response = await fetch(`${config.apiUrl}${path}`, {
      method: options.method ?? 'GET',
      headers,
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
    });
  } catch {
    throw new ApiRequestError(
      0,
      'NETWORK_ERROR',
      'No hay conexión con el servidor. Prueba de nuevo.',
    );
  }

  const body: unknown =
    response.status === 204 ? undefined : await response.json().catch(() => undefined);
  if (!response.ok) {
    const error = parseApiError(body);
    throw new ApiRequestError(
      response.status,
      error?.code ?? 'INTERNAL_ERROR',
      error?.message ?? 'Algo salió mal. Prueba de nuevo.',
    );
  }
  return options.schema ? options.schema.parse(body) : (body as T);
}

/**
 * Pedido a la API. Con `auth` manda el access token, lo renueva solo si venció y, si el servidor
 * igual responde 401, renueva una vez más y reintenta. Si no se puede renovar, cierra la sesión.
 */
export async function api<T = void>(path: string, options: RequestOptions<T> = {}): Promise<T> {
  if (options.auth === false) return send(path, options);

  const token = await validAccessToken();
  if (!token) return expireSession();

  try {
    return await send(path, options, token);
  } catch (error) {
    if (!(error instanceof ApiRequestError) || error.status !== 401) throw error;
    const fresh = await refreshAccessToken();
    if (!fresh) return expireSession();
    return send(path, options, fresh);
  }
}
