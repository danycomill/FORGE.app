import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

/** Ids de la URL: un UUID mal formado responde 400 en vez de llegar a la base. */
const uuidParam = z.uuid('El id no es válido.');

export class IdParamsDto extends createZodDto(z.object({ id: uuidParam })) {}

export class SetParamsDto extends createZodDto(z.object({ id: uuidParam, clientId: uuidParam })) {}
