import { macros, type DailyGoal, type Nutrition } from '@forge/shared';
import { useEffect } from 'react';
import { View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { Brasa, type BrasaHeat, type BrasaMood } from '@/ui/brasa';
import { timings } from '@/ui/motion';
import { Roll } from '@/ui/roll';
import { Text } from '@/ui/text';
import { radius, space } from '@/ui/theme';
import { makeStyles, useTheme } from '@/ui/theme-provider';

import { useEnergy } from './labels';
import { MacroTrio } from './macros';

/** Hasta acá pasarse no es noticia: es el margen de cualquier cuenta de calorías. */
const MARGIN_KCAL = 100;
const KCAL = { protein: 4, carbs: 4, fat: 9 } as const;

type FuelProps = {
  eaten: Nutrition;
  /** Lo que gastaste moviéndote, si suma a la meta. */
  burned: number;
  goal: DailyGoal;
  goalKcal: number;
  /** Cambia cada vez que se anota algo: la brasa lo festeja. */
  meals: number;
};

/**
 * El combustible del día: cuánto te queda, y una barra que se llena con lo que comiste, partida por
 * macros. La brasa come contigo: arranca fría y se enciende.
 */
export function Fuel({ eaten, burned, goal, goalKcal, meals }: FuelProps) {
  const styles = useStyles();
  const energy = useEnergy();
  const total = goalKcal + burned;
  const left = total - eaten.kcal;
  const over = left < -MARGIN_KCAL;
  const share = total > 0 ? eaten.kcal / total : 0;
  const heat: BrasaHeat = share < 0.12 ? 'cold' : share < 0.85 ? 'hot' : 'molten';
  const mood: BrasaMood = eaten.kcal === 0 ? 'asleep' : share > 0.85 ? 'happy' : 'calm';
  return (
    <View style={styles.fuel}>
      <View style={styles.top}>
        <View
          accessible
          accessibilityLabel={
            left >= 0 ? `Te quedan ${energy.full(left)}` : `Te pasaste por ${energy.full(-left)}`
          }
          style={styles.number}
        >
          <Text variant="label" tone="secondary">
            {left >= 0 ? 'Te quedan' : over ? 'Pasaste tu meta por' : 'Llegaste a tu meta, y'}
          </Text>
          <Roll value={energy.show(Math.abs(left))} variant="hero" scale={0.74} />
          <Text variant="cardTitle" tone="secondary">
            {left >= 0 ? energy.unit : `${energy.unit} de más`}
          </Text>
        </View>
        <Brasa playful size={124} heat={heat} mood={mood} cheer={meals} />
      </View>
      <FuelBar eaten={eaten} total={total} />
      <View style={styles.legend}>
        <Total label="Comiste" value={energy.show(eaten.kcal)} />
        <Total label="Meta" value={energy.show(goalKcal)} />
        <Total label="Te moviste" value={burned > 0 ? `+${energy.show(burned)}` : '0'} />
      </View>
      <View style={styles.line} />
      <MacroTrio value={eaten} goal={goal.macros} />
    </View>
  );
}

function Total({ label, value }: { label: string; value: string }) {
  const styles = useStyles();
  return (
    <View accessible style={styles.total}>
      <Text variant="value">{value}</Text>
      <Text variant="caption" tone="secondary">
        {label}
      </Text>
    </View>
  );
}

/** La barra de lo que comiste, con un tramo por macro. Si te pasas, la meta queda marcada. */
function FuelBar({ eaten, total }: { eaten: Nutrition; total: number }) {
  const { colors } = useTheme();
  const styles = useStyles();
  const scale = Math.max(total, eaten.kcal, 1);
  // Los macros no siempre suman las calorías justas: el largo lo pone el total.
  const sum = macros.reduce((all, macro) => all + eaten[macro] * KCAL[macro], 0) || 1;
  return (
    <View accessible={false} importantForAccessibility="no-hide-descendants" style={styles.bar}>
      {macros.map((macro) => (
        <Segment
          key={macro}
          share={((eaten[macro] * KCAL[macro]) / sum) * (eaten.kcal / scale)}
          color={colors[macro]}
        />
      ))}
      {eaten.kcal > total ? (
        <View style={[styles.mark, { left: `${(total / scale) * 100}%` }]} />
      ) : null}
    </View>
  );
}

function Segment({ share, color }: { share: number; color: string }) {
  const width = useSharedValue(0);
  useEffect(() => {
    width.value = withTiming(share, timings.fill);
  }, [share, width]);
  const grow = useAnimatedStyle(() => ({ width: `${width.value * 100}%` }));
  return <Animated.View style={[{ height: '100%', backgroundColor: color }, grow]} />;
}

const useStyles = makeStyles(({ colors }) => ({
  fuel: { gap: space.lg },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  number: { flexShrink: 1 },
  bar: {
    height: 30,
    flexDirection: 'row',
    gap: 2,
    overflow: 'hidden',
    borderRadius: radius.small,
    backgroundColor: colors.track,
  },
  mark: { position: 'absolute', top: 0, bottom: 0, width: 3, backgroundColor: colors.text },
  legend: { flexDirection: 'row', gap: space.lg },
  total: { flex: 1 },
  line: { height: 1, backgroundColor: colors.border },
}));
