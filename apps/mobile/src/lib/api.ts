import { authResponseSchema, errorCodes } from '@forge/shared';
import type { z } from 'zod';

import { parseApiError } from './api-error';
import { config } from './config';
import { useSession } from './session';

/** Error de un pedido a la API, con el `code` y el `message` de `{ error: { code, message } }`. */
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

/** Código propio de la app para cuando el pedido ni siquiera llegó a la API. */
export const NETWORK_ERROR = 'NETWORK_ERROR';

type Method = 'GET' | 'POST' | 'PATCH' | 'DELETE';

type RequestOptions<T> = {
  method?: Method;
  body?: unknown;
  /** Schema de la respuesta. Sin schema, el cuerpo se ignora (por ejemplo, un 204). */
  schema?: z.ZodType<T>;
  /** Con sesión: manda el access token y lo renueva si venció. */
  auth?: boolean;
};

/** Se renueva un poco antes de que venza, para que no expire en el camino. */
const REFRESH_MARGIN_MS = 30_000;

const sessionExpired = () =>
  new ApiRequestError(401, errorCodes.unauthorized, 'Tu sesión venció. Inicia sesión de nuevo.');

async function send(
  path: string,
  method: Method,
  body: unknown,
  accessToken?: string,
): Promise<Response> {
  const headers: Record<string, string> = { Accept: 'application/json' };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (accessToken) headers.Authorization = `Bearer ${accessToken}`;
  try {
    return await fetch(`${config.apiUrl}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiRequestError(
      0,
      NETWORK_ERROR,
      'No pudimos conectar con FORGE. Revisa tu conexión e intenta de nuevo.',
    );
  }
}

async function toError(res: Response): Promise<ApiRequestError> {
  const body: unknown = await res.json().catch(() => null);
  const error = parseApiError(body);
  return new ApiRequestError(
    res.status,
    error?.code ?? errorCodes.internal,
    error?.message ?? 'Algo salió mal. Intenta de nuevo.',
  );
}

async function parseBody<T>(res: Response, schema?: z.ZodType<T>): Promise<T> {
  if (!schema || res.status === 204) return undefined as T;
  return schema.parse(await res.json());
}

let refreshing: Promise<string> | null = null;

/**
 * Cambia el refresh token por tokens nuevos y devuelve el access token. Si varios pedidos lo
 * necesitan a la vez, comparten un solo refresh: la API rota el token y un reuso cierra la sesión.
 */
function refreshAccessToken(): Promise<string> {
  refreshing ??= (async () => {
    const { tokens } = useSession.getState();
    if (!tokens) throw sessionExpired();
    const res = await send('/auth/refresh', 'POST', { refreshToken: tokens.refreshToken });
    if (!res.ok) {
      const error = await toError(res);
      // Token vencido, revocado o reusado: la sesión no se puede recuperar.
      if (res.status === 401) await useSession.getState().signOut();
      throw error;
    }
    const auth = authResponseSchema.parse(await res.json());
    await useSession.getState().setAuth(auth);
    return auth.tokens.accessToken;
  })().finally(() => {
    refreshing = null;
  });
  return refreshing;
}

async function validAccessToken(): Promise<string> {
  const { tokens } = useSession.getState();
  if (!tokens) throw sessionExpired();
  const expiresAt = Date.parse(tokens.accessTokenExpiresAt);
  if (expiresAt - Date.now() > REFRESH_MARGIN_MS) return tokens.accessToken;
  return refreshAccessToken();
}

/** Pedido a la API con el formato de errores único. Con `auth`, renueva el token si hace falta. */
export async function apiRequest<T = void>(
  path: string,
  { method = 'GET', body, schema, auth = false }: RequestOptions<T> = {},
): Promise<T> {
  if (!auth) {
    const res = await send(path, method, body);
    if (!res.ok) throw await toError(res);
    return parseBody(res, schema);
  }

  let res = await send(path, method, body, await validAccessToken());
  // El access token pudo vencer o revocarse en el camino: se renueva una vez y se reintenta.
  if (res.status === 401) {
    res = await send(path, method, body, await refreshAccessToken());
    if (res.status === 401) {
      await useSession.getState().signOut();
      throw sessionExpired();
    }
  }
  if (!res.ok) throw await toError(res);
  return parseBody(res, schema);
}
