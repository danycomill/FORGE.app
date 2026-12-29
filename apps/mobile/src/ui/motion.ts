import { Easing } from 'react-native-reanimated';

/**
 * Movimiento (docs/16 §7). Resortes sin rebote visible, que se pueden interrumpir a mitad de camino,
 * y salidas más rápidas que las entradas. Reanimated ya respeta "Reducir movimiento": con eso
 * activado, todo llega a su lugar sin recorrido.
 */
export const springs = {
  /** Responder al dedo. */
  press: { stiffness: 620, damping: 36, mass: 0.7 },
  /** Mover algo de lugar: la opción de un selector, una hoja. */
  move: { stiffness: 340, damping: 34, mass: 0.9 },
  /** Un ✓ o un récord: apenas pasa de largo. */
  pop: { stiffness: 520, damping: 20, mass: 0.6 },
} as const;

export const timings = {
  /** Aparecer y cambiar de color. */
  enter: { duration: 240, easing: Easing.bezier(0.22, 1, 0.36, 1) },
  exit: { duration: 160, easing: Easing.bezier(0.3, 0, 0.8, 0.15) },
  /** El acero tarda en calentarse. */
  heat: { duration: 1100, easing: Easing.bezier(0.3, 0, 0.2, 1) },
} as const;
