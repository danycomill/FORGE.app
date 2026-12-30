import { kcalFrom, kcalFromMacros, energyIn, type Food, type Nutrition } from '@forge/shared';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, View } from 'react-native';

import { useDraft } from '@/features/food/draft';
import { useEnergy, usualAmount } from '@/features/food/labels';
import { saveOwnFood, useFood, usePrefs } from '@/lib/food';
import { parseDecimal } from '@/lib/labels';
import { uuid } from '@/lib/workout';
import { BackLink, goBack } from '@/ui/back-link';
import { PrimaryButton } from '@/ui/primary-button';
import { Screen } from '@/ui/screen';
import { ScreenHeader } from '@/ui/screen-header';
import { SegmentedControl } from '@/ui/segmented-control';
import { Text } from '@/ui/text';
import { TextField } from '@/ui/text-field';
import { space } from '@/ui/theme';
import { makeStyles } from '@/ui/theme-provider';

const fields = ['kcal', 'protein', 'carbs', 'fat', 'sugars', 'fiber', 'satFat', 'sodium'] as const;
type Field = (typeof fields)[number];
type Texts = Record<Field, string>;

const units = [
  { value: 'g', label: 'Gramos' },
  { value: 'ml', label: 'Mililitros' },
] as const;

const write = (value: number | undefined) =>
  value === undefined ? '' : String(Math.round(value * 100) / 100).replace('.', ',');

/** Un alimento tuyo: lo que dice la etiqueta, por cada 100. */
export default function CrearScreen() {
  const styles = useStyles();
  const energy = useEnergy();
  const { unit: energyUnit } = usePrefs();
  const params = useLocalSearchParams<{ id?: string; name?: string; barcode?: string }>();
  const before = useFood((s) => s.own.find(({ id }) => id === params.id));
  const [name, setName] = useState(before?.name ?? params.name ?? '');
  const [brand, setBrand] = useState(before?.brand ?? '');
  const [unit, setUnit] = useState<Food['unit']>(before?.unit ?? 'g');
  const [serving, setServing] = useState(write(before?.serving?.amount));
  const [texts, setTexts] = useState<Texts>(() => {
    const per = before?.per100;
    const value = (field: Field) =>
      write(field === 'kcal' && per ? energyIn(per.kcal, energyUnit) : per?.[field]);
    return Object.fromEntries(fields.map((field) => [field, value(field)])) as Texts;
  });

  const number = (field: Field) => parseDecimal(texts[field]);
  const macro = {
    protein: number('protein') ?? 0,
    carbs: number('carbs') ?? 0,
    fat: number('fat') ?? 0,
  };
  const guess = Math.round(kcalFromMacros(macro));
  const typed = number('kcal');
  const kcal = typed === null ? guess : kcalFrom(typed, energyUnit);
  const tooMuch = macro.protein + macro.carbs + macro.fat > 100 && unit === 'g';
  const isValid = name.trim() !== '' && kcal > 0 && kcal <= 1000 && !tooMuch;

  const field = (key: Field, label: string, placeholder = '0') => (
    <View style={styles.flex}>
      <TextField
        label={label}
        placeholder={placeholder}
        keyboardType="decimal-pad"
        maxLength={7}
        value={texts[key]}
        onChangeText={(text) => setTexts((all) => ({ ...all, [key]: text }))}
      />
    </View>
  );

  const save = () => {
    const per100: Nutrition = { kcal, ...macro };
    for (const key of ['sugars', 'fiber', 'satFat', 'sodium'] as const) {
      const value = number(key);
      if (value !== null) per100[key] = value;
    }
    const amount = parseDecimal(serving);
    const barcode = before?.barcode ?? params.barcode;
    const food: Food = {
      id: before?.id ?? `own-${uuid()}`,
      source: 'own',
      name: name.trim(),
      unit,
      per100,
      ...(brand.trim() !== '' && { brand: brand.trim() }),
      ...(amount && { serving: { label: '1 porción', amount } }),
      ...(barcode && { barcode }),
    };
    saveOwnFood(food);
    if (before) {
      useDraft.setState({ open: { food, amount: usualAmount(food) } });
      goBack();
    } else {
      useDraft.setState({ open: { food, amount: usualAmount(food) } });
      router.replace('/comida/alimento');
    }
  };

  return (
    <KeyboardAvoidingView behavior="padding" style={styles.root}>
      <Screen withTabBar={false} scroll>
        <BackLink />
        <ScreenHeader
          title={before ? 'Cambiar alimento' : 'Nuevo alimento'}
          subtitle={params.barcode ? `Código ${params.barcode}` : 'Cópialo de la etiqueta'}
        />
        <TextField label="Nombre" maxLength={80} value={name} onChangeText={setName} />
        <TextField label="Marca (opcional)" maxLength={60} value={brand} onChangeText={setBrand} />
        <SegmentedControl options={units} value={unit} onChange={setUnit} />
        <Text variant="name" accessibilityRole="header" style={styles.section}>
          {`En 100 ${unit}`}
        </Text>
        {field('kcal', `Energía (${energy.unit})`, guess > 0 ? energy.show(guess) : '0')}
        <View style={styles.pair}>
          {field('protein', 'Proteína (g)')}
          {field('carbs', 'Carbos (g)')}
          {field('fat', 'Grasa (g)')}
        </View>
        {tooMuch ? (
          <Text variant="bodySm" tone="danger">
            Los macros suman más de 100 g. Revisa la etiqueta.
          </Text>
        ) : null}
        <View style={styles.pair}>
          {field('sugars', 'Azúcares (g)', '')}
          {field('fiber', 'Fibra (g)', '')}
        </View>
        <View style={styles.pair}>
          {field('satFat', 'Saturada (g)', '')}
          {field('sodium', 'Sodio (mg)', '')}
        </View>
        <TextField
          label={`Una porción (${unit}, opcional)`}
          placeholder="30"
          keyboardType="decimal-pad"
          value={serving}
          onChangeText={setServing}
        />
        <PrimaryButton label="Guardar" disabled={!isValid} onPress={save} />
      </Screen>
    </KeyboardAvoidingView>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  root: { flex: 1, backgroundColor: colors.bg },
  flex: { flex: 1 },
  section: { marginTop: space.sm },
  pair: { flexDirection: 'row', gap: space.md },
}));
