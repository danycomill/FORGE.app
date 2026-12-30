import {
  commentListSchema,
  commentSchema,
  feedSchema,
  formatAgo,
  formatDuration,
  formatNumber,
  likeResponseSchema,
  postSchema,
  type Comment,
  type FeedScope,
  type LikeResponse,
  type Post,
} from '@forge/shared';
import {
  infiniteQueryOptions,
  useInfiniteQuery,
  useMutation,
  useQuery,
} from '@tanstack/react-query';
import { useIsFocused } from 'expo-router';
import { useState } from 'react';

import { api, ApiRequestError } from './api';
import { lowerFirst } from './labels';
import { uploadPhoto, type Photo } from './photos';
import { pagePath, paging, queryClient } from './query';
import { useSession } from './session';

/** Social (T-19): el feed, los "me gusta" y los comentarios. */

// ─── Feed y posts ───────────────────────────────────────────────────────────────

/** Seguir, publicar o terminar un entreno la invalidan: el feed cambia. */
export const feedKey = ['feed'] as const;

/**
 * Cada post vive una sola vez en memoria. El feed guarda solo el orden; la card y el detalle leen el
 * mismo post: una chispa se ve en los dos y no se pierde si justo se estaba cargando otra página.
 */
const postKey = (postId: string) => ['posts', postId] as const;
const commentsKey = (postId: string) => [...postKey(postId), 'comments'] as const;

// Quedan en memoria hasta cerrar sesión: si no, a los 5 minutos en otra tab el feed empezaría de cero.
const gcTime = Infinity;
queryClient.setQueryDefaults(['posts'], { gcTime });

const isGone = (error: unknown) => error instanceof ApiRequestError && error.status === 404;

/** Hay un "me gusta" o un comentario en camino: lo que se ve es más nuevo que cualquier respuesta. */
const isChanging = (postId: string) => queryClient.isMutating({ mutationKey: postKey(postId) }) > 0;

async function fetchPost(postId: string): Promise<Post> {
  const post = await api(`/posts/${postId}`, { schema: postSchema }).catch((error) => {
    // Lo borraron: que tampoco quede en el feed.
    if (isGone(error)) void queryClient.invalidateQueries({ queryKey: feedKey });
    throw error;
  });
  const shown = queryClient.getQueryData<Post>(postKey(postId));
  if (!shown || !isChanging(postId)) return post;
  const { likedByMe, likesCount, commentsCount } = shown;
  return { ...post, likedByMe, likesCount, commentsCount };
}

/** Guarda un post que llegó con el feed, salvo que acá haya cambiado después de pedirlo. */
function keepPost(post: Post, askedAt: number): void {
  const changedAt = queryClient.getQueryState(postKey(post.id))?.dataUpdatedAt ?? 0;
  if (changedAt > askedAt || isChanging(post.id)) return;
  queryClient.setQueryData(postKey(post.id), post);
}

const feedQuery = (scope: FeedScope) =>
  infiniteQueryOptions({
    queryKey: [...feedKey, scope],
    queryFn: async ({ pageParam }) => {
      const askedAt = Date.now();
      const { items, nextCursor } = await api(pagePath(`/feed?scope=${scope}`, 20, pageParam), {
        schema: feedSchema,
      });
      items.forEach((post) => keepPost(post, askedAt));
      return { ids: items.map(({ id }) => id), nextCursor };
    },
    ...paging,
    gcTime,
  });

/** Posts propios y de quienes sigo, o de la gente de mi gym, del más nuevo al más viejo. */
export const useFeed = (scope: FeedScope) =>
  useInfiniteQuery({ ...feedQuery(scope), subscribed: useIsFocused() });

/** Trae el feed de nuevo, solo la primera página. Si falla, lo que ya estaba cargado sigue ahí. */
export async function refreshFeed(scope: FeedScope): Promise<void> {
  await queryClient.cancelQueries({ queryKey: [...feedKey, scope] });
  await queryClient.infiniteQuery({ ...feedQuery(scope), pages: 1, staleTime: 0 });
}

/** El post de una card del feed. Ya vino con su página, así que no se vuelve a pedir. */
export function useFeedPost(postId: string) {
  return useQuery({
    queryKey: postKey(postId),
    queryFn: () => fetchPost(postId),
    staleTime: Infinity,
  });
}

/** El post del detalle: aparece al instante si estaba en el feed y se refresca al abrirlo. */
export function usePost(postId: string) {
  return useQuery({
    queryKey: postKey(postId),
    queryFn: () => fetchPost(postId),
    staleTime: 0,
    subscribed: useIsFocused(),
  });
}

