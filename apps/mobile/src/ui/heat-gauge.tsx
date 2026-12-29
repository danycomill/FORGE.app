import { formatNumber, levelProgress, metalLevelStart, type Forge } from '@forge/shared';
import { View } from 'react-native';

import { levelLabel, metalLabels, plural } from '@/lib/labels';

import { Bar } from './bar';
import { Roll } from './roll';
import { Text } from './text';
import { radius, space } from './theme';
import { makeStyles } from './theme-provider';

const TICKS = 25;

/** El termómetro: a qué temperatura estás, en qué metal y cuánto falta para el siguiente. */
export function HeatGauge({ forge }: { forge: Forge }) {
  const styles = useStyles();
  const { temperature, level, heat, nextLevel, daysToNextLevel: days } = forge;
  const progress = levelProgress(temperature, level);
  const eta = nextLevel
    ? days === null
      ? `${formatNumber(metalLevelStart[nextLevel] - temperature)}° para ${metalLabels[nextLevel]}`
      : `${metalLabels[nextLevel]} en ${plural(days, 'día', 'días')}`
    : 'El metal más alto';

  return (
    <View style={styles.gauge}>
      <View style={styles.row}>
        <View style={styles.now}>
          <Roll value={`${formatNumber(temperature)}°`} variant="stat" />
          <Text variant="label">{levelLabel(level, heat)}</Text>
        </View>
        <Text variant="label" tone="secondary">
          {eta}
        </Text>
      </View>
      <Bar share={Math.max(0.02, progress)} height={10} />
      <View accessible={false} importantForAccessibility="no-hide-descendants" style={styles.ticks}>
        {Array.from({ length: TICKS }, (_, index) => (
          <View
            key={index}
            style={[
              styles.tick,
              index % 6 === 0 && styles.major,
              index / (TICKS - 1) <= progress && styles.lit,
            ]}
          />
        ))}
      </View>
    </View>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  gauge: { gap: space.sm },
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    columnGap: space.md,
  },
  now: { flexDirection: 'row', alignItems: 'baseline', gap: space.sm },
  ticks: {
    height: 9,
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: space.xs,
  },
  tick: { width: 1.5, height: 5, borderRadius: radius.pill, backgroundColor: colors.track },
  major: { height: 9 },
  lit: { backgroundColor: colors.fire },
}));
