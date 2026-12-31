import { Ripples } from '@/ui/ripples';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Circle } from 'react-native-svg';
import { macros, type DailyGoal, type Nutrition } from '@forge/shared';
import { useEffect } from 'react';
import { View, useWindowDimensions } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { Brasa, type BrasaHeat, type BrasaMood } from '@/ui/brasa';
import { timings } from '@/ui/motion';
import { Roll } from '@/ui/roll';
import { Text } from '@/ui/text';
import { radius, space } from '@/ui/theme';
import { makeStyles } from '@/ui/theme-provider';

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
  const { width } = useWindowDimensions();

  const total = goalKcal + burned;
  const left = total - eaten.kcal;
  const amount = energy.show(Math.abs(left));
  const over = left < -MARGIN_KCAL;
  const share = total > 0 ? eaten.kcal / total : 0;
  const heat: BrasaHeat = share < 0.12 ? 'cold' : share < 0.85 ? 'hot' : 'molten';
  const mood: BrasaMood = eaten.kcal === 0 ? 'asleep' : share > 0.85 ? 'happy' : 'calm';
  return (
    <View style={styles.fuel}>
      <LinearGradient
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        colors={['#103433', '#104640', '#166351']}
        style={styles.panel}
      >
        <Ripples />
        <View style={styles.top}>
          <View
            accessible
            accessibilityLabel={
              left >= 0 ? `Te quedan ${energy.full(left)}` : `Te pasaste por ${energy.full(-left)}`
            }
            style={styles.number}
          >
            <Text variant="caption" style={styles.eyebrow}>
              {left >= 0 ? 'Te quedan' : over ? 'Pasaste tu meta por' : 'Llegaste a tu meta, y'}
            </Text>
            <View style={styles.balance}>
              <Roll
                color="#FFFFFF"
                value={amount}
                variant="hero"
                scale={Math.max(
                  0.28,
                  Math.min(0.56, (width - 222) / (60 * Math.max(4, amount.length))),
                )}
              />
              <Text variant="label" style={{ color: '#fff', paddingBottom: 6 }}>
                {left >= 0 ? energy.unit : `${energy.unit} de más`}
              </Text>
            </View>
          </View>
          <View style={styles.orbit}>
            <Svg width={108} height={108} style={{ position: 'absolute' }} viewBox="0 0 108 108">
              <Circle cx={54} cy={54} r={50} fill="none" stroke="#FFFFFF28" strokeWidth={9} />
              <Circle
                cx={54}
                cy={54}
                r={50}
                fill="none"
                stroke="#B8F988"
                strokeWidth={9}
                strokeLinecap="butt"
                transform="rotate(-90 54 54)"
                strokeDasharray={[100 * Math.PI, 100 * Math.PI]}
                strokeDashoffset={100 * Math.PI * (1 - Math.min(1, share))}
              />
            </Svg>
            <Brasa playful size={84} heat={heat} mood={mood} cheer={meals} />
          </View>
        </View>
        <FuelBar eaten={eaten} total={total} />
        <View style={styles.legend}>
          <Total label="Comiste" value={energy.show(eaten.kcal)} />
          <Total label="Meta" value={energy.show(goalKcal)} />
          <Total label="Te moviste" value={burned > 0 ? `+${energy.show(burned)}` : '0'} />
        </View>
      </LinearGradient>
      <MacroTrio value={eaten} goal={goal.macros} />
    </View>
  );
}

function Total({ label, value }: { label: string; value: string }) {
  const styles = useStyles();
  return (
    <View accessible style={styles.total}>
      <Text style={{ color: '#fff' }} variant="stat">
        {value}
      </Text>
      <Text variant="caption" style={styles.soft}>
        {label}
      </Text>
    </View>
  );
}

/** La barra de lo que comiste, con un tramo por macro. Si te pasas, la meta queda marcada. */
function FuelBar({ eaten, total }: { eaten: Nutrition; total: number }) {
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
          color={{ protein: '#FF913C', carbs: '#FFD355', fat: '#56D4BF' }[macro]}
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

const useStyles = makeStyles(() => ({
  eyebrow: { color: '#fff', letterSpacing: 1.1, textTransform: 'uppercase', fontWeight: '800' },
  balance: { flexDirection: 'row', alignItems: 'flex-end', flexWrap: 'wrap', gap: 2 },
  fuel: { gap: space.md },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  number: { flexShrink: 1 },
  bar: {
    height: 10,
    flexDirection: 'row',
    gap: 0,
    overflow: 'hidden',
    borderRadius: radius.small,
    backgroundColor: '#FFFFFF32',
  },
  mark: { position: 'absolute', top: 0, bottom: 0, width: 3, backgroundColor: '#FFFFFF' },
  legend: { flexDirection: 'row', gap: space.lg },
  total: { flex: 1 },
  soft: { color: '#C6E7DA' },
  orbit: {
    width: 108,
    height: 108,
    backgroundColor: '#123B38',
    borderRadius: 54,
    alignItems: 'center',
    justifyContent: 'center',
  },
  panel: {
    overflow: 'hidden',
    padding: space.lg,
    gap: space.lg,
    borderRadius: radius.surface,
  },
}));
