import { z } from 'zod';
import { idSchema, latitudeSchema, longitudeSchema } from './common';

/** Radio del check-in: a esta distancia o menos de un gym, la sesión queda verificada. */
export const CHECKIN_RADIUS_M = 150;

/** Códigos de error propios de los gyms (T-10). */
export const gymErrorCodes = {
  /** `POST /gyms` con el nombre de otro que está al lado: es el mismo. */
  alreadyExists: 'GYM_ALREADY_EXISTS',
} as const;

export const gymSchema = z.object({
  id: idSchema,
  name: z.string(),
  address: z.string(),
  city: z.string(),
  country: z.string(),
  lat: z.number(),
  lng: z.number(),
  /** Solo viene si el pedido mandó `near`. */
  distanceM: z.number().int().optional(),
});

/** `near=lat,lng` → `{ lat, lng }`. */
const nearSchema = z
  .string()
  .regex(/^-?\d+(\.\d+)?,-?\d+(\.\d+)?$/, 'Usa el formato lat,lng.')
  .transform((value) => {
    const [lat, lng] = value.split(',').map(Number);
    return { lat, lng };
  })
  .pipe(z.object({ lat: latitudeSchema, lng: longitudeSchema }));

/**
 * `GET /gyms?query=&near=lat,lng` (T-10): hasta 30, por nombre o, con `near`, por distancia. La app
 * manda `near` redondeado: la dirección de un pedido puede quedar en los registros del servidor.
 */
export const gymsQuerySchema = z.object({
  query: z.string().trim().max(80).optional(),
  near: nearSchema.optional(),
});

export const gymsResponseSchema = z.object({ items: z.array(gymSchema) });

const textSchema = (min: number, max: number) =>
  z
    .string()
    .trim()
    .min(min, `Escribe al menos ${min} letras.`)
    .max(max, `Usa como máximo ${max} caracteres.`);

/** `POST /gyms`. Los mensajes van en español: la app los muestra en el campo. */
export const createGymRequestSchema = z.object({
  name: textSchema(2, 80),
  address: textSchema(3, 160),
  city: textSchema(2, 80),
  country: textSchema(2, 80),
  lat: latitudeSchema,
  lng: longitudeSchema,
});

/** `PUT /me/gym`. `null` deja al usuario sin gym. */
export const setMyGymRequestSchema = z.object({
  gymId: idSchema.nullable(),
});

/** Respuesta de `PUT /me/gym`: el gym elegido y cómo quedaron la ciudad y el país del perfil. */
export const myGymResponseSchema = z.object({
  gym: gymSchema.nullable(),
  city: z.string().nullable(),
  country: z.string().nullable(),
});

export type Gym = z.infer<typeof gymSchema>;
export type GymsQuery = z.infer<typeof gymsQuerySchema>;
export type GymsResponse = z.infer<typeof gymsResponseSchema>;
export type CreateGymRequest = z.infer<typeof createGymRequestSchema>;
export type SetMyGymRequest = z.infer<typeof setMyGymRequestSchema>;
export type MyGymResponse = z.infer<typeof myGymResponseSchema>;
