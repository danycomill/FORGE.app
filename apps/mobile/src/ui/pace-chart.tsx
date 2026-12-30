import { formatDay, formatKg, type Pace } from '@forge/shared';
import { useEffect, useMemo, useState } from 'react';
import { PanResponder, Vibration, View } from 'react-native';
import Animated, { useAnimatedProps, useSharedValue, withTiming } from 'react-native-reanimated';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

import { timings } from './motion';
import { Plate } from './plate';
import { Text } from './text';
import { space } from './theme';
import { makeStyles, useTheme } from './theme-provider';

const AnimatedPath = Animated.createAnimatedComponent(Path);

const HEIGHT = 132;
const PAD = 12;

const heading = {
  below: 'Más suave que siempre',
  within: 'En tu ritmo',
  above: 'Más fuerte que siempre',
} as const;

/** "Sáb 13 jun" del día que toca el dedo. */
const dayOf = (date: string) => formatDay(new Date(`${date}T12:00:00`));

/** Tu carga de 7 días a lo largo del mes, sobre la franja en la que te mueves casi siempre. */
export function PaceChart({ pace }: { pace: Pace }) {
  const { colors } = useTheme();
  const styles = useStyles();
  const { points, usual, state } = pace;
  const [width, setWidth] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const last = points.length - 1;
  const index = picked ?? last;
  const point = points[index];

  const start = useSharedValue(0);
  const pan = useMemo(() => {
    const pick = (x: number) =>
      setPicked(Math.min(last, Math.max(0, Math.round((x / Math.max(1, width)) * last))));
    const release = () => setPicked(null);
    return PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: (_, { dx, dy }) => Math.abs(dx) > Math.abs(dy),
      onPanResponderGrant: ({ nativeEvent }) => {
        start.set(nativeEvent.locationX);
        pick(nativeEvent.locationX);
      },
      onPanResponderMove: (_, { dx }) => pick(start.get() + dx),
      onPanResponderRelease: release,
      onPanResponderTerminate: release,
    });
  }, [last, start, width]);
  useEffect(() => {
    if (picked !== null) Vibration.vibrate(4);
  }, [picked]);

  const max = Math.max(1, usual?.highKg ?? 0, ...points.map(({ loadKg }) => loadKg)) * 1.08;
  const inner = Math.max(0, width - PAD * 2);
  const x = (i: number) => PAD + (i / Math.max(1, last)) * inner;
  const y = (kg: number) => PAD + (1 - kg / max) * (HEIGHT - PAD * 2);
  const line = smooth(points.map(({ loadKg }, i) => [x(i), y(loadKg)] as const));

  const drawn = useSharedValue(0);
  useEffect(() => {
    if (width > 0) drawn.value = withTiming(1, timings.heat);
  }, [drawn, width]);
  // Más largo que cualquier línea que entre: se descubre de izquierda a derecha.
  const reach = width * 2 + HEIGHT * 4;
  const reveal = useAnimatedProps(() => ({ strokeDashoffset: reach * (1 - drawn.value) }));

  if (!point) return null;
  return (
    <Plate
      title={state ? heading[state] : 'Tu ritmo'}
      aside={
        <Text variant="label" tone="secondary">
          {picked === null ? 'Últimos 7 días' : dayOf(point.date)}
        </Text>
      }
    >
      <View style={styles.now}>
        <Text variant="stat">{formatKg(Math.round(point.loadKg))}</Text>
        <Text variant="bodySm" tone="secondary" style={styles.shrink}>
          {usual
            ? `Lo tuyo: entre ${formatKg(Math.round(usual.lowKg))} y ${formatKg(Math.round(usual.highKg))}`
            : 'Con cuatro semanas de entrenos ves cuál es tu ritmo'}
        </Text>
      </View>
      <View
        {...pan.panHandlers}
        accessible
        accessibilityLabel={`Carga de los últimos 30 días. Hoy, ${formatKg(Math.round(points[last]?.loadKg ?? 0))} en 7 días`}
        onLayout={({ nativeEvent }) => setWidth(nativeEvent.layout.width)}
        style={styles.chart}
      >
        {width > 0 ? (
          <Svg pointerEvents="none" width={width} height={HEIGHT}>
            {usual ? (
              <Rect
                x={0}
                width={width}
                y={y(usual.highKg)}
                height={Math.max(4, y(usual.lowKg) - y(usual.highKg))}
                rx={14}
                fill={colors.liveSurface}
              />
            ) : null}
            <AnimatedPath
              animatedProps={reveal}
              d={line}
              fill="none"
              stroke={colors.text}
              strokeWidth={2.5}
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeDasharray={reach}
            />
            <Circle
              cx={x(index)}
              cy={y(point.loadKg)}
              r={8}
              fill={colors.heat}
              stroke={colors.surface}
              strokeWidth={3}
            />
          </Svg>
        ) : null}
      </View>
      <View style={styles.days}>
        {points.map(({ date, trained }, i) => (
          <View
            key={date}
            style={[styles.tick, trained && styles.trained, i === index && styles.picked]}
          />
        ))}
      </View>
      <View style={styles.axis}>
        <Text variant="caption" tone="tertiary">
          Hace {points.length} días
        </Text>
        <Text variant="caption" tone="tertiary">
          Hoy
        </Text>
      </View>
    </Plate>
  );
}

/** Une los puntos con curvas que nunca se pasan de alto entre uno y otro. */
function smooth(points: readonly (readonly [number, number])[]): string {
  return points
    .map(([px, py], i) => {
      const before = points[i - 1];
      if (!before) return `M${px} ${py}`;
      const half = (before[0] + px) / 2;
      return `C${half} ${before[1]} ${half} ${py} ${px} ${py}`;
    })
    .join('');
}

const useStyles = makeStyles(({ colors }) => ({
  now: { gap: 2, marginTop: -space.sm },
  shrink: { flexShrink: 1 },
  chart: { height: HEIGHT, marginHorizontal: -space.sm },
  days: { flexDirection: 'row', gap: 3, paddingHorizontal: space.xs },
  tick: { flex: 1, height: 6, borderRadius: 3, backgroundColor: colors.track },
  trained: { backgroundColor: colors.heat },
  picked: { height: 10, marginVertical: -2 },
  axis: { flexDirection: 'row', justifyContent: 'space-between', marginTop: -space.sm },
}));
