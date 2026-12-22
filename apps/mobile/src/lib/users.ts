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
  workoutListSchema,
  workoutsInYear,
  type UserList,
  type UserProfile,
  type UserStats,
  type WorkoutSummary,
} from '@forge/shared';
import {
  skipToken,
  useInfiniteQuery,
  useMutation,
  useQuery,
  type InfiniteData,
  type Query,
} from '@tanstack/react-query';
import { useIsFocused } from 'expo-router';

import { api } from './api';
import { forgeKey } from './forge';
import { queryClient } from './query';
import { useSession } from './session';

/** Perfiles (T-16): datos, progreso, listas, seguir y editar el propio. */

/** Todo lo de una persona cuelga de acá: invalidarla refresca su perfil entero. */
export const userKey = (userId: string | undefined) => ['users', userId] as const;

export type PeopleList = 'followers' | 'following';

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

function pagePath(path: string, limit: number, cursor: string | null): string {
  return `${path}?limit=${limit}${cursor ? `&cursor=${encodeURIComponent(cursor)}` : ''}`;
}

/** En el perfil se ven 3 de cada lista; "Ver más" trae de a 10. */
const previewLimit = (cursor: string | null) => (cursor ? 10 : 3);

const paging = {
  initialPageParam: null as string | null,
  getNextPageParam: (last: { nextCursor: string | null }) => last.nextCursor,
};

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

/** Seguidores o seguidos, del más reciente al más viejo. */
export function usePeople(userId: string, list: PeopleList) {
  return useInfiniteQuery({
    queryKey: [...userKey(userId), list],
    queryFn: ({ pageParam }) =>
      api(pagePath(`/users/${userId}/${list}`, 30, pageParam), { schema: userListSchema }),
    ...paging,
    subscribed: useIsFocused(),
  });
}

// ─── Seguir ─────────────────────────────────────────────────────────────────────

const isPeopleQuery = ({ queryKey }: Query) =>
  queryKey[0] === 'users' && (queryKey[2] === 'followers' || queryKey[2] === 'following');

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

/**
 * Seguir (`true`) o dejar de seguir (`false`). Se ve al instante; si el pedido falla, vuelve atrás.
 * Varios toques seguidos salen de a uno y en orden: gana el último.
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
      if (!isLast()) return;
      queryClient.setQueryData<UserProfile>(
        userKey(userId),
        (profile) => profile && { ...profile, isFollowing, followersCount },
      );
    },
    onError: (_error, follow) => {
      showFollow(me, userId, !follow);
      void queryClient.invalidateQueries({ queryKey: userKey(userId), exact: true });
    },
    onSettled: () => {
      if (!isLast()) return;
      // Lo que no está en pantalla se vuelve a pedir recién cuando se abra.
      const later = { refetchType: 'none' } as const;
      void queryClient.invalidateQueries({ queryKey: userKey(me), exact: true, ...later });
      void queryClient.invalidateQueries({ predicate: isPeopleQuery, ...later });
      void queryClient.invalidateQueries({ queryKey: ['me', 'friends-training'], ...later });
    },
  });
}

// ─── Mi cuenta ──────────────────────────────────────────────────────────────────

/** Guarda los cambios de Ajustes y refresca donde se ven: el perfil, el "Top X %" y la racha. */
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
