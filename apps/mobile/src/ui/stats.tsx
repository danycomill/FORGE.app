import { View } from 'react-native';

import { Text, useFitLabel } from './text';
import { radius, space } from './theme';
import { makeStyles } from './theme-provider';

export type StatTile = {
  value: string;
  label: string;
  /** El destacado va en `fire`. */
  highlight?: boolean;
};

/** 3 tiles con número `stat` y etiqueta (kg volumen · series · récords). */
export function StatTiles({ tiles }: { tiles: readonly StatTile[] }) {
  const styles = useStyles();
  const fit = useFitLabel();

  return (
    <View style={styles.row}>
      {tiles.map((tile) => (
        <View key={tile.label} style={styles.tile}>
          {/* Unbounded es ancha: "16:43" o "12.480" se achican antes que cortarse con "…". */}
          <Text
            variant="stat"
            tone={tile.highlight ? 'fire' : 'primary'}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.6}
          >
            {tile.value}
          </Text>
          <Text variant="label" tone="secondary" {...fit}>
            {tile.label}
          </Text>
        </View>
      ))}
    </View>
  );
}

type ProgressBarProps = {
  /** 0 a 1. */
  progress: number;
  tone?: 'fire' | 'live' | 'ice';
};

/** Barra de progreso fina sobre `track` (descanso, metas). */
export function ProgressBar({ progress, tone = 'fire' }: ProgressBarProps) {
  const styles = useStyles();
  const clamped = Math.min(1, Math.max(0, progress));

  return (
    <View
      style={styles.track}
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: 100, now: Math.round(clamped * 100) }}
    >
      <View style={[styles.fill, styles[tone], { width: `${clamped * 100}%` }]} />
    </View>
  );
}

/** Barra de N segmentos (reto grupal 14/20). */
export function SegmentedProgress({ total, done }: { total: number; done: number }) {
  const styles = useStyles();

  return (
    <View
      style={styles.segments}
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: total, now: done }}
    >
      {Array.from({ length: total }, (_, index) => (
        <View key={index} style={[styles.segment, index < done && styles.fire]} />
      ))}
    </View>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  row: { flexDirection: 'row', gap: space.sm },
  tile: {
    flex: 1,
    gap: space.xs,
    paddingVertical: space.md,
    paddingHorizontal: space.md,
    borderRadius: radius.card - 4,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  track: {
    height: 6,
    overflow: 'hidden',
    borderRadius: radius.pill,
    backgroundColor: colors.track,
  },
  fill: { height: '100%', borderRadius: radius.pill },
  fire: { backgroundColor: colors.fire },
  live: { backgroundColor: colors.live },
  ice: { backgroundColor: colors.ice },
  segments: { flexDirection: 'row', gap: 3 },
  segment: {
    flex: 1,
    height: 8,
    borderRadius: radius.pill,
    backgroundColor: colors.track,
  },
}));
