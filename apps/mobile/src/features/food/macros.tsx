import { formatNumber, macros, type Macro, type Nutrition } from '@forge/shared';
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';

import { STAGGER, timings } from '@/ui/motion';
import { Text } from '@/ui/text';
import { radius, space } from '@/ui/theme';
import { makeStyles, useTheme } from '@/ui/theme-provider';

import { macroLabels } from './labels';

/** Una barra de un color liso. Solo dibujo: el número va escrito al lado. */
export function Fill({
  share,
  color,
  height = 8,
  order = 0,
}: {
  share: number;
  color: string;
  height?: number;
  order?: number;
}) {
  const styles = useStyles();
  const value = useSharedValue(0);
  useEffect(() => {
    value.value = withDelay(
      order * STAGGER,
      withTiming(Math.min(1, Math.max(0, share)), timings.fill),
    );
  }, [share, order, value]);
  const move = useAnimatedStyle(() => ({
    transform: [{ translateX: `${(value.value - 1) * 100}%` }],
  }));
  return (
    <View style={[styles.track, { height }]}>
      <Animated.View
        style={[StyleSheet.absoluteFill, styles.round, { backgroundColor: color }, move]}
      />
    </View>
  );
}

/** Los tres macros en columnas: cuánto llevas y cuánto es tu meta. */
export function MacroTrio({
  value,
  goal,
}: {
  value: Pick<Nutrition, Macro>;
  goal?: Record<Macro, number>;
}) {
  const { colors } = useTheme();
  const styles = useStyles();
  return (
    <View style={styles.trio}>
      {macros.map((macro, index) => (
        <View key={macro} accessible style={styles.macro}>
          <View style={styles.name}>
            <View style={[styles.dot, { backgroundColor: colors[macro] }]} />
            <Text variant="caption" tone="secondary" numberOfLines={1} style={styles.shrink}>
              {macro === 'carbs' ? 'Carbos' : macroLabels[macro]}
            </Text>
          </View>
          <View style={styles.amount}>
            <Text variant="stat">{formatNumber(Math.round(value[macro]))}</Text>
            <Text variant="bodySm" tone="secondary">
              {goal ? `/ ${formatNumber(goal[macro])} g` : 'g'}
            </Text>
          </View>
          {goal ? (
            <Fill
              share={goal[macro] > 0 ? value[macro] / goal[macro] : 0}
              color={colors[macro]}
              order={index + 2}
            />
          ) : null}
        </View>
      ))}
    </View>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  track: { overflow: 'hidden', borderRadius: radius.pill, backgroundColor: colors.track },
  round: { borderRadius: radius.pill },
  trio: { flexDirection: 'row', gap: space.lg },
  macro: { flex: 1, gap: space.xs + 2 },
  name: { flexDirection: 'row', alignItems: 'center', gap: space.xs + 2 },
  shrink: { flexShrink: 1 },
  dot: { width: 8, height: 8, borderRadius: radius.pill },
  amount: { flexDirection: 'row', alignItems: 'baseline', flexWrap: 'wrap', columnGap: space.xs },
}));
