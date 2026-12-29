import {
  formatNumber,
  gymWarSchema,
  myTerritorySchema,
  runLeagueBoardSchema,
  runListSchema,
  territoryMapSchema,
  type RunLeague,
  type ZoneResult,
} from '@forge/shared';
import { keepPreviousData, useInfiniteQuery, useMutation, useQuery } from '@tanstack/react-query';

import { api } from './api';
import { pagePath, paging, queryClient } from './query';
import { territoryKey, useRun } from './run';

/** Territorio (docs/17-corredores.md): el mapa, mi semana, las ligas y la guerra de gyms. */

export type MapBox = { minLat: number; maxLat: number; minLng: number; maxLng: number };

/** Hasta acá la API devuelve territorios; más lejos no se distinguen. */
const MAX_SPAN = 0.4;
/** Redondear hace que mover apenas el mapa no pida todo de nuevo. */
const STEP = 0.01;
const down = (value: number) => Math.floor(value / STEP) * STEP;
const up = (value: number) => Math.ceil(value / STEP) * STEP;

export const isTooFar = (box: MapBox): boolean =>
  box.maxLat - box.minLat > MAX_SPAN || box.maxLng - box.minLng > MAX_SPAN;

export function useTerritoryMap(box: MapBox | null) {
  const enabled = box !== null && !isTooFar(box);
  const query = enabled
    ? `minLat=${down(box.minLat).toFixed(2)}&maxLat=${up(box.maxLat).toFixed(2)}` +
      `&minLng=${down(box.minLng).toFixed(2)}&maxLng=${up(box.maxLng).toFixed(2)}`
    : '';
  return useQuery({
    queryKey: [...territoryKey, 'map', query],
    queryFn: () => api(`/territory/map?${query}`, { schema: territoryMapSchema }),
    enabled,
    placeholderData: keepPreviousData,
  });
}

export const useMyTerritory = () =>
  useQuery({
    queryKey: [...territoryKey, 'me'],
    queryFn: () => api('/territory/me', { schema: myTerritorySchema }),
  });

export const useRunLeague = () =>
  useQuery({
    queryKey: [...territoryKey, 'league'],
    queryFn: () => api('/territory/league', { schema: runLeagueBoardSchema }),
  });

export const useGymWar = () =>
  useQuery({
    queryKey: [...territoryKey, 'gyms'],
    queryFn: () => api('/territory/gyms', { schema: gymWarSchema }),
  });

export const useRuns = () =>
  useInfiniteQuery({
    queryKey: [...territoryKey, 'runs'],
    queryFn: ({ pageParam }) => api(pagePath('/runs', 20, pageParam), { schema: runListSchema }),
    ...paging,
    select: ({ pages }) => pages.flatMap((page) => page.items),
  });

/** Borra carreras y territorio, en la API y en el teléfono. */
export const useEraseTerritory = () =>
  useMutation({
    mutationFn: () => api('/territory/me', { method: 'DELETE' }),
    onSuccess: () => {
      const { active, discard } = useRun.getState();
      useRun.setState({ pending: [] });
      // Una carrera en curso no se toca: es de ahora, no del historial.
      if (!active) discard();
      return queryClient.invalidateQueries({ queryKey: territoryKey });
    },
  });

// ─── Textos ─────────────────────────────────────────────────────────────────────

/** "5,2 km". */
export const formatKm = (meters: number): string => `${formatNumber(meters / 1000, 1)} km`;

/** "0,64 km²", o "4.800 m²" si es muy chico para verse en kilómetros. */
export const formatArea = (squareMeters: number): string =>
  squareMeters > 0 && squareMeters < 10_000
    ? `${formatNumber(squareMeters)} m²`
    : `${formatNumber(squareMeters / 1_000_000, 2)} km²`;

export const leagueLabels: Record<RunLeague, { name: string; detail: string }> = {
  spark: { name: 'Brasa', detail: 'Menos de 10 km la semana pasada' },
  flame: { name: 'Llama', detail: 'De 10 a 25 km la semana pasada' },
  furnace: { name: 'Fragua', detail: 'Más de 25 km la semana pasada' },
};

export const zoneResultLabels: Record<ZoneResult, string> = {
  captured: 'Nuevo',
  stolen: 'Robado',
  reinforced: 'Reforzado',
  contested: 'En disputa',
};
