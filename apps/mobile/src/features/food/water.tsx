import { formatNumber, waterOf, type FoodDay } from '@forge/shared';
import { Minus, Plus } from 'lucide-react-native';
import { useEffect } from 'react';
import { Vibration, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSpring,
} from 'react-native-reanimated';

import { addWater, undoWater, usePrefs } from '@/lib/food';
import { springs, STAGGER } from '@/ui/motion';
import { Plate } from '@/ui/plate';
import { Text } from '@/ui/text';
import { iconSize, iconStroke, radius, size, space } from '@/ui/theme';
import { makeStyles, useTheme } from '@/ui/theme-provider';
import { Touch } from '@/ui/touch';

/** Más de estos no entran en una fila. */
const MAX_GLASSES = 10;

/** El agua del día, vaso por vaso. */
export function Water({ day, date }: { day: FoodDay; date: string }) {
  const { colors } = useTheme();
  const styles = useStyles();
  const { waterGoalMl, glassMl } = usePrefs();
  const drunk = waterOf(day);
  const glasses = Math.min(MAX_GLASSES, Math.max(1, Math.ceil(waterGoalMl / glassMl)));
  // Con una meta grande, cada vaso dibujado vale más que uno servido.
  const each = waterGoalMl / glasses;
  return (
    <Plate
      title="Agua"
      aside={
        <Text variant="label" tone="secondary">
          {`${formatNumber(drunk / 1000, 2)} de ${formatNumber(waterGoalMl / 1000, 1)} l`}
        </Text>
      }
    >
      <View style={styles.row}>
        <View
          accessible={false}
          importantForAccessibility="no-hide-descendants"
          style={styles.glasses}
        >
          {Array.from({ length: glasses }, (_, index) => (
            <Glass key={index} order={index} share={(drunk - index * each) / each} />
          ))}
        </View>
        <View style={styles.buttons}>
          {day.water.length > 0 ? (
            <Touch
              accessibilityRole="button"
              accessibilityLabel="Quitar el último vaso"
              onPress={() => undoWater(date)}
              style={[styles.button, styles.minus]}
            >
              <Minus color={colors.text} size={iconSize.row} strokeWidth={iconStroke.bold} />
            </Touch>
          ) : null}
          <Touch
            accessibilityRole="button"
            accessibilityLabel={`Sumar un vaso de ${glassMl} ml`}
            onPress={() => {
              Vibration.vibrate(8);
              addWater(date, glassMl);
            }}
            style={[styles.button, styles.plus]}
          >
            <Plus color={colors.inkBlue} size={iconSize.button} strokeWidth={iconStroke.bold} />
          </Touch>
        </View>
      </View>
    </Plate>
  );
}

const GLASS = 40;

function Glass({ share, order }: { share: number; order: number }) {
  const styles = useStyles();
  const level = useSharedValue(0);
  const target = Math.min(1, Math.max(0, share));
  useEffect(() => {
    level.value = withDelay(order * (STAGGER / 2), withSpring(target, springs.drop));
  }, [level, order, target]);
  const rise = useAnimatedStyle(() => ({
    transform: [{ translateY: (1 - Math.min(1, level.value)) * GLASS }],
  }));
  return (
    <View style={styles.glass}>
      <Animated.View style={[styles.liquid, rise]} />
    </View>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  row: { flexDirection: 'row', alignItems: 'center', gap: space.lg },
  glasses: { flex: 1, flexDirection: 'row', gap: space.xs + 1 },
  glass: {
    flex: 1,
    maxWidth: 26,
    height: GLASS,
    overflow: 'hidden',
    borderTopLeftRadius: 4,
    borderTopRightRadius: 4,
    borderBottomLeftRadius: 9,
    borderBottomRightRadius: 9,
    backgroundColor: colors.paperBlue,
  },
  liquid: { flex: 1, backgroundColor: colors.water },
  buttons: { flexDirection: 'row', gap: space.sm },
  button: {
    width: size.touch,
    height: size.touch,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.pill,
  },
  minus: { backgroundColor: colors.control },
  plus: { backgroundColor: colors.paperBlue },
}));
