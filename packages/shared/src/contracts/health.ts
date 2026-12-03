import { z } from 'zod';

/** Respuesta de `GET /health`. Si la base no responde, la API devuelve 503 con `ApiError`. */
export const healthResponseSchema = z.object({
  status: z.literal('ok'),
});

export type HealthResponse = z.infer<typeof healthResponseSchema>;
