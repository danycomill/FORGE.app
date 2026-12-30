import { mealAt, meals, recipeFood, type Food, type Meal } from '@forge/shared';
import { router, useLocalSearchParams } from 'expo-router';
import { ChefHat, Flame, PenLine, Search, X, type LucideIcon } from 'lucide-react-native';
import { useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, ScrollView, TextInput, View } from 'react-native';

import { newRecipe, say, useDraft, type FoodParams } from '@/features/food/draft';
import { AddButton, FoodRow } from '@/features/food/food-row';
import { mealLabels, usualAmount } from '@/features/food/labels';
import { QuickSheet } from '@/features/food/quick-sheet';
import { UndoBar } from '@/features/food/undo-bar';
import { useDebounced, useToday } from '@/lib/clock';
import { logFood, useFood } from '@/lib/food';
import { isBarcode, useLocalFoods, useProducts } from '@/lib/food-search';
import { basicFoods } from '@/lib/foods-basic';
import { errorMessage } from '@/lib/query';
import { BackLink } from '@/ui/back-link';
import { LightButton } from '@/ui/buttons';
import { Retry } from '@/ui/feedback';
import { ChipRow } from '@/ui/pill';
import { Rows } from '@/ui/rows';
import { Screen, useBottomSpace } from '@/ui/screen';
import { SegmentedControl } from '@/ui/segmented-control';
import { Text } from '@/ui/text';
import { iconSize, radius, shadow, size, space, type } from '@/ui/theme';
import { makeStyles, useTheme } from '@/ui/theme-provider';
import { Touch } from '@/ui/touch';

type Shelf = 'recent' | 'favorite' | 'mine';
const shelves = [
  { value: 'recent', label: 'Recientes' },
  { value: 'favorite', label: 'Favoritos' },
  { value: 'mine', label: 'Míos' },
] as const;

/** Buscar qué comiste y anotarlo. Sirve también para elegir los ingredientes de una receta. */
export default function AgregarScreen() {
  const { colors } = useTheme();
  const styles = useStyles();
  const today = useToday();
  const params = useLocalSearchParams<FoodParams>();
  const date = params.date ?? today;
  const [meal, setMeal] = useState<Meal>(params.meal ?? mealAt(new Date().getHours()));
  const cooking = useDraft((s) => s.recipe !== null);
  const [text, setText] = useState('');
  const [shelf, setShelf] = useState<Shelf>('recent');
  const [quick, setQuick] = useState(false);
  const paddingBottom = useBottomSpace() + size.cta;
  const query = useDebounced(text, 450);
  const local = useLocalFoods(text);
  const products = useProducts(query);
  const searching = text.trim() !== '';

  const open = (food: Food, amount: number) => {
    useDraft.setState({ open: { food, amount } });
    router.push({ pathname: '/comida/alimento', params: { date, meal } });
  };

  const line = ({ food, amount }: { food: Food; amount: number }) => (
    <Line
      key={food.id}
      food={food}
      amount={amount}
      onOpen={() => open(food, amount)}
      onAdd={
        cooking
          ? undefined
          : () => say(`Anotaste ${food.name}`, logFood(date, meal, [{ food, amount }]))
      }
    />
  );

  return (
    <KeyboardAvoidingView behavior="padding" style={styles.root}>
      <Screen
        withTabBar={false}
        style={styles.screen}
        header={
          <View style={styles.header}>
            <BackLink />
            <View style={styles.search}>
              <Search color={colors.textSecondary} size={iconSize.button} />
              <TextInput
                accessibilityLabel="Buscar un alimento"
                placeholder="Alimento, marca o código de barras"
                placeholderTextColor={colors.textTertiary}
                selectionColor={colors.fire}
                autoCorrect={false}
                returnKeyType="search"
                value={text}
                onChangeText={setText}
                style={styles.input}
              />
              {searching ? (
                <Touch
                  accessibilityRole="button"
                  accessibilityLabel="Borrar la búsqueda"
                  hitSlop={8}
                  onPress={() => setText('')}
                  style={styles.clear}
                >
                  <X color={colors.text} size={iconSize.row} />
                </Touch>
              ) : null}
            </View>
          </View>
        }
      >
        <ScrollView
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[styles.content, { paddingBottom }]}
        >
          {cooking ? null : (
            <ChipRow
              options={meals.map((value) => ({ value, label: mealLabels[value] }))}
              value={meal}
              onChange={setMeal}
            />
          )}
          {searching ? (
            <>
              {local.length > 0 ? (
                <Rows>{local.map((food) => line({ food, amount: usualAmount(food) }))}</Rows>
              ) : null}
              <Products
                products={products}
                waiting={query !== text}
                text={text}
                line={line}
                isAlone={local.length === 0}
              />
            </>
          ) : (
            <>
              <View style={styles.actions}>
                {cooking ? null : (
                  <Action icon={Flame} label="Solo calorías" onPress={() => setQuick(true)} />
                )}
                <Action
                  icon={PenLine}
                  label="Crear alimento"
                  onPress={() => router.push('/comida/crear')}
                />
                {cooking ? null : (
                  <Action
                    icon={ChefHat}
                    label="Nueva receta"
                    onPress={() => {
                      useDraft.setState({ recipe: newRecipe });
                      router.push('/comida/receta');
                    }}
                  />
                )}
              </View>
              <SegmentedControl options={shelves} value={shelf} onChange={setShelf} />
              <Shelves shelf={shelf} line={line} withRecipes={!cooking} />
            </>
          )}
        </ScrollView>
      </Screen>
      <UndoBar />
      <QuickSheet visible={quick} onClose={() => setQuick(false)} date={date} meal={meal} />
    </KeyboardAvoidingView>
  );
}

