import { requireOptionalNativeModule } from 'expo';
import type { LocationObject, LocationSubscription } from 'expo-location';
import type * as ExpoNotifications from 'expo-notifications';
import type * as ExpoTaskManager from 'expo-task-manager';
import { Platform, Vibration } from 'react-native';

import { ApiRequestError } from './api';
import { addPosition, setTrackingListener, useRun } from './run';

/**
 * GPS de una carrera (T-29). En el teléfono sigue con la pantalla apagada: Android muestra una
 * notificación fija mientras graba, y por eso no hace falta el permiso de ubicación "todo el tiempo".
 */

const TASK = 'forge-carrera';
const LOST_ID = 'forge-gps';
const CHANNEL_ID = 'carrera';
/** Sin posiciones por este tiempo, avisa. */
const LOST_AFTER_S = 25;
const MOVE_ALERT_EVERY_MS = 8000;

const isWeb = Platform.OS === 'web';
/** Una development build anterior a T-29 no trae el módulo. */
const available = isWeb || requireOptionalNativeModule('ExpoTaskManager') !== null;

const addLocations = (locations: LocationObject[]) => {
  for (const { coords, timestamp, mocked } of locations) {
    addPosition({
      lat: coords.latitude,
      lng: coords.longitude,
      accuracyM: coords.accuracy,
      at: timestamp,
      mocked: mocked === true,
    });
  }
};

if (available && !isWeb) {
  // Tiene que quedar definida al cargar la app, no al abrir una pantalla.
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const TaskManager = require('expo-task-manager') as typeof ExpoTaskManager;
  TaskManager.defineTask<{ locations: LocationObject[] }>(TASK, ({ data, error }) => {
    if (!error) addLocations(data.locations);
    return Promise.resolve();
  });
}

const failure = (code: string, message: string) => new ApiRequestError(0, code, message);

let watching: LocationSubscription | null = null;

/** Prender y apagar van en orden: "Pausar" y "Seguir" muy rápido no pueden dejar el GPS apagado. */
let queue: Promise<unknown> = Promise.resolve();
function inOrder(action: () => Promise<void>): Promise<void> {
  const next = queue.then(action);
  queue = next.catch(() => undefined);
  return next;
}

/** Pide el permiso y empieza a grabar. Falla con un mensaje para mostrar. */
export const startTracking = () => inOrder(start);
export const stopTracking = () => inOrder(stop);

async function start(): Promise<void> {
  if (!available) throw failure('RUN_UNAVAILABLE', 'Actualiza la app para poder correr.');
  const Location = await import('expo-location');
  const permission = await Location.requestForegroundPermissionsAsync();
  if (!permission.granted) {
    throw failure(
      'LOCATION_DENIED',
      'Para grabar la carrera necesitamos tu ubicación. Actívala en los ajustes del teléfono.',
    );
  }
  if (permission.android?.accuracy === 'coarse') {
    throw failure(
      'LOCATION_COARSE',
      'Activa la ubicación precisa para FORGE: con la aproximada no se puede medir una carrera.',
    );
  }
  if (!(await Location.hasServicesEnabledAsync())) {
    throw failure('LOCATION_OFF', 'Enciende la ubicación del teléfono para empezar.');
  }
  const options = {
    accuracy: Location.Accuracy.BestForNavigation,
    timeInterval: 3000,
    // También parado: así se nota si el GPS se pierde.
    distanceInterval: 0,
  };
  if (isWeb) {
    watching ??= await Location.watchPositionAsync(options, (position) => addLocations([position]));
    return;
  }
  await askNotifications();
  if (await Location.hasStartedLocationUpdatesAsync(TASK)) return;
  await Location.startLocationUpdatesAsync(TASK, {
    ...options,
    activityType: Location.ActivityType.Fitness,
    pausesUpdatesAutomatically: false,
    showsBackgroundLocationIndicator: true,
    foregroundService: {
      notificationTitle: 'Estás corriendo',
      notificationBody: 'FORGE graba tu carrera. Toca para volver.',
      notificationColor: '#FF4D1A',
      killServiceOnDestroy: false,
    },
  });
}

async function stop(): Promise<void> {
  watching?.remove();
  watching = null;
  if (isWeb || !available) return;
  try {
    await cancelLostAlert();
    const Location = await import('expo-location');
    if (await Location.hasStartedLocationUpdatesAsync(TASK)) {
      await Location.stopLocationUpdatesAsync(TASK);
    }
  } catch (error) {
    console.warn('No se pudo apagar el GPS', error);
  }
}

async function isTracking(): Promise<boolean> {
  if (isWeb) return watching !== null;
  if (!available) return false;
  const Location = await import('expo-location');
  return Location.hasStartedLocationUpdatesAsync(TASK);
}

/**
 * Al abrir la app con una carrera a medias. Si el sistema apagó el GPS, la deja en pausa en el último
 * punto: el tiempo con la app cerrada no cuenta. Si sigue grabando, no toca nada.
 */
export async function recoverRun(): Promise<void> {
  const { active, pause } = useRun.getState();
  const tracking = await isTracking().catch(() => false);
  if (!active) {
    if (tracking) await stopTracking();
    return;
  }
  if (active.runningSince !== null && !tracking) pause(active.lastFixAt ?? active.runningSince);
}

// ─── Se perdió el GPS ───────────────────────────────────────────────────────────

/**
 * Con la app dormida nadie puede mirar el reloj: cada posición atrasa un aviso ya programado. Si dejan
 * de llegar, el sistema lo muestra solo y el teléfono vibra.
 */
const loadNotifications = (): Promise<typeof ExpoNotifications> => import('expo-notifications');

let alertMovedAt = 0;

async function askNotifications(): Promise<void> {
  try {
    const Notifications = await loadNotifications();
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
        name: 'Señal de GPS',
        importance: Notifications.AndroidImportance.HIGH,
        vibrationPattern: [0, 500, 200, 500, 200, 500],
      });
    }
    const current = await Notifications.getPermissionsAsync();
    if (!current.granted && current.canAskAgain) await Notifications.requestPermissionsAsync();
  } catch {
    // Sin avisos se corre igual: la pantalla también dice si falta señal.
  }
}

async function delayLostAlert(): Promise<void> {
  if (isWeb || Date.now() - alertMovedAt < MOVE_ALERT_EVERY_MS) return;
  alertMovedAt = Date.now();
  try {
    const Notifications = await loadNotifications();
    await Notifications.scheduleNotificationAsync({
      identifier: LOST_ID,
      content: {
        title: 'Se perdió la señal de GPS',
        body: 'Tu carrera sigue guardada. Busca un lugar más abierto.',
        sound: true,
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: Date.now() + LOST_AFTER_S * 1000,
        channelId: CHANNEL_ID,
        delivery: 'alarmClock',
      },
    });
    // Se pausó o terminó mientras se programaba.
    if (useRun.getState().active?.runningSince == null) await cancelLostAlert();
  } catch {
    // Igual que arriba.
  }
}

async function cancelLostAlert(): Promise<void> {
  alertMovedAt = 0;
  const Notifications = await loadNotifications();
  await Notifications.cancelScheduledNotificationAsync(LOST_ID);
  await Notifications.dismissNotificationAsync(LOST_ID);
}

setTrackingListener({
  onFix: () => void delayLostAlert(),
  onPause: () => {
    if (!isWeb) void cancelLostAlert().catch(() => undefined);
  },
});

/** Con la pantalla abierta vibra también sin permiso de notificaciones. */
export const vibrateLost = () => Vibration.vibrate([0, 500, 200, 500]);
