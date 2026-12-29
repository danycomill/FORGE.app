import {
  followResponseSchema,
  formatDuration,
  formatKg,
  formatNumber,
  formatPastDay,
  routineListSchema,
  userListSchema,
  userProfileSchema,
  userStatsSchema,
  workoutSchema,
  workoutListSchema,
  workoutsInYear,
  muscleSets,
  type Exercise,
  type MuscleSets,
  type UserList,
  type UserProfile,
  type UserStats,
  type WorkoutSummary,
} from '@forge/shared';
import {
  keepPreviousData,
  skipToken,
  useInfiniteQuery,
  useMutation,
  useQueries,
  useQuery,
  type InfiniteData,
  type Query,
} from '@tanstack/react-query';
import { useIsFocused } from 'expo-router';

import { api } from './api';
import { feedKey } from './feed';
import { forgeKey } from './forge';
import { leaderboardsKey } from './leaderboards';
import { pagePath, paging, queryClient } from './query';
import { useSession } from './session';

/** Personas (T-16, T-19): perfiles, listas, búsqueda, seguir y editar el propio. */

/** Todo lo de una persona cuelga de acá: invalidarla refresca su perfil entero. */
export const userKey = (userId: string | undefined) => ['users', userId] as const;

export type FollowList = 'followers' | 'following';

/** Perfil público de una persona (T-17): datos, gym y contadores. Sin id todavía, no pide nada. */
export function useUserProfile(userId: string | undefined) {
  return useQuery({
    queryKey: userKey(userId),
    queryFn: userId ? () => api(`/users/${userId}`, { schema: userProfileSchema }) : skipToken,
    subscribed: useIsFocused(),
  });
}

/** Racha, nivel, calendario y récords (T-14). */
export function useUserStats(userId: string | undefined) {
  return useQuery({
    queryKey: [...userKey(userId), 'stats'],
    queryFn: userId ? () => api(`/users/${userId}/stats`, { schema: userStatsSchema }) : skipToken,
    subscribed: useIsFocused(),
  });
}

/** En el perfil se ven 3 de cada lista; "Ver más" trae de a 10. */
const previewLimit = (cursor: string | null) => (cursor ? 10 : 3);

/** Sus rutinas publicadas, de la más nueva a la más vieja. */
export function useUserRoutines(userId: string) {
  return useInfiniteQuery({
    queryKey: [...userKey(userId), 'routines'],
    queryFn: ({ pageParam }) =>
      api(pagePath(`/users/${userId}/routines`, previewLimit(pageParam), pageParam), {
        schema: routineListSchema,
      }),
    ...paging,
    subscribed: useIsFocused(),
  });
}

/** Sus entrenos terminados, del más nuevo al más viejo. */
export function useUserWorkouts(userId: string) {
  return useInfiniteQuery({
    queryKey: [...userKey(userId), 'workouts'],
    queryFn: ({ pageParam }) =>
      api(pagePath(`/users/${userId}/workouts`, previewLimit(pageParam), pageParam), {
        schema: workoutListSchema,
      }),
    ...paging,
    subscribed: useIsFocused(),
  });
}

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

export type MuscleWeek = {
  sets: MuscleSets;
  /** Los ejercicios con más series primero. */
  exercises: Exercise[];
};

/**
 * Series por músculo y ejercicios de los últimos 7 días, sumando sus entrenos terminados. `null` mientras falta
 * alguno: a medias diría algo que no es.
 */
export function useWeekMuscles(userId: string | undefined): MuscleWeek | null {
  const subscribed = useIsFocused();
  const recent = useQuery({
    queryKey: [...userKey(userId), 'week-workouts'],
    queryFn: userId
      ? () => api(pagePath(`/users/${userId}/workouts`, 20, null), { schema: workoutListSchema })
      : skipToken,
    select: ({ items }) => {
      const since = Date.now() - WEEK_MS;
      return items.filter(({ startedAt }) => Date.parse(startedAt) >= since).map(({ id }) => id);
    },
    subscribed,
  });
  return useQueries({
    queries: (recent.data ?? []).map((id) => ({
      queryKey: ['workouts', id, 'detail'],
      queryFn: () => api(`/workouts/${id}`, { schema: workoutSchema }),
      // Un entreno terminado ya no cambia.
      staleTime: Infinity,
      subscribed,
    })),
    combine: (results) => {
      const workouts = results.flatMap(({ data }) => (data ? [data] : []));
      if (!recent.data || workouts.length < results.length) return null;
      const done = workouts.flatMap(({ sets }) => sets);
      const count = (id: string) => done.filter(({ exerciseId }) => exerciseId === id).length;
      const exercises = new Map(workouts.flatMap((each) => each.exercises.map((e) => [e.id, e])));
      return {
        sets: muscleSets(workouts),
        exercises: [...exercises.values()].sort((a, b) => count(b.id) - count(a.id)),
      };
    },
  });
}

