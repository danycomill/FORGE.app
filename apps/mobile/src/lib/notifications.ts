import {
  allNotificationSettingsSchema,
  notificationListSchema,
  unreadNotificationsSchema,
  type AllNotificationSettings,
  type NotificationSettings,
  type UnreadNotifications,
} from '@forge/shared';
import { useInfiniteQuery, useMutation, useQuery } from '@tanstack/react-query';
import { useIsFocused } from 'expo-router';

import { api } from './api';
import { pagePath, paging, queryClient } from './query';

/** La campana de Forja y qué avisos llegan al teléfono (T-25). */

export const notificationsKey = ['notifications'] as const;
const unreadKey = [...notificationsKey, 'unread'] as const;
const settingsKey = ['notification-settings'] as const;

/** Del más nuevo al más viejo. */
export function useNotifications() {
  return useInfiniteQuery({
    queryKey: [...notificationsKey, 'list'],
    queryFn: ({ pageParam }) =>
      api(pagePath('/me/notifications', 30, pageParam), { schema: notificationListSchema }),
    ...paging,
    staleTime: 0,
    subscribed: useIsFocused(),
  });
}

/** Si hay algo sin leer, para el punto de la campana. */
export function useHasUnread(): boolean {
  const { data } = useQuery({
    queryKey: unreadKey,
    queryFn: () => api('/me/notifications/unread', { schema: unreadNotificationsSchema }),
    subscribed: useIsFocused(),
  });
  return (data?.count ?? 0) > 0;
}

/** Apaga el punto de la campana. En la lista abierta lo nuevo sigue marcado hasta la próxima vez. */
export async function markAllRead(): Promise<void> {
  try {
    await api('/me/notifications/read', { method: 'POST' });
    await queryClient.cancelQueries({ queryKey: unreadKey });
    queryClient.setQueryData<UnreadNotifications>(unreadKey, { count: 0 });
  } catch {
    // Quedan sin leer: se marcan la próxima vez que se abra.
  }
}

export function useNotificationSettings() {
  return useQuery({
    queryKey: settingsKey,
    queryFn: () => api('/me/notification-settings', { schema: allNotificationSettingsSchema }),
    subscribed: useIsFocused(),
  });
}

/** Prende o apaga un tipo. Se ve al instante y, si falla, vuelve a como estaba. */
export function useUpdateNotificationSettings() {
  const show = (changes: NotificationSettings) =>
    queryClient.setQueryData<AllNotificationSettings>(
      settingsKey,
      (shown) => shown && { ...shown, ...changes },
    );
  return useMutation({
    scope: { id: 'notification-settings' },
    mutationFn: (changes: NotificationSettings) =>
      api('/me/notification-settings', {
        method: 'PUT',
        body: changes,
        schema: allNotificationSettingsSchema,
      }),
    onMutate: async (changes) => {
      await queryClient.cancelQueries({ queryKey: settingsKey });
      show(changes);
    },
    onError: () => queryClient.invalidateQueries({ queryKey: settingsKey }),
  });
}
