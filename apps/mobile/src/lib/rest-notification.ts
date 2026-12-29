import * as Notifications from 'expo-notifications';
import { router } from 'expo-router';
import { useEffect } from 'react';
import { Platform } from 'react-native';
import { createMMKV } from 'react-native-mmkv';

import { ask } from './dialog';
import { nextSetLabel, useWorkout } from './workout';

/**
 * Aviso del fin del descanso con la app en segundo plano o el teléfono bloqueado (T-11). Es una
 * notificación local: se programa al empezar el descanso y la dispara el sistema, así llega aunque
 * la app esté cerrada. Con la pantalla del entreno abierta no se muestra: ahí vibra la app.
 */

/** Id fijo: programar otra vez reemplaza a la anterior. */
const REST_ID = 'forge-rest';
const CHANNEL_ID = 'descanso';

/** Qué permisos ya se pidieron, para no insistir en cada serie. */
const storage = createMMKV({ id: 'forge-rest' });
const ASKED_NOTIFICATIONS = 'asked-notifications';
const ASKED_EXACT_ALARMS = 'asked-exact-alarms';

let workoutScreenOpen = false;

/** La pantalla del entreno avisa cuando está abierta: su barra de descanso ya vibra. */
export function setWorkoutScreenOpen(open: boolean): void {
  workoutScreenOpen = open;
}

Notifications.setNotificationHandler({
  handleNotification: (notification) => {
    const show = !(workoutScreenOpen && notification.request.identifier === REST_ID);
    return Promise.resolve({
      shouldShowBanner: show,
      shouldShowList: show,
      shouldPlaySound: show,
      shouldSetBadge: false,
    });
  },
});

/** Programa, mueve o cancela el aviso según el descanso en curso. */
export function useRestNotification(ready: boolean): void {
  const endsAt = useWorkout((s) =>
    s.outbox.finish || s.outbox.discard ? null : (s.active?.rest?.endsAt ?? null),
  );
  const next = useWorkout((s) => (s.active ? nextSetLabel(s.active, s.catalog) : null));

  useEffect(() => {
    void syncRestNotification(endsAt, next);
  }, [endsAt, next]);

  // Tocar el aviso vuelve al entreno, también si abrió la app desde cero.
  const response = Notifications.useLastNotificationResponse();
  useEffect(() => {
    if (!ready || response?.notification.request.identifier !== REST_ID) return;
    Notifications.clearLastNotificationResponse();
    if (useWorkout.getState().active) router.navigate('/entreno');
  }, [ready, response]);
}

/** Sube con cada llamada: si mientras se piden permisos cambia el descanso, gana la última. */
let turn = 0;

async function syncRestNotification(endsAt: string | null, next: string | null): Promise<void> {
  turn += 1;
  const mine = turn;
  try {
    if (!endsAt || Date.parse(endsAt) <= Date.now()) {
      await Notifications.cancelScheduledNotificationAsync(REST_ID);
      await Notifications.dismissNotificationAsync(REST_ID);
      return;
    }
    if (!(await canNotify()) || mine !== turn || Date.parse(endsAt) <= Date.now()) return;
    await Notifications.scheduleNotificationAsync({
      identifier: REST_ID,
      content: {
        title: 'Descanso terminado',
        body: next ? `Sigue: ${next}` : 'Vuelve a tu entreno.',
        sound: true,
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: Date.parse(endsAt),
        channelId: CHANNEL_ID,
        // El sistema no la atrasa por ahorro de batería (si hay permiso de alarmas exactas).
        delivery: 'alarmClock',
      },
    });
    await offerExactAlarms();
  } catch (error) {
    // El descanso funciona igual dentro de la app: que falle el aviso no puede cortar el entreno.
    console.warn('No se pudo programar el aviso del descanso', error);
  }
}

/** Permiso de notificaciones. Se pide una sola vez, en el primer descanso. */
async function canNotify(): Promise<boolean> {
  if (Platform.OS === 'android') {
    // Desde Android 13 tiene que existir un canal antes de pedir el permiso.
    await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
      name: 'Fin del descanso',
      importance: Notifications.AndroidImportance.HIGH,
      vibrationPattern: [0, 350, 150, 350],
    });
  }
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  if (!current.canAskAgain || storage.getBoolean(ASKED_NOTIFICATIONS)) return false;
  storage.set(ASKED_NOTIFICATIONS, true);
  return (await Notifications.requestPermissionsAsync()).granted;
}

/**
 * Desde Android 14 las alarmas exactas se activan a mano en los ajustes del sistema, y sin ellas el
 * aviso puede llegar un minuto tarde. Se ofrece una sola vez.
 */
async function offerExactAlarms(): Promise<void> {
  if (Platform.OS !== 'android' || storage.getBoolean(ASKED_EXACT_ALARMS)) return;
  const { granted, canAskAgain } = await Notifications.getExactAlarmPermissionsAsync();
  if (granted || !canAskAgain) return;
  storage.set(ASKED_EXACT_ALARMS, true);
  ask(
    '¿Te avisamos justo a tiempo?',
    'Para que el aviso del descanso no llegue tarde con el teléfono bloqueado, activa "Alarmas y recordatorios" para FORGE.',
    [
      { text: 'Ahora no', style: 'cancel' },
      { text: 'Activar', onPress: () => void enableExactAlarms() },
    ],
  );
}

async function enableExactAlarms(): Promise<void> {
  const { granted } = await Notifications.requestExactAlarmPermissionsAsync();
  if (!granted) return;
  // El descanso en curso se había programado sin exactitud: se programa de nuevo.
  const { active, catalog } = useWorkout.getState();
  if (active?.rest) {
    await syncRestNotification(active.rest.endsAt, nextSetLabel(active, catalog));
  }
}
