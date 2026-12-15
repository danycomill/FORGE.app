import { authErrorCodes } from '@forge/shared';

import { ApiRequestError } from './api';

/**
 * Lleva un error de la API al campo que corresponde (T-07: "los errores aparecen en el campo que
 * corresponde"). Lo que no es de un campo va como error general del formulario.
 */
export function fieldForApiError(error: unknown): {
  field: 'email' | 'username' | 'password' | 'root';
  message: string;
} {
  if (!(error instanceof ApiRequestError)) {
    return { field: 'root', message: 'Algo salió mal. Prueba de nuevo.' };
  }
  switch (error.code) {
    case authErrorCodes.usernameTaken:
      return { field: 'username', message: error.message };
    case authErrorCodes.accountUnavailable:
      return { field: 'email', message: error.message };
    case authErrorCodes.invalidCredentials:
      return { field: 'password', message: error.message };
    default:
      return { field: 'root', message: error.message };
  }
}
