import type { Coordinates } from '../contracts/common';

const earthRadiusM = 6_371_000;
const toRadians = (degrees: number) => (degrees * Math.PI) / 180;

/** Distancia en metros entre dos puntos, por haversine. */
export function distanceM(a: Coordinates, b: Coordinates): number {
  const dLat = toRadians(b.lat - a.lat);
  const dLng = toRadians(b.lng - a.lng);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRadians(a.lat)) * Math.cos(toRadians(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * earthRadiusM * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** Agrega a cada lugar su distancia en metros enteros y los ordena del más cercano al más lejano. */
export function byDistance<T extends Coordinates>(
  from: Coordinates,
  places: readonly T[],
): (T & { distanceM: number })[] {
  return places
    .map((place) => ({ ...place, distanceM: Math.round(distanceM(from, place)) }))
    .sort((a, b) => a.distanceM - b.distanceM);
}

/**
 * El gym del check-in (docs/05-reglas.md §4): el propio si está dentro del radio, y si no, el más
 * cercano. La usan la API para verificar y la app para "Estás en …".
 */
export function checkinGym<T extends Coordinates & { id: string }>(
  from: Coordinates,
  gyms: readonly T[],
  myGymId: string | null,
  radiusM: number,
): (T & { distanceM: number }) | null {
  const inside = byDistance(from, gyms).filter((gym) => gym.distanceM <= radiusM);
  return inside.find((gym) => gym.id === myGymId) ?? inside[0] ?? null;
}

/** Caja de lat/lng que contiene el círculo: filtra con el índice antes de medir la distancia. */
export function boundingBox({ lat, lng }: Coordinates, radiusM: number) {
  const dLat = (radiusM / earthRadiusM) * (180 / Math.PI);
  // Cerca de los polos un grado de longitud mide casi nada: el tope evita dividir por cero.
  const dLng = Math.min(180, dLat / Math.max(0.01, Math.cos(toRadians(lat))));
  return { minLat: lat - dLat, maxLat: lat + dLat, minLng: lng - dLng, maxLng: lng + dLng };
}
