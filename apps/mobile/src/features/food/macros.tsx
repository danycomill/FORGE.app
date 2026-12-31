import { Beef, Wheat, Droplet } from 'lucide-react-native';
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
import { makeStyles } from '@/ui/theme-provider';

const hues = {
  protein: { paper: '#FFE5D6', tint: '#F26425', icon: Beef },
  carbs: { paper: '#FFF0BF', tint: '#CD9216', icon: Wheat },
  fat: { paper: '#CFF4E9', tint: '#168875', icon: Droplet },
};
import { macroLabels } from './labels';

/** Una barra de un color liso. Solo dibujo: el número va escrito al lado. */
export function Fill({
  share,
  color,
  height = 8,
  muted = false,
  order = 0,
}: {
  share: number;
  color: string;
  height?: number;
  muted?: boolean;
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
    <View style={[styles.track, { height }, muted && { backgroundColor: '#15252510' }]}>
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
  const styles = useStyles();
  return (
    <View style={styles.trio}>
      {macros.map((macro, index) => {
        const { icon: Icon, paper, tint } = hues[macro];
        return (
          <View key={macro} accessible style={[styles.macro, { backgroundColor: paper }]}>
            <View style={styles.name}>
              <Icon color="#142B2B" size={16} />
              <Text variant="caption" adjustsFontSizeToFit numberOfLines={1} style={styles.shrink}>
                {macro === 'carbs' ? 'Carbos' : macroLabels[macro]}
              </Text>
            </View>
            <View style={styles.amount}>
              <Text variant="name" style={styles.ink}>
                {formatNumber(Math.round(value[macro]))}
              </Text>
              <Text variant="caption" style={styles.ink}>
                {goal ? `/ ${formatNumber(goal[macro])} g` : 'g'}
              </Text>
            </View>
            {goal ? (
              <Fill
                share={goal[macro] > 0 ? value[macro] / goal[macro] : 0}
                color={tint}
                height={7}
                muted
                order={index + 2}
              />
            ) : null}
          </View>
        );
      })}
    </View>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  track: { overflow: 'hidden', borderRadius: radius.pill, backgroundColor: colors.track },
  round: { borderRadius: radius.pill },
  trio: { flexDirection: 'row', gap: space.sm },
  macro: {
    flex: 1,
    paddingHorizontal: space.sm,
    paddingVertical: space.lg,
    borderRadius: radius.control,
    gap: space.sm,
  },
  name: { flexDirection: 'row', alignItems: 'center', gap: space.xs },
  shrink: { flexShrink: 1, color: '#142B2B', fontWeight: '700' },
  ink: { color: '#142B2B' },
  amount: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', columnGap: 2 },
}));
