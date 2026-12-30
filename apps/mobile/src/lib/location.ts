import type { Coordinates } from '@forge/shared';
import { requireOptionalNativeModule } from 'expo';
import { Platform } from 'react-native';

/**
 * Ubicación (T-10): solo con la app abierta, para el check-in y para buscar gyms cerca. No se guarda
 * en el teléfono y la API guarda solo la distancia al gym (docs/05-reglas.md §4).
 */

/** Con un error más grande que el radio del check-in, la posición no dice en qué gym estás. */
const MAX_ERROR_M = 100;
const TIMEOUT_MS = 15_000;

/** Una development build anterior a T-10 no trae el módulo: la app sigue, sin ubicación. */
const available = Platform.OS === 'web' || requireOptionalNativeModule('ExpoLocation') !== null;

const timeout = (ms: number) => new Promise<null>((resolve) => setTimeout(() => resolve(null), ms));

/**
 * Dónde está el teléfono, o `null` si no hay permiso, señal o precisión. Nunca falla: sin ubicación
 * se entrena igual. Con `ask` pide el permiso si todavía no se decidió.
 */
export async function currentLocation({
  ask,
  rough = false,
}: {
  ask: boolean;
  /** Alcanza con saber el barrio: sirve adentro de un edificio y llega antes. */
  rough?: boolean;
}): Promise<Coordinates | null> {
  if (!available) return null;
  try {
    const Location = await import('expo-location');
    let permission = await Location.getForegroundPermissionsAsync();
    if (!permission.granted && ask) permission = await Location.requestForegroundPermissionsAsync();
    if (!permission.granted) return null;

    const position = await Promise.race([
      Location.getCurrentPositionAsync({
        accuracy: rough ? Location.Accuracy.Balanced : Location.Accuracy.High,
      }),
      timeout(TIMEOUT_MS),
    ]);
    if (!position || position.mocked) return null;
    const { latitude, longitude, accuracy } = position.coords;
    if (!rough && accuracy !== null && accuracy > MAX_ERROR_M) return null;
    return { lat: latitude, lng: longitude };
  } catch {
    return null;
  }
}

/** Coordenadas de una dirección, con el buscador del teléfono. `null` si no la encuentra. */
export async function locateAddress(address: string): Promise<Coordinates | null> {
  if (!available) return null;
  try {
    const Location = await import('expo-location');
    // En Android el buscador de direcciones también pide el permiso.
    if (Platform.OS === 'android') await Location.requestForegroundPermissionsAsync();
    const [place] = await Location.geocodeAsync(address);
    return place ? { lat: place.latitude, lng: place.longitude } : null;
  } catch {
    return null;
  }
}
