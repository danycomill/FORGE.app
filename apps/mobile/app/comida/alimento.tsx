import {
  dailyGoal,
  formatNumber,
  meals,
  scaleNutrition,
  type Food,
  type Meal,
} from '@forge/shared';
import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { Heart, Minus, PenLine, Plus, Trash2 } from 'lucide-react-native';
import { useState } from 'react';
import { KeyboardAvoidingView, TextInput, View } from 'react-native';

import { say, useDraft, type FoodParams } from '@/features/food/draft';
import { FoodTile } from '@/features/food/food-row';
import {
  formatNutrient,
  mealLabels,
  mealTargets,
  nutrientLabels,
  otherNutrients,
  useEnergy,
} from '@/features/food/labels';
import { MacroTrio } from '@/features/food/macros';
import { useToday } from '@/lib/clock';
import { editEntry, forgetFood, logFood, removeEntry, toggleFavorite, useFood } from '@/lib/food';
import { ask } from '@/lib/dialog';
import { parseDecimal } from '@/lib/labels';
import { BackLink, goBack } from '@/ui/back-link';
import { IconButton, LightButton } from '@/ui/buttons';
import { ChipRow } from '@/ui/pill';
import { Plate } from '@/ui/plate';
import { PrimaryButton } from '@/ui/primary-button';
import { Roll } from '@/ui/roll';
import { Rows } from '@/ui/rows';
import { Screen, useBottomSpace } from '@/ui/screen';
import { BottomFade } from '@/ui/sky';
import { Text } from '@/ui/text';
import { iconSize, radius, size, space, type } from '@/ui/theme';
import { makeStyles, useTheme } from '@/ui/theme-provider';
import { Touch } from '@/ui/touch';

/** Un alimento: cuánto comiste y qué te da. Para anotarlo, o cambiar lo anotado. */
export default function AlimentoScreen() {
  const open = useDraft((s) => s.open);
  // Al volver a cargar la app ya no se sabe cuál era.
  return open ? <Alimento {...open} /> : <Redirect href="/comida" />;
}

const MAX_AMOUNT = 10_000;
const writeAmount = (value: number) => String(Math.round(value * 10) / 10).replace('.', ',');

