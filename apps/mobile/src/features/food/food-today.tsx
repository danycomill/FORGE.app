import { dailyGoal, dayNutrition } from '@forge/shared';
import { router } from 'expo-router';
import { Plus } from 'lucide-react-native';
import { View } from 'react-native';

import { useToday } from '@/lib/clock';
import { useFood, useFoodDay } from '@/lib/food';
import { useBurned } from '@/lib/food-search';
import { Plate } from '@/ui/plate';
import { Roll } from '@/ui/roll';
import { Text } from '@/ui/text';
import { iconSize, iconStroke, radius, size, space } from '@/ui/theme';
import { makeStyles, useTheme } from '@/ui/theme-provider';
import { Touch } from '@/ui/touch';

import { useEnergy } from './labels';
import { MacroTrio } from './macros';

/** Comida en Forja: lo que te queda hoy, y anotar sin dar vueltas. */
export function FoodToday() {
  const { colors } = useTheme();
  const styles = useStyles();
  const energy = useEnergy();
  const today = useToday();
  const day = useFoodDay(today);
  const profile = useFood((s) => s.profile);
  const addBurned = useFood((s) => s.prefs.addBurned);
  const auto = useBurned(today);
  const goal = profile ? dailyGoal(profile, today) : null;
  const eaten = dayNutrition(day.entries);
  const burned = addBurned
    ? [...auto, ...day.activities].reduce((total, { kcal }) => total + kcal, 0)
    : 0;
  const left = goal ? (day.goalKcal ?? goal.kcal) + burned - eaten.kcal : null;
  return (
    <Plate>
      <View style={styles.top}>
        <Touch
          accessibilityRole="button"
          onPress={() => router.push('/comida')}
          style={styles.flex}
          accessibilityLabel={
            left === null
              ? 'Comida: calcula cuánto necesitas'
              : `Comida: ${left >= 0 ? 'te quedan' : 'te pasaste por'} ${energy.full(Math.abs(left))}`
          }
        >
          <Text variant="name">Comida</Text>
          {left === null ? (
            <Text tone="secondary">
              {eaten.kcal > 0
                ? `Hoy llevas ${energy.full(eaten.kcal)}`
                : 'Calorías, macros y agua. Calcula cuánto necesitas.'}
            </Text>
          ) : (
            <View style={styles.number}>
              <Roll value={energy.show(Math.abs(left))} variant="big" />
              <Text variant="label" tone="secondary">
                {left >= 0 ? `${energy.unit} te quedan` : `${energy.unit} de más`}
              </Text>
            </View>
          )}
        </Touch>
        <Touch
          accessibilityRole="button"
          accessibilityLabel="Anotar comida"
          onPress={() => router.push('/comida/agregar')}
          style={styles.add}
        >
          <Plus color={colors.onHeat} size={iconSize.tab} strokeWidth={iconStroke.bold} />
        </Touch>
      </View>
      {goal ? <MacroTrio value={eaten} goal={goal.macros} /> : null}
    </Plate>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  top: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  flex: { flex: 1 },
  number: { flexDirection: 'row', alignItems: 'baseline', flexWrap: 'wrap', columnGap: space.sm },
  add: {
    width: size.cta,
    height: size.cta,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.pill,
    backgroundColor: colors.heat,
  },
}));