type RenderLine = (item: { food: Food; amount: number }) => React.ReactNode;

function Line({
  food,
  amount,
  onOpen,
  onAdd,
}: {
  food: Food;
  amount: number;
  onOpen: () => void;
  onAdd?: () => void;
}) {
  const [added, setAdded] = useState(false);
  return (
    <FoodRow
      food={food}
      amount={amount}
      onPress={onOpen}
      right={
        onAdd ? (
          <AddButton
            added={added}
            label={`Anotar ${food.name}`}
            onPress={() => {
              onAdd();
              setAdded(true);
            }}
          />
        ) : undefined
      }
    />
  );
}

function Shelves({
  shelf,
  line,
  withRecipes,
}: {
  shelf: Shelf;
  line: RenderLine;
  withRecipes: boolean;
}) {
  const recents = useFood((s) => s.recents);
  const favorites = useFood((s) => s.favorites);
  const own = useFood((s) => s.own);
  const recipes = useFood((s) => s.recipes);
  const usual = (food: Food) => ({ food, amount: usualAmount(food) });
  if (shelf === 'recent') {
    // La primera vez no hay recientes: algo de todos los días para empezar.
    if (recents.length === 0) {
      return (
        <View>
          <Text variant="label" tone="secondary">
            Para empezar
          </Text>
          <Rows>{STARTERS.map((food) => line(usual(food)))}</Rows>
        </View>
      );
    }
    return <Rows>{recents.map(line)}</Rows>;
  }
  if (shelf === 'favorite') {
    return favorites.length > 0 ? (
      <Rows>{favorites.map((food) => line(usual(food)))}</Rows>
    ) : (
      <Text tone="secondary">Toca el corazón de un alimento y queda aquí.</Text>
    );
  }
  const mine = [...(withRecipes ? recipes.map(recipeFood) : []), ...own];
  return mine.length > 0 ? (
    <Rows>{mine.map((food) => line(usual(food)))}</Rows>
  ) : (
    <Text tone="secondary">Las recetas y los alimentos que crees aparecen aquí.</Text>
  );
}

const STARTER_NAMES = [
  'Huevo revuelto',
  'Banana',
  'Pechuga de pollo a la plancha',
  'Papa hervida',
  'Manzana',
  'Aguacate (palta)',
];
const STARTERS = STARTER_NAMES.flatMap(
  (name) => basicFoods.find((food) => food.name === name) ?? [],
);

function Products({
  products,
  waiting,
  text,
  line,
  isAlone,
}: {
  products: ReturnType<typeof useProducts>;
  /** Todavía está escribiendo. */
  waiting: boolean;
  text: string;
  line: RenderLine;
  isAlone: boolean;
}) {
  const { colors } = useTheme();
  const styles = useStyles();
  if (text.trim().length < 3) {
    return isAlone ? (
      <Text tone="secondary">Escribe tres letras para buscar productos.</Text>
    ) : null;
  }
  const found = products.data ?? [];
  return (
    <View style={styles.products}>
      <Text variant="label" tone="secondary" accessibilityRole="header">
        Productos
      </Text>
      {waiting || products.isFetching ? (
        <ActivityIndicator color={colors.fire} style={styles.spinner} />
      ) : products.error ? (
        <Retry
          message={errorMessage(products.error)}
          loading={false}
          onPress={() => void products.refetch()}
        />
      ) : found.length > 0 ? (
        <>
          <Rows>{found.map((food) => line({ food, amount: usualAmount(food) }))}</Rows>
          <Text variant="caption" tone="secondary">
            Datos de Open Food Facts, cargados por su comunidad. Compáralos con la etiqueta.
          </Text>
        </>
      ) : (
        <>
          <Text tone="secondary">
            {isBarcode(text)
              ? 'Ese código no está en Open Food Facts.'
              : `No encontramos productos con «${text.trim()}».`}
          </Text>
          <LightButton
            icon={PenLine}
            label="Crearlo"
            onPress={() =>
              router.push({
                pathname: '/comida/crear',
                params: isBarcode(text) ? { barcode: text.trim() } : { name: text.trim() },
              })
            }
          />
        </>
      )}
    </View>
  );
}

function Action({
  icon: Icon,
  label,
  onPress,
}: {
  icon: LucideIcon;
  label: string;
  onPress: () => void;
}) {
  const { colors } = useTheme();
  const styles = useStyles();
  return (
    <Touch accessibilityRole="button" onPress={onPress} style={styles.action}>
      <Icon color={colors.fire} size={iconSize.tab} />
      <Text variant="label">{label}</Text>
    </Touch>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  root: { flex: 1 },
  screen: { paddingHorizontal: 0, paddingTop: 0, paddingBottom: 0 },
  header: {
    gap: space.md,
    paddingHorizontal: space.xl,
    paddingTop: space.lg,
    paddingBottom: space.md,
  },
  search: {
    minHeight: size.cta,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    paddingLeft: space.xl,
    paddingRight: space.md,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    boxShadow: shadow.card,
  },
  input: { ...type.body, flex: 1, minHeight: size.cta, outlineWidth: 0, color: colors.text },
  clear: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.pill,
    backgroundColor: colors.control,
  },
  content: { gap: space.lg, paddingHorizontal: space.xl, paddingTop: space.xs },
  actions: { flexDirection: 'row', gap: space.sm },
  action: {
    flex: 1,
    minHeight: 92,
    justifyContent: 'space-between',
    gap: space.sm,
    padding: space.md,
    borderRadius: radius.control,
    backgroundColor: colors.surface,
    boxShadow: shadow.card,
  },
  products: { gap: space.md },
  spinner: { alignSelf: 'flex-start', marginVertical: space.lg },
}));
