import { formatPace, trackLines, type TrackPoint } from '@forge/shared';
import { LinearGradient } from 'expo-linear-gradient';
import type { RefObject } from 'react';
import { StyleSheet, View, type ViewInstance } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { formatClock } from '@/lib/labels';
import { formatKm } from '@/lib/territory';

import { Logo } from './logo';
import { Text } from './text';
import { fonts, radius, shareColors, space } from './theme';

type RouteCardProps = {
  ref: RefObject<ViewInstance | null>;
  /** Ya sin los primeros ni los últimos 300 m. */
  track: readonly TrackPoint[];
  distanceM: number;
  durationSec: number;
};

const SIDE = 320;
const MARGIN = 36;
const ROUTE_HEIGHT = 210;

/**
 * La imagen del recorrido para publicar (T-29). Sin mapa ni calles: solo la forma, y con los mismos
 * colores en los dos temas porque sale de la app.
 */
export function RouteCard({ ref, track, distanceM, durationSec }: RouteCardProps) {
  const pace = formatPace(distanceM, durationSec);
  return (
    <View ref={ref} collapsable={false} style={styles.card}>
      <LinearGradient
        colors={shareColors.embers.colors}
        locations={shareColors.embers.locations}
        style={StyleSheet.absoluteFill}
      />
      <View>
        <Svg width={SIDE} height={ROUTE_HEIGHT}>
          {routePaths(track).map((d) => (
            <Path
              key={d.slice(0, 24)}
              d={d}
              fill="none"
              stroke={shareColors.amber}
              strokeWidth={5}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          ))}
        </Svg>
      </View>
      <View style={styles.data}>
        <Text style={styles.distance}>{formatKm(distanceM)}</Text>
        <View style={styles.row}>
          <Text style={styles.detail}>
            {formatClock(durationSec)}
            {pace ? ` · ${pace} min/km` : ''}
          </Text>
          <Logo size={16} tint={shareColors.cream} />
        </View>
      </View>
    </View>
  );
}

/** El recorrido centrado y sin deformar. */
function routePaths(track: readonly TrackPoint[]): string[] {
  const [first] = track;
  if (!first) return [];
  const squeeze = Math.cos((first.lat * Math.PI) / 180);
  const xs = track.map(({ lng }) => lng * squeeze);
  const ys = track.map(({ lat }) => -lat);
  const [left, top] = [Math.min(...xs), Math.min(...ys)];
  const [width, height] = [Math.max(...xs) - left, Math.max(...ys) - top];
  const scale = Math.min(
    (SIDE - MARGIN * 2) / Math.max(width, 1e-6),
    (ROUTE_HEIGHT - MARGIN * 1.5) / Math.max(height, 1e-6),
  );
  const [padX, padY] = [(SIDE - width * scale) / 2, (ROUTE_HEIGHT - height * scale) / 2];
  return trackLines(track).map(
    (line) =>
      `M${line
        .map(
          ({ lat, lng }) =>
            `${((lng * squeeze - left) * scale + padX).toFixed(1)} ${((-lat - top) * scale + padY).toFixed(1)}`,
        )
        .join('L')}`,
  );
}

const styles = StyleSheet.create({
  card: {
    width: SIDE,
    height: SIDE,
    alignSelf: 'center',
    justifyContent: 'space-between',
    overflow: 'hidden',
    borderRadius: radius.card,
    backgroundColor: shareColors.ink,
  },
  data: { gap: space.xs, padding: space.xl },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  distance: {
    fontFamily: fonts.displayBlack,
    fontSize: 32,
    lineHeight: 38,
    color: shareColors.cream,
  },
  detail: { fontFamily: fonts.textSemibold, color: shareColors.creamSoft },
});