/** Muestra un cambio propio antes de que responda la API. */
async function changePost(postId: string, change: (post: Post) => Post): Promise<void> {
  // Un refresco que ya estaba en camino pisaría el cambio.
  await queryClient.cancelQueries({ queryKey: postKey(postId), exact: true });
  queryClient.setQueryData<Post>(postKey(postId), (post) => post && change(post));
}

// ─── Fotos (T-18) ────────────────────────────────────────────────────────────────

/** Publicar una foto en Social, con o sin texto. */
export function usePublishPhoto() {
  return useMutation({
    mutationFn: async ({ photo, text }: { photo: Photo; text: string }) =>
      api('/posts', {
        method: 'POST',
        body: { imageUrl: await uploadPhoto('post_image', photo), text },
        schema: postSchema,
      }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: feedKey }),
  });
}

/** Cambiar la foto o el texto de una publicación mía. `photo` en `null` la saca; sin decir nada, queda. */
export function useEditPost(postId: string) {
  return useMutation({
    mutationFn: async ({ photo, text }: { photo?: Photo | null; text: string }) =>
      api(`/posts/${postId}`, {
        method: 'PATCH',
        body: { text, imageUrl: photo && (await uploadPhoto('post_image', photo)) },
        schema: postSchema,
      }),
    onSuccess: (post) => queryClient.setQueryData(postKey(postId), post),
  });
}

/** Borrar una foto que publiqué. */
export function useDeletePost(postId: string) {
  return useMutation({
    mutationFn: async () => {
      try {
        await api(`/posts/${postId}`, { method: 'DELETE' });
      } catch (error) {
        // Ya estaba borrada, por ejemplo desde otro teléfono.
        if (!isGone(error)) throw error;
      }
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: feedKey }),
  });
}

// ─── Me gusta ───────────────────────────────────────────────────────────────────

/** Lo último que confirmó la API de cada post con un "me gusta" en camino. */
const confirmedLikes = new Map<string, LikeResponse>();

/**
 * Dar (`true`) o sacar (`false`) un "me gusta". Se ve al instante. Varios toques seguidos salen de a
 * uno y en orden; al terminar el último queda lo que confirmó la API, también si algo falló.
 */
export function useLike(postId: string) {
  const mutationKey = [...postKey(postId), 'like'];

  return useMutation({
    mutationKey,
    scope: { id: `like-${postId}` },
    mutationFn: (liked: boolean) =>
      api(`/posts/${postId}/like`, {
        method: liked ? 'POST' : 'DELETE',
        schema: likeResponseSchema,
      }),
    onMutate: (liked) => {
      const post = queryClient.getQueryData<Post>(postKey(postId));
      if (post && !confirmedLikes.has(postId)) {
        confirmedLikes.set(postId, { liked: post.likedByMe, likesCount: post.likesCount });
      }
      return changePost(postId, (shown) =>
        shown.likedByMe === liked
          ? shown
          : { ...shown, likedByMe: liked, likesCount: shown.likesCount + (liked ? 1 : -1) },
      );
    },
    onSuccess: (response) => {
      confirmedLikes.set(postId, response);
    },
    onSettled: () => {
      // Con otro toque en camino, esta respuesta ya es vieja.
      if (queryClient.isMutating({ mutationKey }) > 1) return;
      const confirmed = confirmedLikes.get(postId);
      confirmedLikes.delete(postId);
      if (!confirmed) return;
      const { liked, likesCount } = confirmed;
      return changePost(postId, (post) => ({ ...post, likedByMe: liked, likesCount }));
    },
  });
}

// ─── Comentarios ────────────────────────────────────────────────────────────────

/** Un comentario en pantalla. `sending` mientras viaja. */
export type ShownComment = Comment & { sending?: boolean };

let drafts = 0;

/**
 * Comentarios de un post, del más viejo al más nuevo. `send` y `remove` se ven al instante y vuelven
 * atrás si fallan. Los míos recién enviados van al final aunque falten páginas por cargar.
 */
