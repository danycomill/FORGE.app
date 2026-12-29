import { useIsFocused } from 'expo-router';
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

import { radius } from './theme';
import { makeStyles } from './theme-provider';

/** Brasas que suben de la pieza. Cada una con su ritmo: nunca salen dos iguales seguidas. */
const EMBERS = Array.from({ length: 16 }, (_, index) => ({
  x: ((index * 61) % 100) / 100,
  sway: (((index * 37) % 21) - 10) * 2.6,
  size: 2 + ((index * 7) % 4) * 0.8,
  duration: 3200 + ((index * 733) % 2600),
  delay: (index * 419) % 4200,
  hot: index % 3 === 0,
}));

type EmbersProps = {
  /** 0 a 1: con la pieza fría no salen; fundida, salen todas. */
  heat: number;
  height: number;
};

/** Llena a su contenedor. Se apaga sola cuando la pantalla no se ve. */
export function Embers({ heat, height }: EmbersProps) {
  const reduced = useReducedMotion();
  const focused = useIsFocused();
  const count = heat <= 0 ? 0 : Math.max(4, Math.round(heat * EMBERS.length));
  if (reduced || !focused) return null;
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {EMBERS.slice(0, count).map((ember, index) => (
        <Ember key={index} {...ember} rise={height} />
      ))}
    </View>
  );
}

function Ember({
  x,
  sway,
  size,
  duration,
  delay,
  hot,
  rise,
}: (typeof EMBERS)[number] & { rise: number }) {
  const styles = useStyles();
  const t = useSharedValue(0);
  useEffect(() => {
    t.value = withDelay(
      delay,
      withRepeat(withTiming(1, { duration, easing: Easing.out(Easing.quad) }), -1),
    );
  }, [t, delay, duration]);

  const style = useAnimatedStyle(() => {
    const p = t.value;
    return {
      opacity: p === 0 ? 0 : Math.min(1, p * 8) * (1 - p) * 0.95,
      transform: [
        { translateY: -p * rise },
        { translateX: Math.sin(p * 7 + x * 6) * sway },
        { scale: 1 - p * 0.6 },
      ],
    };
  });
  return (
    <Animated.View
      style={[
        styles.ember,
        hot && styles.hot,
        { left: `${x * 100}%`, width: size, height: size },
        style,
      ]}
    />
  );
}

const useStyles = makeStyles(({ colors }) => ({
  ember: {
    position: 'absolute',
    bottom: 0,
    borderRadius: radius.pill,
    backgroundColor: colors.heat,
  },
  hot: { backgroundColor: colors.amber },
}));
