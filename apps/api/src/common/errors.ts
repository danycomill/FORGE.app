import { ConflictException, NotFoundException } from '@nestjs/common';
import { errorCodes } from '@forge/shared';

/** 404 con el código genérico y un mensaje que dice qué faltó. */
export const notFound = (message: string) =>
  new NotFoundException({ error: { code: errorCodes.notFound, message } });

/** 409 con un código propio del dominio. */
export const conflict = (code: string, message: string) =>
  new ConflictException({ error: { code, message } });