function Alimento({
  food,
  amount: initial,
  entryId,
  ingredient,
}: {
  food: Food;
  amount: number;
  entryId?: string;
  ingredient?: number;
}) {
  const { colors } = useTheme();
  const styles = useStyles();
  const energy = useEnergy();
  const today = useToday();
  const params = useLocalSearchParams<FoodParams>();
  const date = params.date ?? today;
  const [meal, setMeal] = useState<Meal>(params.meal ?? 'snack');
  const [text, setText] = useState(writeAmount(initial));
  const cooking = useDraft((s) => s.recipe !== null);
  const favorite = useFood((s) => s.favorites.some(({ id }) => id === food.id));
  const recipe = useFood((s) => s.recipes.find(({ id }) => id === food.id));
  const own = useFood((s) => s.own.some(({ id }) => id === food.id));
  const profile = useFood((s) => s.profile);
  const paddingBottom = useBottomSpace();

  const amount = Math.min(MAX_AMOUNT, parseDecimal(text) ?? 0);
  const nutrition = scaleNutrition(food.per100, amount);
  const step = food.serving?.amount ?? 50;
  const quick = food.source === 'quick';
  const goal = profile ? dailyGoal(profile, date).kcal : null;
  const share = goal ? Math.round((nutrition.kcal / goal) * 100) : null;

  const sizes = [
    ...(food.serving
      ? [
          { value: food.serving.amount / 2, label: 'La mitad' },
          { value: food.serving.amount, label: food.serving.label },
          { value: food.serving.amount * 2, label: 'El doble' },
        ]
      : [
          { value: 50, label: `50 ${food.unit}` },
          { value: 200, label: `200 ${food.unit}` },
        ]),
    ...(food.serving?.amount === 100 ? [] : [{ value: 100, label: `100 ${food.unit}` }]),
  ].map(({ value, label }) => ({ value: writeAmount(value), label }));

  const done = () => {
    if (cooking) {
      const items = useDraft.getState().recipe?.items ?? [];
      const item = { food, amount };
      useDraft.setState((s) => ({
        recipe: s.recipe && {
          ...s.recipe,
          items: ingredient === undefined ? [...items, item] : items.with(ingredient, item),
        },
      }));
      router.dismissTo('/comida/receta');
      return;
    }
    if (entryId) editEntry(date, entryId, { amount, meal });
    else say(`Anotaste ${food.name}`, logFood(date, meal, [{ food, amount }]));
    goBack();
  };

  const remove = () => {
    if (ingredient !== undefined) {
      useDraft.setState((s) => ({
        recipe: s.recipe && { ...s.recipe, items: s.recipe.items.toSpliced(ingredient, 1) },
      }));
    } else if (entryId) {
      say(`Quitaste ${food.name}`, removeEntry(date, entryId));
    }
    goBack();
  };

  const edit = () => {
    if (recipe) {
      const { id, name, portions, items } = recipe;
      useDraft.setState({ recipe: { id, name, portions: String(portions), items } });
      router.push('/comida/receta');
    } else {
      router.push({ pathname: '/comida/crear', params: { id: food.id } });
    }
  };

  const forget = () =>
    ask(`¿Borrar ${food.name}?`, 'Deja de aparecer al buscar. Lo que ya anotaste no cambia.', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Borrar',
        style: 'destructive',
        onPress: () => {
          forgetFood(food.id);
          goBack();
        },
      },
    ]);

  const isMine = own || recipe !== undefined;
  const isEditing = entryId !== undefined || ingredient !== undefined;
  const others = otherNutrients.filter((key) => nutrition[key] !== undefined);

  return (
    <KeyboardAvoidingView behavior="padding" style={styles.root}>
      <Screen
        withTabBar={false}
        scroll
        style={{ paddingBottom: paddingBottom + size.cta + space.xl }}
      >
        <BackLink
          right={
            quick ? null : (
              <Touch
                accessibilityRole="button"
                accessibilityLabel={favorite ? 'Quitar de favoritos' : 'Guardar en favoritos'}
                accessibilityState={{ selected: favorite }}
                onPress={() => toggleFavorite(food)}
                style={styles.heart}
              >
                <Heart
                  color={favorite ? colors.fire : colors.text}
                  fill={favorite ? colors.fire : 'none'}
                  size={iconSize.button}
                />
              </Touch>
            )
          }
        />
        <View style={styles.head}>
          <FoodTile food={food} size={88} />
          <View style={styles.flex}>
            <Text variant="name" accessibilityRole="header">
              {food.name}
            </Text>
            {food.brand ? <Text tone="secondary">{food.brand}</Text> : null}
          </View>
        </View>

        <Plate>
          <View accessible accessibilityLabel={energy.full(nutrition.kcal)} style={styles.energy}>
            <Roll value={energy.show(nutrition.kcal)} variant="timer" />
            <View style={styles.unit}>
              <Text variant="cardTitle" tone="secondary">
                {energy.unit}
              </Text>
              {share !== null ? (
                <Text
                  variant="bodySm"
                  tone="secondary"
                >{`${formatNumber(share)} % de tu día`}</Text>
              ) : null}
            </View>
          </View>
          {quick ? null : <MacroTrio value={nutrition} />}
        </Plate>

        {quick ? null : (
          <>
            <View style={styles.stepper}>
              <IconButton
                icon={Minus}
                accessibilityLabel="Menos"
                disabled={amount <= 0}
                onPress={() => setText(writeAmount(Math.max(0, amount - step)))}
              />
              <View style={styles.amount}>
                <TextInput
                  accessibilityLabel={`Cantidad en ${food.unit === 'g' ? 'gramos' : 'mililitros'}`}
                  keyboardType="decimal-pad"
                  selectTextOnFocus
                  selectionColor={colors.fire}
                  maxLength={6}
                  value={text}
                  onChangeText={setText}
                  style={[styles.input, { width: Math.max(1, text.length) * 17 + 6 }]}
                />
                <Text variant="cardTitle" tone="secondary">
                  {food.unit}
                </Text>
              </View>
              <IconButton
                icon={Plus}
                accessibilityLabel="Más"
                onPress={() => setText(writeAmount(Math.min(MAX_AMOUNT, amount + step)))}
              />
            </View>
            <ChipRow options={sizes} value={text} onChange={setText} />
          </>
        )}

        {cooking ? null : (
          <View style={styles.block}>
            <Text variant="label" tone="secondary">
              Va en
            </Text>
            <ChipRow
              options={meals.map((value) => ({ value, label: mealLabels[value] }))}
              value={meal}
              onChange={setMeal}
            />
          </View>
        )}

        {others.length > 0 ? (
          <Plate title="Lo demás">
            <Rows>
              {others.map((key) => {
                const { label, unit } = nutrientLabels[key] ?? { label: key, unit: '' };
                return (
                  <View key={key} accessible style={styles.nutrient}>
                    <Text style={styles.flex}>{label}</Text>
                    <Text variant="value">{`${formatNutrient(nutrition[key] ?? 0)} ${unit}`}</Text>
                  </View>
                );
              })}
            </Rows>
          </Plate>
        ) : null}

        {food.source === 'basic' || food.source === 'off' ? (
          <Text variant="caption" tone="secondary">
            {food.source === 'basic'
              ? 'Datos de USDA FoodData Central.'
              : 'Datos de Open Food Facts, cargados por su comunidad. Compáralos con la etiqueta.'}
          </Text>
        ) : null}

        {isMine && !isEditing ? (
          <View style={styles.block}>
            <LightButton
              icon={PenLine}
              label={recipe ? 'Cambiar la receta' : 'Cambiar sus datos'}
              onPress={edit}
            />
            <LightButton icon={Trash2} label="Borrarlo de los míos" onPress={forget} />
          </View>
        ) : null}
        {isEditing ? (
          <LightButton
            icon={Trash2}
            label={cooking ? 'Quitar de la receta' : 'Quitar del día'}
            onPress={remove}
          />
        ) : null}
      </Screen>
      <View style={[styles.dock, { paddingBottom }]}>
        <BottomFade height={size.cta + paddingBottom + space.xxl} />
        <PrimaryButton
          heat
          icon={isEditing ? undefined : Plus}
          label={
            isEditing ? 'Guardar' : cooking ? 'Agregar a la receta' : `Agregar ${mealTargets[meal]}`
          }
          disabled={amount <= 0}
          onPress={done}
        />
      </View>
    </KeyboardAvoidingView>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  root: { flex: 1, backgroundColor: colors.bg },
  flex: { flex: 1 },
  heart: {
    width: size.touch,
    height: size.touch,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
  },
  head: { flexDirection: 'row', alignItems: 'center', gap: space.lg },
  energy: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  unit: { flex: 1 },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  amount: {
    flex: 1,
    minHeight: size.cta + space.sm,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.sm,
    borderRadius: radius.control,
    backgroundColor: colors.control,
  },
  input: {
    ...type.stat,
    padding: 0,
    outlineWidth: 0,
    textAlign: 'right',
    color: colors.text,
  },
  block: { gap: space.sm },
  nutrient: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: space.md },
  dock: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: space.xl },
}));
