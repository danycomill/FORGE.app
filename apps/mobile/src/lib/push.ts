import { notificationPath, pushDataSchema } from '@forge/shared';
import * as Notifications from 'expo-notifications';
import { router, type Href } from 'expo-router';
import { useEffect } from 'react';
import { AppState, Linking, Platform } from 'react-native';

import { notificationsKey } from './notifications';
import { savePushToken } from './push-token';
import { queryClient } from './query';
import { useSession } from './session';

/** Avisos push (T-25): registrar el teléfono y abrir la pantalla correcta al tocarlos. */

/** El mismo id que manda la API. */
const CHANNEL_ID = 'avisos';

/** Registra el teléfono si ya hay permiso. No lo pide: eso lo hace `enablePush`. */
async function registerPhone(): Promise<void> {
  const userId = useSession.getState().user?.id;
  if (!userId || (Platform.OS !== 'android' && Platform.OS !== 'ios')) return;
  try {
    if (!(await Notifications.getPermissionsAsync()).granted) return;
    await createChannel();
    const { data } = await Notifications.getExpoPushTokenAsync();
    await savePushToken(userId, data, Platform.OS);
  } catch (error) {
    // Sin señal, o sin Firebase en esta build: la campana funciona igual. Se reintenta al volver.
    console.warn('No se pudo registrar el teléfono para recibir avisos', error);
  }
}

/** Desde Android 13 tiene que existir un canal antes de pedir el permiso. */
async function createChannel(): Promise<void> {
  if (Platform.OS !== 'android') return;
  await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
    name: 'Social y racha',
    importance: Notifications.AndroidImportance.DEFAULT,
  });
}

export const canPush = async (): Promise<boolean> =>
  (await Notifications.getPermissionsAsync()).granted;

/** Pide el permiso. Si ya lo negó, solo se puede cambiar en los ajustes del teléfono. */
export async function enablePush(): Promise<boolean> {
  await createChannel();
  const current = await Notifications.getPermissionsAsync();
  if (!current.granted && !current.canAskAgain) {
    await Linking.openSettings();
    return false;
  }
  const { granted } = current.granted ? current : await Notifications.requestPermissionsAsync();
  if (granted) await registerPhone();
  return granted;
}

export function usePushNotifications(ready: boolean): void {
  const userId = useSession((s) => s.user?.id);

  useEffect(() => {
    if (!ready || !userId) return;
    void registerPhone();
    const active = AppState.addEventListener('change', (state) => {
      if (state === 'active') void registerPhone();
    });
    // Con la app abierta, el punto de la campana se prende en el momento.
    const received = Notifications.addNotificationReceivedListener(({ request }) => {
      if (!pushDataSchema.safeParse(request.content.data).success) return;
      void queryClient.invalidateQueries({ queryKey: notificationsKey });
    });
    return () => {
      active.remove();
      received.remove();
    };
  }, [ready, userId]);

  // También si el toque abrió la app desde cero: espera a que haya sesión.
  const response = Notifications.useLastNotificationResponse();
  useEffect(() => {
    if (!ready || !response) return;
    const { data } = pushDataSchema.safeParse(response.notification.request.content.data);
    if (!data) return;
    Notifications.clearLastNotificationResponse();
    void queryClient.invalidateQueries({ queryKey: notificationsKey });
    router.navigate(notificationPath(data) as Href);
  }, [ready, response]);
}
