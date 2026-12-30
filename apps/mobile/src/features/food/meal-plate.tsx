import { addDays, dayNutrition, type FoodDay, type Meal } from '@forge/shared';
import { router } from 'expo-router';
import { Plus } from 'lucide-react-native';
import { View } from 'react-native';
import Animated, { FadeIn, LinearTransition } from 'react-native-reanimated';

import { logFood, useFoodDay } from '@/lib/food';
import { plural } from '@/lib/labels';
import { TextLink } from '@/ui/buttons';
import { timings } from '@/ui/motion';
import { Plate } from '@/ui/plate';
import { Rows } from '@/ui/rows';
import { Text } from '@/ui/text';
import { iconSize, iconStroke, radius, size, space } from '@/ui/theme';
import { makeStyles, useTheme } from '@/ui/theme-provider';
import { Touch } from '@/ui/touch';

import { say, useDraft } from './draft';
import { FoodRow } from './food-row';
import { mealIcons, mealLabels, useEnergy } from './labels';

type MealPlateProps = {
  meal: Meal;
  date: string;
  day: FoodDay;
  /** Lo que le toca de la meta. */
  goalKcal: number | null;
  /** Es la hora de esta comida: su botón es el que resalta. */
  isNow: boolean;
};

/** Una comida del día: lo que comiste, y sumar más. */
export function MealPlate({ meal, date, day, goalKcal, isNow }: MealPlateProps) {
  const { colors } = useTheme();
  const styles = useStyles();
  const energy = useEnergy();
  const entries = day.entries.filter((entry) => entry.meal === meal);
  const before = useFoodDay(addDays(date, -1)).entries.filter((entry) => entry.meal === meal);
  const { kcal } = dayNutrition(entries);
  const Icon = mealIcons[meal];
  const add = () => router.push({ pathname: '/comida/agregar', params: { date, meal } });
  return (
    <Animated.View layout={LinearTransition.duration(timings.enter.duration)}>
      <Plate style={styles.plate}>
        <View style={styles.header}>
          <Icon color={colors.text} size={iconSize.tab} />
          <View style={styles.flex}>
            <Text variant="cardTitle" accessibilityRole="header">
              {mealLabels[meal]}
            </Text>
            <Text variant="bodySm" tone="secondary">
              {goalKcal ? `${energy.show(kcal)} de ${energy.full(goalKcal)}` : energy.full(kcal)}
            </Text>
          </View>
          <Touch
            accessibilityRole="button"
            accessibilityLabel={`Agregar a ${mealLabels[meal]}`}
            onPress={add}
            style={[styles.add, isNow && { backgroundColor: colors.heat }]}
          >
            <Plus
              color={isNow ? colors.onHeat : colors.text}
              size={iconSize.button}
              strokeWidth={iconStroke.bold}
            />
          </Touch>
        </View>
        {entries.length > 0 ? (
          <Animated.View entering={FadeIn.duration(timings.enter.duration)}>
            <Rows>
              {entries.map(({ id, food, amount }) => (
                <FoodRow
                  key={id}
                  food={food}
                  amount={amount}
                  onPress={() => {
                    useDraft.setState({ open: { food, amount, entryId: id }, recipe: null });
                    router.push({ pathname: '/comida/alimento', params: { date, meal } });
                  }}
                />
              ))}
            </Rows>
          </Animated.View>
        ) : before.length > 0 ? (
          <View style={styles.repeat}>
            <Text variant="bodySm" tone="secondary" numberOfLines={2} style={styles.flex}>
              {`Ayer: ${before.map(({ food }) => food.name).join(', ')}`}
            </Text>
            <TextLink
              label="Repetir"
              accessibilityLabel={`Repetir ${mealLabels[meal]} de ayer`}
              onPress={() =>
                say(
                  `Anotaste ${plural(before.length, 'alimento', 'alimentos')}`,
                  logFood(date, meal, before),
                )
              }
            />
          </View>
        ) : null}
      </Plate>
    </Animated.View>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  plate: { gap: space.sm, paddingVertical: space.lg },
  header: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  flex: { flex: 1 },
  add: {
    width: size.touch,
    height: size.touch,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.pill,
    backgroundColor: colors.control,
  },
  repeat: { flexDirection: 'row', alignItems: 'center', gap: space.md },
}));
