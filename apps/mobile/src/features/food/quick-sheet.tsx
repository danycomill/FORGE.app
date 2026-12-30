import { kcalFrom, type Meal } from '@forge/shared';
import { useState } from 'react';

import { logFood, usePrefs } from '@/lib/food';
import { parseDecimal } from '@/lib/labels';
import { uuid } from '@/lib/workout';
import { BottomSheet } from '@/ui/feedback';
import { PrimaryButton } from '@/ui/primary-button';
import { TextField } from '@/ui/text-field';

import { say } from './draft';
import { mealTargets, useEnergy } from './labels';

const MAX_KCAL = 10_000;

/** Anotar solo cuántas calorías: para cuando no se sabe más que eso. */
export function QuickSheet({
  visible,
  onClose,
  date,
  meal,
}: {
  visible: boolean;
  onClose: () => void;
  date: string;
  meal: Meal;
}) {
  const energy = useEnergy();
  const { unit } = usePrefs();
  const [name, setName] = useState('');
  const [kcal, setKcal] = useState('');
  const value = kcalFrom(parseDecimal(kcal) ?? 0, unit);
  const isValid = value > 0 && value <= MAX_KCAL;
  const save = () => {
    const title = name.trim() || 'Calorías';
    const undo = logFood(date, meal, [
      {
        // Los gramos no se saben: 100 «gramos» son lo que se anotó.
        amount: 100,
        food: {
          id: `quick-${uuid()}`,
          source: 'quick',
          name: title,
          unit: 'g',
          per100: { kcal: value, protein: 0, carbs: 0, fat: 0 },
        },
      },
    ]);
    say(`Anotaste ${title}`, undo);
    setName('');
    setKcal('');
    onClose();
  };
  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      title="Solo calorías"
      message="Suma a tu día, pero no a tus macros."
    >
      <TextField
        label={`Cuántas (${energy.unit})`}
        placeholder="350"
        keyboardType="decimal-pad"
        value={kcal}
        onChangeText={setKcal}
      />
      <TextField
        label="Qué fue (opcional)"
        placeholder="Empanadas"
        maxLength={60}
        value={name}
        onChangeText={setName}
      />
      <PrimaryButton
        heat
        label={`Agregar ${mealTargets[meal]}`}
        disabled={!isValid}
        onPress={save}
      />
    </BottomSheet>
  );
}
