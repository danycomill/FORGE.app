import {
  type ArgumentsHost,
  Catch,
  type ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { apiErrorSchema, errorCodes, type ApiError } from '@forge/shared';
import type { Response } from 'express';
import { ZodValidationException } from 'nestjs-zod';
import { ZodError } from 'zod';

const defaultsByStatus: Partial<Record<number, ApiError['error']>> = {
  400: { code: errorCodes.badRequest, message: 'La solicitud no es válida.' },
  401: { code: errorCodes.unauthorized, message: 'Necesitas iniciar sesión.' },
  403: { code: errorCodes.forbidden, message: 'No tienes permiso para hacer esto.' },
  404: { code: errorCodes.notFound, message: 'No encontramos lo que buscás.' },
  409: { code: errorCodes.conflict, message: 'Hay un conflicto con los datos actuales.' },
  429: { code: errorCodes.rateLimited, message: 'Demasiados intentos. Prueba en un rato.' },
  503: { code: errorCodes.unavailable, message: 'El servicio no está disponible.' },
};

const internalError: ApiError['error'] = {
  code: errorCodes.internal,
  message: 'Algo salió mal. Prueba de nuevo.',
};

/**
 * Convierte cualquier excepción a `{ error: { code, message } }`.
 *
 * Para un código propio: `throw new ConflictException({ error: { code, message } })`.
 */
@Catch()
export class ApiExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(ApiExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const response = host.switchToHttp().getResponse<Response>();
    const status = getStatus(exception);

    if (status >= 500) {
      this.logger.error(exception);
    }
    if (response.headersSent) {
      response.end();
      return;
    }
    const body: ApiError = { error: toError(exception, status) };
    response.status(status).json(body);
  }
}

function getStatus(exception: unknown): number {
  if (exception instanceof HttpException) return exception.getStatus();
  // body-parser (JSON roto, cuerpo muy grande) lanza errores con `status` y `expose`.
  if (
    exception instanceof Error &&
    'expose' in exception &&
    exception.expose === true &&
    'status' in exception &&
    typeof exception.status === 'number' &&
    exception.status >= 400 &&
    exception.status < 500
  ) {
    return exception.status;
  }
  return HttpStatus.INTERNAL_SERVER_ERROR;
}

function toError(exception: unknown, status: number): ApiError['error'] {
  if (exception instanceof ZodValidationException) {
    const zodError = exception.getZodError();
    const message =
      zodError instanceof ZodError
        ? zodError.issues
            .map((issue) => [issue.path.join('.'), issue.message].filter(Boolean).join(': '))
            .join('; ')
        : '';
    return { code: errorCodes.validation, message: message || 'Los datos no son válidos.' };
  }
  if (exception instanceof HttpException) {
    const custom = apiErrorSchema.safeParse(exception.getResponse());
    if (custom.success) return custom.data.error;
  }
  return (
    defaultsByStatus[status] ?? (status < 500 ? defaultsByStatus[400] : undefined) ?? internalError
  );
}
