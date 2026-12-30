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
  /** Algo pesado que cae en su lugar: rebota una sola vez. */
  drop: { stiffness: 210, damping: 17, mass: 0.9 },
} as const;

/** Cuánto espera cada elemento de una serie (barras, escalones) respecto del anterior. */
export const STAGGER = 55;

/** Cuánto dura una repetición en el dibujo de un ejercicio, y una vuelta en los que pedalean. */
export const drawing = { rep: 2600, cycle: 950 } as const;

export const timings = {
  /** Aparecer y cambiar de color. */
  enter: { duration: 240, easing: Easing.bezier(0.22, 1, 0.36, 1) },
  exit: { duration: 160, easing: Easing.bezier(0.3, 0, 0.8, 0.15) },
  /** Una cifra que rueda o una barra que crece: arranca con fuerza y se asienta. */
  fill: { duration: 900, easing: Easing.bezier(0.16, 1, 0.3, 1) },
  /** El acero tarda en calentarse. */
  heat: { duration: 1100, easing: Easing.bezier(0.3, 0, 0.2, 1) },
} as const;
