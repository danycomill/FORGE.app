import { useEffect } from 'react';
import { StyleSheet, useWindowDimensions, Vibration, View } from 'react-native';
import Animated, {
  Easing,
  runOnJS,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { endIgnition, useIgnition } from '@/lib/ignite';

import { Sparks } from './sparks';
import { radius } from './theme';
import { makeStyles } from './theme-provider';

const DOT = 80;
/** Lo que tarda en montarse la pantalla nueva detrás del fuego. */
const HOLD = 90;

/** Tapa todo mientras dura el encendido: va una sola vez, en la raíz. */
export function IgniteHost() {
  const current = useIgnition((state) => state.current);
  return current ? <Ignition key={current.id} {...current} /> : null;
}

type IgnitionProps = { x: number; y: number; onCovered: () => void };

function Ignition({ x, y, onCovered }: IgnitionProps) {
  const styles = useStyles();
  const { width, height } = useWindowDimensions();
  const reduced = useReducedMotion();
  // Hasta la esquina más lejana del toque.
  const reach = Math.hypot(Math.max(x, width - x), Math.max(y, height - y));
  const full = (reach * 2) / DOT + 0.5;
  const amber = useSharedValue(0);
  const fire = useSharedValue(0);
  const out = useSharedValue(0);

  useEffect(() => {
    if (reduced) {
      onCovered();
      endIgnition();
      return;
    }
    Vibration.vibrate(18);
    const grow = { duration: 380, easing: Easing.bezier(0.5, 0, 0.15, 1) };
    amber.value = withTiming(1, grow);
    fire.value = withTiming(1, { ...grow, duration: 460 });
    const covered = setTimeout(onCovered, 400);
    const leave = setTimeout(() => {
      out.value = withTiming(
        1,
        { duration: 420, easing: Easing.bezier(0.3, 0, 0.2, 1) },
        (finished) => {
          if (finished) runOnJS(endIgnition)();
        },
      );
    }, 460 + HOLD);
    // Si algo corta la animación, la pantalla nunca queda tapada.
    const safety = setTimeout(endIgnition, 1600);
    return () => [covered, leave, safety].forEach(clearTimeout);
    // Un encendido es de una sola vez: lo que cambie después no lo reinicia.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const amberStyle = useAnimatedStyle(() => ({ transform: [{ scale: amber.value * full }] }));
  const fireStyle = useAnimatedStyle(() => ({ transform: [{ scale: fire.value * full }] }));
  const fade = useAnimatedStyle(() => ({ opacity: 1 - out.value }));
  const center = { left: x - DOT / 2, top: y - DOT / 2 };

  return (
    <View style={StyleSheet.absoluteFill}>
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.clip, fade]}>
        <Animated.View style={[styles.dot, styles.amber, center, amberStyle]} />
        <Animated.View style={[styles.dot, styles.fire, center, fireStyle]} />
      </Animated.View>
      <Sparks strike={1} x={x} y={y} reach={height * 0.4} />
    </View>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  clip: { overflow: 'hidden' },
  dot: { position: 'absolute', width: DOT, height: DOT, borderRadius: radius.pill },
  amber: { backgroundColor: colors.amber },
  fire: { backgroundColor: colors.heat },
}));
