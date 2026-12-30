import { formatNumber } from '@forge/shared';
import { Hammer } from 'lucide-react-native';
import { useEffect, useRef } from 'react';
import { Vibration, View } from 'react-native';
import Animated, {
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSequence,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';

import { Text } from './text';
import { iconSize, radius, size, space } from './theme';
import { makeStyles, useTheme } from './theme-provider';
import { Touch } from './touch';

/**
 * Las chispas (T-19): lo que en otras apps es un "me gusta". El martillo golpea y saltan chispas,
 * como en la fragua.
 */

const STRIKE_MS = 520;
/** Hacia dónde sale cada chispa, en grados desde la derecha, y qué tan larga es. */
const SPARKS = [
  { angle: -78, length: 0.2 },
  { angle: -40, length: 0.28 },
  { angle: 0, length: 0.22 },
  { angle: 38, length: 0.28 },
  { angle: 74, length: 0.18 },
] as const;

/** Un golpe va de 0 a 1: el martillo se levanta, pega a mitad de camino y vuelve. */
function strike(progress: SharedValue<number>): void {
  progress.value = 0;
  progress.value = withTiming(1, { duration: STRIKE_MS });
}

type SparkMarkProps = {
  size: number;
  /** Con mi chispa: encendido, y las chispas quedan a la vista. */
  lit: boolean;
  progress: SharedValue<number>;
  strokeWidth?: number;
};

/** El martillo con sus chispas. */
function SparkMark({ size, lit, progress, strokeWidth }: SparkMarkProps) {
  const { colors } = useTheme();
  const hammer = useAnimatedStyle(() => ({
    transform: [
      { rotate: `${interpolate(progress.value, [0, 0.35, 0.5, 0.6, 1], [0, -38, 20, 14, 0])}deg` },
    ],
  }));
  return (
    <View style={{ width: size, height: size }}>
      {SPARKS.map((spark) => (
        <Spark key={spark.angle} {...spark} size={size} lit={lit} progress={progress} />
      ))}
      {/* Gira desde la punta del mango, abajo a la izquierda. */}
      <Animated.View style={[{ transformOrigin: 'left bottom' }, hammer]}>
        <Hammer color={lit ? colors.fire : colors.text} size={size} strokeWidth={strokeWidth} />
      </Animated.View>
    </View>
  );
}

type SparkProps = {
  angle: number;
  length: number;
  size: number;
  lit: boolean;
  progress: SharedValue<number>;
};

function Spark({ angle, length, size, lit, progress }: SparkProps) {
  const { colors } = useTheme();
  const rest = lit ? 1 : 0;
  const style = useAnimatedStyle(() => {
    const away = interpolate(progress.value, [0, 0.45, 0.75, 1], [0.12, 0, 0.6, 0.12]);
    return {
      opacity: interpolate(progress.value, [0, 0.1, 0.45, 0.5, 0.8, 1], [rest, 0, 0, 1, 1, rest]),
      transform: [{ rotate: `${angle}deg` }, { translateX: away * size }],
    };
  });
  const height = Math.max(2, size * 0.07);
  return (
    <Animated.View
      style={[
        {
          position: 'absolute',
          // Donde pega la cabeza del martillo.
          left: size,
          top: size * 0.42 - height / 2,
          width: size * length,
          height,
          borderRadius: radius.pill,
          backgroundColor: colors.amber,
          transformOrigin: 'left center',
        },
        style,
      ]}
    />
  );
}

/** El martillo grande que golpea una vez sobre la card, con el doble toque. */
export function SparkBurst() {
  const styles = useStyles();
  const shown = useSharedValue(0);
  const progress = useSharedValue(0);

  useEffect(() => {
    shown.value = withSequence(
      withTiming(1, { duration: 100 }),
      withDelay(STRIKE_MS - 40, withTiming(0, { duration: 180 })),
    );
    strike(progress);
  }, [shown, progress]);

  const style = useAnimatedStyle(() => ({
    opacity: shown.value,
    transform: [{ scale: 0.8 + shown.value * 0.2 }],
  }));
  return (
    <View pointerEvents="none" style={styles.burst}>
      <Animated.View style={style}>
        <SparkMark lit size={96} strokeWidth={7} progress={progress} />
      </Animated.View>
    </View>
  );
}

type SparkActionProps = {
  lit: boolean;
  count: number;
  onPress: () => void;
};

/** El botón del pie de una publicación: "Dar chispa" o cuántas lleva. */
export function SparkAction({ lit, count, onPress }: SparkActionProps) {
  const styles = useStyles();
  const progress = useSharedValue(0);
  const wasLit = useRef(lit);

  // Golpea también si la chispa llegó por el doble toque en la card.
  useEffect(() => {
    if (lit && !wasLit.current) {
      strike(progress);
      Vibration.vibrate(12);
    }
    wasLit.current = lit;
  }, [lit, progress]);

  const label =
    count === 0 ? 'Dar chispa' : `${formatNumber(count)} ${count === 1 ? 'chispa' : 'chispas'}`;
  return (
    <Touch
      accessibilityRole="button"
      accessibilityLabel={
        lit ? `${label}. Diste la tuya` : count === 0 ? label : `Dar chispa, ${label}`
      }
      accessibilityState={{ selected: lit }}
      onPress={onPress}
      style={[styles.action, lit && styles.lit]}
    >
      <SparkMark size={iconSize.tab} lit={lit} progress={progress} />
      <Text variant="value" tone={lit ? 'fire' : 'primary'}>
        {label}
      </Text>
    </Touch>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  // El hueco a la derecha del martillo es para las chispas.
  action: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: size.touch,
    gap: space.md,
    paddingHorizontal: space.lg,
    borderRadius: radius.pill,
    backgroundColor: colors.control,
  },
  lit: { backgroundColor: colors.hotSurface },
  burst: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
}));
