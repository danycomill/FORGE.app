import { z } from 'zod';
import { idSchema, latitudeSchema, longitudeSchema } from './common';

/** Radio del check-in: a esta distancia o menos de un gym, la sesión queda verificada. */
export const CHECKIN_RADIUS_M = 150;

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

/** `GET /gyms?query=&near=lat,lng` (T-10). Con `near` se ordena por distancia. */
export const gymsQuerySchema = z.object({
  query: z.string().trim().max(80).optional(),
  near: nearSchema.optional(),
});

export const gymsResponseSchema = z.object({ items: z.array(gymSchema) });

/** `POST /gyms`. */
export const createGymRequestSchema = z.object({
  name: z.string().trim().min(2).max(80),
  address: z.string().trim().min(3).max(160),
  city: z.string().trim().min(2).max(80),
  country: z.string().trim().min(2).max(80),
  lat: latitudeSchema,
  lng: longitudeSchema,
});

/** `PUT /me/gym`. `null` deja al usuario sin gym. */
export const setMyGymRequestSchema = z.object({
  gymId: idSchema.nullable(),
});

export type Gym = z.infer<typeof gymSchema>;
export type GymsQuery = z.infer<typeof gymsQuerySchema>;
export type GymsResponse = z.infer<typeof gymsResponseSchema>;
export type CreateGymRequest = z.infer<typeof createGymRequestSchema>;
export type SetMyGymRequest = z.infer<typeof setMyGymRequestSchema>;
