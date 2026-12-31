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
          <View
            style={[
              styles.tile,
              {
                backgroundColor: {
                  breakfast: '#FFDFBC',
                  lunch: '#FFF0BF',
                  dinner: '#E0DCFF',
                  snack: '#CFF4E9',
                }[meal],
              },
            ]}
          >
            <Icon
              color={
                { breakfast: '#A94802', lunch: '#855209', dinner: '#5633A0', snack: '#106754' }[
                  meal
                ]
              }
              size={21}
            />
          </View>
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
          <Animated.View
            style={{ borderTopWidth: 1, borderTopColor: colors.border }}
            entering={FadeIn.duration(timings.enter.duration)}
          >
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
  tile: { width: 40, height: 40, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  plate: { gap: space.sm, paddingVertical: space.lg },
  header: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  flex: { flex: 1 },
  add: {
    width: size.touch,
    height: size.touch,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  repeat: { flexDirection: 'row', alignItems: 'center', gap: space.md },
}));