export function useComments(postId: string) {
  const me = useSession((s) => s.user);
  const [sent, setSent] = useState<ShownComment[]>([]);
  const [removed, setRemoved] = useState<string[]>([]);
  const mutationKey = [...postKey(postId), 'comment'];

  const query = useInfiniteQuery({
    queryKey: commentsKey(postId),
    queryFn: ({ pageParam }) =>
      api(pagePath(`/posts/${postId}/comments`, 50, pageParam), { schema: commentListSchema }),
    ...paging,
    // Como el post: se refrescan al abrirlo, así la lista coincide con el contador.
    staleTime: 0,
    subscribed: useIsFocused(),
  });

  const count = (by: number) =>
    changePost(postId, (post) => ({ ...post, commentsCount: post.commentsCount + by }));
  /** El post y los comentarios se piden de nuevo: puede haber otros nuevos. */
  const refresh = () => {
    if (queryClient.isMutating({ mutationKey }) > 1) return;
    void queryClient.invalidateQueries({ queryKey: postKey(postId) });
  };

  const create = useMutation({
    mutationKey,
    scope: { id: `comment-${postId}` },
    mutationFn: async ({ text, photo }: { text: string; photo: Photo | null }) =>
      api(`/posts/${postId}/comments`, {
        method: 'POST',
        body: { text, imageUrl: photo && (await uploadPhoto('comment_image', photo)) },
        schema: commentSchema,
      }),
    onMutate: () => count(1),
    onError: () => count(-1),
    onSettled: refresh,
  });

  const destroy = useMutation({
    mutationKey,
    scope: { id: `comment-${postId}` },
    mutationFn: async (commentId: string) => {
      try {
        await api(`/comments/${commentId}`, { method: 'DELETE' });
      } catch (error) {
        // Ya lo había borrado el dueño del post.
        if (!isGone(error)) throw error;
      }
    },
    onMutate: () => count(-1),
    onError: () => count(1),
    onSettled: refresh,
  });

  const send = async (text: string, photo: Photo | null): Promise<void> => {
    if (!me) return;
    const { id, username, displayName, avatarUrl } = me;
    drafts += 1;
    const draft: ShownComment = {
      id: `draft-${drafts}`,
      postId,
      author: { id, username, displayName, avatarUrl },
      text,
      imageUrl: photo?.uri ?? null,
      createdAt: new Date().toISOString(),
      sending: true,
    };
    setSent((list) => [...list, draft]);
    try {
      const comment = await create.mutateAsync({ text, photo });
      setSent((list) => list.map((item) => (item.id === draft.id ? comment : item)));
    } catch (error) {
      setSent((list) => list.filter((item) => item.id !== draft.id));
      throw error;
    }
  };

  const remove = async (commentId: string): Promise<void> => {
    setRemoved((ids) => [...ids, commentId]);
    try {
      await destroy.mutateAsync(commentId);
    } catch (error) {
      setRemoved((ids) => ids.filter((id) => id !== commentId));
      throw error;
    }
  };

  const loaded = query.data?.pages.flatMap((page) => page.items) ?? [];
  const known = new Set(loaded.map(({ id }) => id));
  const comments: ShownComment[] = [...loaded, ...sent.filter(({ id }) => !known.has(id))].filter(
    ({ id }) => !removed.includes(id),
  );

  return { ...query, comments, send, remove };
}

// ─── Textos ─────────────────────────────────────────────────────────────────────

const typeLabels: Record<Post['type'], string> = {
  workout: 'Entreno',
  routine: 'Rutina',
  record: 'Récord',
  duel: 'Duelo',
  photo: 'Foto',
};

/** "Entreno · hace 2 h · Iron Club Palermo". */
export const postDetail = (post: Post, now: number): string =>
  [
    typeLabels[post.type],
    lowerFirst(formatAgo(new Date(post.createdAt), new Date(now))),
    post.workout?.gymName,
  ]
    .filter(Boolean)
    .join(' · ');

/** Los números de un entreno. Los que quedaron en cero (sin peso, o un minuto) no van. */
export const workoutStats = ({
  volumeKg,
  durationSec,
  setsCount,
}: NonNullable<Post['workout']>) => [
  ...(volumeKg > 0 ? [{ value: formatNumber(Math.round(volumeKg)), label: 'kg' }] : []),
  ...((durationSec ?? 0) >= 60
    ? [{ value: formatDuration(durationSec ?? 0), label: 'duración' }]
    : []),
  { value: formatNumber(setsCount), label: setsCount === 1 ? 'serie' : 'series' },
];

/** "Sofi ganó el duelo" o "Duelo empatado". */
export const duelTitle = ({ winner }: NonNullable<Post['duel']>): string =>
  winner ? `${winner.displayName} ganó el duelo` : 'Duelo empatado';
