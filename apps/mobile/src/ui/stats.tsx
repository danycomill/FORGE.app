import { View } from 'react-native';

import { Roll } from './roll';
import { Text, useFitLabel } from './text';
import { radius, space } from './theme';
import { makeStyles } from './theme-provider';

/** Cifras de este tamaño que entran en un tercio de la pantalla. */
const FITS = 7;

export type StatTile = {
  value: string;
  label: string;
  /** El destacado va encendido. */
  highlight?: boolean;
};

/** Hasta tres números en una fila, sin cajas: el aire los separa. */
export function StatTiles({ tiles }: { tiles: readonly StatTile[] }) {
  const styles = useStyles();
  const fit = useFitLabel();
  return (
    <View style={styles.row}>
      {tiles.map((tile) => (
        <View key={tile.label} accessible style={styles.stat}>
          <Roll
            value={tile.value}
            tone={tile.highlight ? 'fire' : 'primary'}
            scale={Math.min(1, FITS / tile.value.length)}
          />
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
  tone?: 'heat' | 'amber' | 'live' | 'ice';
  thin?: boolean;
};

/** Barra de progreso sobre `track` (metas, balance muscular). */
export function ProgressBar({ progress, tone = 'heat', thin = false }: ProgressBarProps) {
  const styles = useStyles();
  const clamped = Math.min(1, Math.max(0, progress));
  return (
    <View
      style={[styles.track, thin && styles.thin]}
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: 100, now: Math.round(clamped * 100) }}
    >
      <View style={[styles.fill, styles[tone], { width: `${clamped * 100}%` }]} />
    </View>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  row: { flexDirection: 'row', gap: space.lg },
  stat: { flex: 1, gap: 2 },
  track: {
    height: 6,
    overflow: 'hidden',
    borderRadius: radius.pill,
    backgroundColor: colors.track,
  },
  thin: { height: 3 },
  fill: { height: '100%', borderRadius: radius.pill },
  heat: { backgroundColor: colors.heat },
  amber: { backgroundColor: colors.amber },
  live: { backgroundColor: colors.live },
  ice: { backgroundColor: colors.ice },
}));
