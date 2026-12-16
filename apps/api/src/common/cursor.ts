import { BadRequestException } from '@nestjs/common';
import { errorCodes, idSchema } from '@forge/shared';

/** Posición en una lista ordenada por (fecha, id) descendente (docs/04-arquitectura.md §4). */
export type DateIdCursor = { at: Date; id: string };

/** Cursor opaco para el cliente: base64url de `[fecha ISO, id]`. */
export function encodeCursor({ at, id }: DateIdCursor): string {
  return Buffer.from(JSON.stringify([at.toISOString(), id])).toString('base64url');
}

export function decodeCursor(cursor: string): DateIdCursor {
  try {
    const value: unknown = JSON.parse(Buffer.from(cursor, 'base64url').toString('utf8'));
    if (Array.isArray(value) && value.length === 2 && typeof value[0] === 'string') {
      const at = new Date(value[0]);
      const id = idSchema.safeParse(value[1]);
      if (!Number.isNaN(at.getTime()) && id.success) return { at, id: id.data };
    }
  } catch {
    // Un cursor que no es base64 ni JSON cae en el error de abajo.
  }
  throw new BadRequestException({
    error: { code: errorCodes.badRequest, message: 'El cursor no es válido.' },
  });
}