/** Seguidores o seguidos, del más reciente al más viejo. */
export function usePeople(userId: string, list: FollowList) {
  return useInfiniteQuery({
    queryKey: [...userKey(userId), list],
    queryFn: ({ pageParam }) =>
      api(pagePath(`/users/${userId}/${list}`, 30, pageParam), { schema: userListSchema }),
    ...paging,
    subscribed: useIsFocused(),
  });
}

/** Personas por usuario, nombre o gym. Mientras llega lo nuevo quedan los resultados anteriores. */
export function useSearchPeople(text: string) {
  const query = text.trim();
  return useInfiniteQuery({
    queryKey: ['users', 'search', query.toLowerCase()],
    queryFn: query
      ? ({ pageParam }) =>
          api(pagePath(`/users/search?q=${encodeURIComponent(query)}`, 20, pageParam), {
            schema: userListSchema,
          })
      : skipToken,
    ...paging,
    placeholderData: keepPreviousData,
    subscribed: useIsFocused(),
  });
}

/** Cambiar de gym la invalida. */
export const suggestionsKey = ['users', 'suggestions'] as const;

/** Gente de mi gym que todavía no sigo: una sola página. */
export function useSuggestions() {
  return useInfiniteQuery({
    queryKey: suggestionsKey,
    queryFn: () => api('/users/suggestions', { schema: userListSchema }),
    ...paging,
    subscribed: useIsFocused(),
  });
}

// ─── Seguir ─────────────────────────────────────────────────────────────────────

/** Listas de personas: búsquedas, sugerencias, seguidores y seguidos. */
const isPeopleQuery = ({ queryKey: [scope, id, list] }: Query) =>
  scope === 'users' &&
  (id === 'search' || id === 'suggestions' || list === 'followers' || list === 'following');

/** Si la sigo, según lo último que se cargó: su perfil o cualquier lista donde aparezca. */
function followsNow(userId: string): boolean | undefined {
  const profile = queryClient.getQueryData<UserProfile>(userKey(userId));
  if (profile) return profile.isFollowing;
  return queryClient
    .getQueriesData<InfiniteData<UserList>>({ predicate: isPeopleQuery })
    .flatMap(([, data]) => data?.pages ?? [])
    .flatMap((page) => page.items)
    .find((person) => person.id === userId)?.isFollowing;
}

/**
 * Muestra el cambio en todo lo que está en memoria: el perfil de esa persona, el contador de quien
 * la sigue y las listas. Repetirlo no mueve los contadores.
 */
function showFollow(me: string | undefined, userId: string, follow: boolean): void {
  const by = follow ? 1 : -1;
  const mine = followsNow(userId) === follow ? 0 : by;

  queryClient.setQueryData<UserProfile>(userKey(userId), (profile) =>
    !profile || profile.isFollowing === follow
      ? profile
      : { ...profile, isFollowing: follow, followersCount: profile.followersCount + by },
  );
  queryClient.setQueryData<UserProfile>(
    userKey(me),
    (profile) => profile && { ...profile, followingCount: profile.followingCount + mine },
  );
  queryClient.setQueriesData<InfiniteData<UserList>>(
    { predicate: isPeopleQuery },
    (data) =>
      data && {
        ...data,
        pages: data.pages.map((page) => ({
          ...page,
          items: page.items.map((person) =>
            person.id === userId ? { ...person, isFollowing: follow } : person,
          ),
        })),
      },
  );
}

/** Lo último que confirmó la API de cada persona con un "Seguir" en camino. */
const confirmedFollows = new Map<string, boolean>();

/**
 * Seguir (`true`) o dejar de seguir (`false`). Se ve al instante. Varios toques seguidos salen de a
 * uno y en orden; si el último falla, queda lo que confirmó la API.
 */
