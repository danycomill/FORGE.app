import type { PlannedReminder } from '@forge/shared';
import * as Notifications from 'expo-notifications';
import { router, type Href } from 'expo-router';
import { useEffect } from 'react';
import { Platform } from 'react-native';

/** Programa los recordatorios en el sistema: llegan aunque la app esté cerrada y no haya señal. */

const PREFIX = 'forge-recordatorio-';
const CHANNEL_ID = 'recordatorios';

const screens: Record<PlannedReminder['kind'], Href> = {
  workout: '/rutinas',
  meal: '/comida',
  water: '/comida',
  fast: '/comida/ayuno',
};

/** Cambia todo lo programado por esta lista. Las llamadas van en orden. */
let queue: Promise<unknown> = Promise.resolve();
export function scheduleReminders(planned: readonly PlannedReminder[]): Promise<void> {
  const next = queue.then(() => replaceAll(planned));
  queue = next.catch(() => undefined);
  return next;
}

async function replaceAll(planned: readonly PlannedReminder[]): Promise<void> {
  const old = await Notifications.getAllScheduledNotificationsAsync();
  const wanted = new Set(planned.map(({ id }) => PREFIX + id));
  for (const { identifier } of old) {
    if (identifier.startsWith(PREFIX) && !wanted.has(identifier)) {
      await Notifications.cancelScheduledNotificationAsync(identifier);
    }
  }
  if (planned.length === 0) return;
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
      name: 'Recordatorios',
      importance: Notifications.AndroidImportance.DEFAULT,
    });
  }
  for (const { id, kind, title, body, when } of planned) {
    await Notifications.scheduleNotificationAsync({
      identifier: PREFIX + id,
      content: { title, body, data: { reminder: kind } },
      trigger: trigger(when),
    });
  }
}

function trigger(when: PlannedReminder['when']): Notifications.SchedulableNotificationTriggerInput {
  const { SchedulableTriggerInputTypes: types } = Notifications;
  if ('at' in when) return { type: types.DATE, date: when.at, channelId: CHANNEL_ID };
  const { hour, minute } = when;
  return when.every === 'day'
    ? { type: types.DAILY, hour, minute, channelId: CHANNEL_ID }
    : // Para el sistema el domingo es 1.
      { type: types.WEEKLY, weekday: when.day + 1, hour, minute, channelId: CHANNEL_ID };
}

/** Tocar el recordatorio abre lo que recuerda, también si abrió la app desde cero. */
export function useReminderTaps(ready: boolean): void {
  const response = Notifications.useLastNotificationResponse();
  useEffect(() => {
    if (!ready || !response) return;
    const { identifier, content } = response.notification.request;
    if (!identifier.startsWith(PREFIX)) return;
    Notifications.clearLastNotificationResponse();
    const kind = content.data?.reminder;
    if (typeof kind === 'string' && kind in screens) {
      router.navigate(screens[kind as PlannedReminder['kind']]);
    }
  }, [ready, response]);
}
