import { formatKg, formatMonth, formatNumber, type WeekVolume } from '@forge/shared';
import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useMemo, useState } from 'react';
import { PanResponder, StyleSheet, Vibration, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';

import { plural } from '@/lib/labels';

import { STAGGER, timings } from './motion';
import { Plate } from './plate';
import { Roll } from './roll';
import { Text } from './text';
import { radius, space } from './theme';
import { makeStyles, useTheme } from './theme-provider';

const HEIGHT = 120;

/** "Esta semana", "Hace 1 semana", "Hace 6 semanas". */
const weekLabel = (ago: number): string =>
  ago === 0 ? 'Esta semana' : `Hace ${plural(ago, 'semana', 'semanas')}`;

/** Kilos por semana. Pasando el dedo por las barras se lee cada una; al soltar, vuelve a esta. */
export function VolumeChart({ weeks }: { weeks: readonly WeekVolume[] }) {
  const styles = useStyles();
  const last = weeks.length - 1;
  const [picked, setPicked] = useState<number | null>(null);
  const [width, setWidth] = useState(0);
  const index = picked ?? last;
  const week = weeks[index];
  const max = Math.max(1, ...weeks.map(({ volumeKg }) => volumeKg));

  // Dónde se apoyó el dedo: lo que sigue se mide desde ahí.
  const start = useSharedValue(0);
  const pan = useMemo(() => {
    const pick = (x: number) =>
      setPicked(Math.min(last, Math.max(0, Math.floor((x / Math.max(1, width)) * (last + 1)))));
    const release = () => setPicked(null);
    return PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      // De costado lee las barras; hacia arriba o abajo, sigue siendo el scroll de la pantalla.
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

  if (!week) return null;
  const summary = weeks
    .map(({ volumeKg }, i) => `${weekLabel(last - i)}: ${formatKg(Math.round(volumeKg))}`)
    .join('. ');

  return (
    <Plate
      title="Volumen"
      aside={
        <Text variant="label" tone="secondary">
          {weekLabel(last - index)}
        </Text>
      }
    >
      <View style={styles.value}>
        <Roll value={formatNumber(Math.round(week.volumeKg))} variant="big" />
        <Text variant="label" tone="secondary" style={styles.unit}>
          {`kg · ${plural(week.sessions, 'entreno', 'entrenos')}`}
        </Text>
      </View>
      <View
        {...pan.panHandlers}
        accessible
        accessibilityLabel={summary}
        onLayout={({ nativeEvent }) => setWidth(nativeEvent.layout.width)}
        style={styles.chart}
      >
        {weeks.map(({ from, volumeKg }, i) => (
          <Column key={from} share={volumeKg / max} order={i} lit={i === index} />
        ))}
      </View>
      <View style={styles.axis}>
        <Text variant="caption" tone="tertiary">
          {formatMonth(weeks[0]?.from ?? week.from)}
        </Text>
        <Text variant="caption" tone="tertiary">
          Hoy
        </Text>
      </View>
    </Plate>
  );
}

function Column({ share, order, lit }: { share: number; order: number; lit: boolean }) {
  const { gradients } = useTheme();
  const styles = useStyles();
  const grow = useSharedValue(0);
  const light = useSharedValue(lit ? 1 : 0);
  useEffect(() => {
    grow.value = withDelay(order * STAGGER, withTiming(share, timings.fill));
  }, [grow, order, share]);
  useEffect(() => {
    light.value = withTiming(lit ? 1 : 0, timings.exit);
  }, [light, lit]);
  const rise = useAnimatedStyle(() => ({
    transform: [{ translateY: (1 - grow.value) * (HEIGHT - 4) }],
  }));
  const heat = useAnimatedStyle(() => ({ opacity: light.value }));
  return (
    // Los eventos los recibe el gráfico entero, para saber en qué punto está el dedo.
    <View pointerEvents="none" style={styles.column}>
      <Animated.View style={[styles.bar, rise]}>
        <Animated.View style={[StyleSheet.absoluteFill, heat]}>
          <LinearGradient
            colors={[gradients.heat[4], gradients.heat[3], gradients.heat[2]]}
            style={StyleSheet.absoluteFill}
          />
        </Animated.View>
      </Animated.View>
    </View>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  value: { flexDirection: 'row', alignItems: 'flex-end', gap: space.sm },
  unit: { paddingBottom: space.sm },
  chart: { height: HEIGHT, flexDirection: 'row', gap: space.sm },
  column: { flex: 1, overflow: 'hidden', borderRadius: radius.small },
  bar: {
    ...StyleSheet.absoluteFill,
    overflow: 'hidden',
    borderRadius: radius.small,
    backgroundColor: colors.track,
  },
  axis: { flexDirection: 'row', justifyContent: 'space-between', marginTop: -space.sm },
}));