export function useFollow(userId: string) {
  const me = useSession((s) => s.user?.id);
  const mutationKey = ['follow', userId];
  // Con otro toque en camino, esta respuesta ya es vieja.
  const isLast = () => queryClient.isMutating({ mutationKey }) <= 1;

  return useMutation({
    mutationKey,
    scope: { id: `follow-${userId}` },
    mutationFn: (follow: boolean) =>
      api(`/users/${userId}/follow`, {
        method: follow ? 'POST' : 'DELETE',
        schema: followResponseSchema,
      }),
    onMutate: async (follow) => {
      if (!confirmedFollows.has(userId)) {
        confirmedFollows.set(userId, followsNow(userId) ?? !follow);
      }
      // Un refresco que ya estaba en camino pisaría el cambio. Sin datos todavía, que siga cargando.
      await queryClient.cancelQueries({
        predicate: (query) =>
          query.state.data !== undefined &&
          (isPeopleQuery(query) ||
            (query.queryKey.length === 2 &&
              query.queryKey[0] === 'users' &&
              (query.queryKey[1] === userId || query.queryKey[1] === me))),
      });
      showFollow(me, userId, follow);
    },
    onSuccess: ({ isFollowing, followersCount }) => {
      confirmedFollows.set(userId, isFollowing);
      if (!isLast()) return;
      queryClient.setQueryData<UserProfile>(
        userKey(userId),
        (profile) => profile && { ...profile, isFollowing, followersCount },
      );
    },
    onError: (_error, follow) => {
      if (!isLast()) return;
      showFollow(me, userId, confirmedFollows.get(userId) ?? !follow);
      void queryClient.invalidateQueries({ queryKey: userKey(userId), exact: true });
    },
    onSettled: () => {
      if (!isLast()) return;
      confirmedFollows.delete(userId);
      void queryClient.invalidateQueries({ queryKey: feedKey });
      // Lo que no está en pantalla se vuelve a pedir recién cuando se abra.
      const later = { refetchType: 'none' } as const;
      void queryClient.invalidateQueries({ queryKey: userKey(me), exact: true, ...later });
      void queryClient.invalidateQueries({ predicate: isPeopleQuery, ...later });
      void queryClient.invalidateQueries({ queryKey: ['me', 'friends-training'], ...later });
      void queryClient.invalidateQueries({ queryKey: leaderboardsKey, ...later });
    },
  });
}

// ─── Mi cuenta ──────────────────────────────────────────────────────────────────

/** Guarda los cambios de Ajustes y refresca donde se ven: perfil, racha, publicaciones y rankings. */
export function useUpdateMe() {
  const updateMe = useSession((s) => s.updateMe);
  return useMutation({
    mutationFn: updateMe,
    scope: { id: 'update-me' },
    onSuccess: () => {
      const { user } = useSession.getState();
      if (!user) return;
      const { displayName, bio, avatarUrl, city, country } = user;
      queryClient.setQueryData<UserProfile>(
        userKey(user.id),
        (profile) => profile && { ...profile, displayName, bio, avatarUrl, city, country },
      );
      void queryClient.invalidateQueries({ queryKey: userKey(user.id) });
      void queryClient.invalidateQueries({ queryKey: forgeKey });
      void queryClient.invalidateQueries({ queryKey: feedKey });
      void queryClient.invalidateQueries({ queryKey: leaderboardsKey });
    },
  });
}

// ─── Textos ─────────────────────────────────────────────────────────────────────

/** "@dani · Iron Club Palermo". */
export const personDetail = (username: string, gymName: string | null | undefined): string =>
  gymName ? `@${username} · ${gymName}` : `@${username}`;

/** "312 entrenos en 2026". */
export function yearLabel({ calendar, today }: UserStats): string {
  const count = workoutsInYear(calendar, today);
  return `${formatNumber(count)} ${count === 1 ? 'entreno' : 'entrenos'} en ${today.slice(0, 4)}`;
}

/** Lo que muestra la fila de un entreno: "Ayer · 48 min · 14 series", "8.420 kg" y "2 récords". */
export function workoutLabels(workout: WorkoutSummary, now: Date) {
  const { startedAt, durationSec, volumeKg, setsCount, prCount } = workout;
  const series = `${setsCount} ${setsCount === 1 ? 'serie' : 'series'}`;
  const detail = [formatPastDay(new Date(startedAt), now), formatDuration(durationSec ?? 0)];
  // Sin kilos (solo peso corporal), a la derecha van las series.
  if (volumeKg > 0) detail.push(series);
  return {
    detail: detail.join(' · '),
    value: volumeKg > 0 ? formatKg(Math.round(volumeKg)) : series,
    records: prCount > 0 ? `${prCount} ${prCount === 1 ? 'récord' : 'récords'}` : undefined,
  };
}
