import { LinearGradient } from 'expo-linear-gradient';
import { View, type DimensionValue } from 'react-native';

import { Text, useFitLabel } from './text';
import { radius, space } from './theme';
import { makeStyles, useTheme } from './theme-provider';

export type StatTile = {
  value: string;
  label: string;
  /** El destacado va en `fire`. */
  highlight?: boolean;
};

/** 3 tiles centrados con número `stat` y su etiqueta (kg volumen · series · récords). */
export function StatTiles({ tiles }: { tiles: readonly StatTile[] }) {
  const styles = useStyles();
  const fit = useFitLabel();

  return (
    <View style={styles.row}>
      {tiles.map((tile) => (
        <View key={tile.label} accessible style={styles.tile}>
          {/* Unbounded es ancha: "1:16:43" se achica antes que cortarse con "…". */}
          <Text
            variant="stat"
            tone={tile.highlight ? 'fire' : 'primary'}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.6}
          >
            {tile.value}
          </Text>
          <Text variant="caption" tone="secondary" {...fit}>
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
  /** `fire` va en degradé, de brasa a fuego; los demás son lisos. */
  tone?: 'fire' | 'amber' | 'live' | 'ice';
  /** La mitad de alta: la del descanso. */
  thin?: boolean;
};

/** Barra de progreso sobre `track` (descanso, metas, balance muscular). */
export function ProgressBar({ progress, tone = 'fire', thin = false }: ProgressBarProps) {
  const { colors } = useTheme();
  const styles = useStyles();
  const clamped = Math.min(1, Math.max(0, progress));
  const width: DimensionValue = `${clamped * 100}%`;

  return (
    <View
      style={[styles.track, thin && styles.thin]}
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: 100, now: Math.round(clamped * 100) }}
    >
      {tone === 'fire' ? (
        <LinearGradient
          colors={[colors.ember, colors.fire]}
          start={{ x: 0, y: 0.5 }}
          end={{ x: 1, y: 0.5 }}
          style={[styles.fill, { width }]}
        />
      ) : (
        <View style={[styles.fill, { width, backgroundColor: colors[tone] }]} />
      )}
    </View>
  );
}

/** Barra de N segmentos encendidos (reto grupal 14/20). */
export function SegmentedProgress({ total, done }: { total: number; done: number }) {
  const { gradients } = useTheme();
  const styles = useStyles();

  return (
    <View
      style={styles.segments}
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: total, now: done }}
    >
      {Array.from({ length: total }, (_, index) =>
        index < done ? (
          // El degradé del CTA, dado vuelta: el fuego va arriba.
          <LinearGradient
            key={index}
            colors={gradients.primary}
            start={{ x: 0.5, y: 1 }}
            end={{ x: 0.5, y: 0 }}
            style={styles.segment}
          />
        ) : (
          <View key={index} style={[styles.segment, styles.pending]} />
        ),
      )}
    </View>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  row: { flexDirection: 'row', gap: space.sm + 2 },
  tile: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
    paddingVertical: space.md,
    paddingHorizontal: space.sm,
    borderRadius: radius.stat,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  track: {
    height: 8,
    overflow: 'hidden',
    borderRadius: radius.pill,
    backgroundColor: colors.track,
  },
  thin: { height: 4 },
  fill: { height: '100%', borderRadius: radius.pill },
  segments: { flexDirection: 'row', gap: 3 },
  segment: { flex: 1, height: 22, borderRadius: radius.cell / 2 },
  pending: { backgroundColor: colors.track },
}));
