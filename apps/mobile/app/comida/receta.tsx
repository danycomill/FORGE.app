import { recipeFood, scaleNutrition } from '@forge/shared';
import { Redirect, router } from 'expo-router';
import { Plus } from 'lucide-react-native';
import { KeyboardAvoidingView, View } from 'react-native';

import { useDraft } from '@/features/food/draft';
import { FoodRow } from '@/features/food/food-row';
import { useEnergy, usualAmount } from '@/features/food/labels';
import { MacroTrio } from '@/features/food/macros';
import { saveRecipe } from '@/lib/food';
import { uuid } from '@/lib/workout';
import { BackLink, goBack } from '@/ui/back-link';
import { LightButton } from '@/ui/buttons';
import { Plate } from '@/ui/plate';
import { PrimaryButton } from '@/ui/primary-button';
import { Roll } from '@/ui/roll';
import { Rows } from '@/ui/rows';
import { Screen } from '@/ui/screen';
import { ScreenHeader } from '@/ui/screen-header';
import { Text } from '@/ui/text';
import { TextField } from '@/ui/text-field';
import { space } from '@/ui/theme';
import { makeStyles } from '@/ui/theme-provider';

/** Una receta: lo que lleva y en cuántas porciones se reparte. Después se anota como un alimento. */
export default function RecetaScreen() {
  const styles = useStyles();
  const energy = useEnergy();
  const recipe = useDraft((s) => s.recipe);
  if (!recipe) return <Redirect href="/comida" />;
  const { name, items } = recipe;
  const change = (part: Partial<typeof recipe>) =>
    useDraft.setState({ recipe: { ...recipe, ...part } });
  const portions = Math.min(100, Math.max(1, Math.floor(Number(recipe.portions)) || 1));
  const food = recipeFood({
    id: recipe.id ?? `recipe-${uuid()}`,
    name: name.trim(),
    portions,
    items,
  });
  const each = scaleNutrition(food.per100, food.serving?.amount ?? 100);

  const save = () => {
    saveRecipe({ id: food.id, name: food.name, portions, items });
    useDraft.setState({ recipe: null, open: { food, amount: usualAmount(food) } });
    if (recipe.id) goBack();
    else router.replace('/comida/alimento');
  };

  return (
    <KeyboardAvoidingView behavior="padding" style={styles.root}>
      <Screen withTabBar={false} scroll>
        <BackLink />
        <ScreenHeader title={recipe.id ? 'Tu receta' : 'Nueva receta'} />
        <TextField
          label="Nombre"
          placeholder="Guiso de lentejas"
          maxLength={80}
          value={name}
          onChangeText={(text) => change({ name: text })}
        />
        <TextField
          label="Porciones"
          keyboardType="number-pad"
          maxLength={3}
          value={recipe.portions}
          onChangeText={(text) => change({ portions: text })}
        />
        <Plate title="Ingredientes">
          {items.length > 0 ? (
            <Rows>
              {items.map((item, index) => (
                <FoodRow
                  key={`${item.food.id}-${index}`}
                  food={item.food}
                  amount={item.amount}
                  onPress={() => {
                    useDraft.setState({ open: { ...item, ingredient: index } });
                    router.push('/comida/alimento');
                  }}
                />
              ))}
            </Rows>
          ) : (
            <Text tone="secondary">Súmalos uno por uno y la cuenta se hace sola.</Text>
          )}
          <LightButton
            icon={Plus}
            label="Agregar ingrediente"
            onPress={() => router.push('/comida/agregar')}
          />
        </Plate>
        {items.length > 0 ? (
          <Plate title="Cada porción">
            <View style={styles.energy}>
              <Roll value={energy.show(each.kcal)} variant="big" />
              <Text variant="cardTitle" tone="secondary">
                {energy.unit}
              </Text>
            </View>
            <MacroTrio value={each} />
          </Plate>
        ) : null}
        <PrimaryButton
          label="Guardar receta"
          disabled={name.trim() === '' || items.length === 0}
          onPress={save}
        />
      </Screen>
    </KeyboardAvoidingView>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  root: { flex: 1, backgroundColor: colors.bg },
  energy: { flexDirection: 'row', alignItems: 'baseline', gap: space.sm },
}));
