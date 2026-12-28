import {
  CHECKIN_RADIUS_M,
  checkinGym,
  gymSchema,
  gymsResponseSchema,
  myGymResponseSchema,
  type Coordinates,
  type CreateGymRequest,
  type Gym,
  type UserProfile,
} from '@forge/shared';
import { keepPreviousData, useMutation, useQuery } from '@tanstack/react-query';
import { useIsFocused } from 'expo-router';

import { api } from './api';
import { leaderboardsKey } from './leaderboards';
import { currentLocation } from './location';
import { queryClient } from './query';
import { useSession } from './session';
import { suggestionsKey, userKey } from './users';

/** Gyms (T-10): buscar, crear, elegir el mío y saber en cuál estoy. */

/** Con 3 decimales (unos 100 m) alcanza para ordenar y no se manda la posición exacta. */
const nearParam = ({ lat, lng }: Coordinates) => `near=${lat.toFixed(3)},${lng.toFixed(3)}`;

const fetchGyms = (params: string[]) =>
  api(`/gyms?${params.join('&')}`, { schema: gymsResponseSchema });

/** Busca por nombre, dirección o ciudad. Con `near`, primero los más cercanos. */
export function useGyms(query: string, near: Coordinates | null) {
  const params = [
    ...(query ? [`query=${encodeURIComponent(query)}`] : []),
    ...(near ? [nearParam(near)] : []),
  ];
  return useQuery({
    queryKey: ['gyms', 'search', ...params],
    queryFn: () => fetchGyms(params),
    placeholderData: keepPreviousData,
  });
}

/**
 * El gym donde estoy ahora, para "Estás en …". Usa la misma regla que el check-in de la API. No pide
 * el permiso: eso pasa al empezar un entreno o al buscar gyms cerca.
 */
export function useGymHere(myGymId: string | null) {
  return useQuery({
    queryKey: ['gyms', 'here', myGymId],
    queryFn: async () => {
      const location = await currentLocation({ ask: false });
      if (!location) return null;
      const { items } = await fetchGyms([nearParam(location)]);
      return checkinGym(location, items, myGymId, CHECKIN_RADIUS_M);
    },
    staleTime: 60_000,
    subscribed: useIsFocused(),
  });
}

export function useCreateGym() {
  return useMutation({
    mutationFn: (body: CreateGymRequest): Promise<Gym> =>
      api('/gyms', { method: 'POST', body, schema: gymSchema }),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ['gyms'] }),
  });
}

/**
 * Elige mi gym (o ninguno, con `null`) y lo muestra en mi perfil sin esperar otra carga. La ciudad y
 * el país pueden cambiar con él.
 */
export async function saveMyGym(gymId: string | null): Promise<void> {
  const { gym, city, country } = await api('/me/gym', {
    method: 'PUT',
    body: { gymId },
    schema: myGymResponseSchema,
  });
  useSession.setState(({ user }) => ({ user: user && { ...user, gymId, city, country } }));
  const key = userKey(useSession.getState().user?.id);
  queryClient.setQueryData<UserProfile>(
    key,
    (profile) => profile && { ...profile, gym, city, country },
  );
  void queryClient.invalidateQueries({ queryKey: key });
  void queryClient.invalidateQueries({ queryKey: suggestionsKey });
  void queryClient.invalidateQueries({ queryKey: leaderboardsKey });
}
