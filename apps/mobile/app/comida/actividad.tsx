import { activityCatalog, activityKcal, kcalFrom } from '@forge/shared';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { say } from '@/features/food/draft';
import { useEnergy } from '@/features/food/labels';
import { useToday } from '@/lib/clock';
import { addActivity, removeActivity, useFood, usePrefs } from '@/lib/food';
import { parseDecimal } from '@/lib/labels';
import { useSession } from '@/lib/session';
import { BackLink, goBack } from '@/ui/back-link';
import { BottomSheet, EmptyState } from '@/ui/feedback';
import { Chip } from '@/ui/pill';
import { PrimaryButton } from '@/ui/primary-button';
import { Roll } from '@/ui/roll';
import { Rows } from '@/ui/rows';
import { Screen } from '@/ui/screen';
import { ScreenHeader } from '@/ui/screen-header';
import { Text } from '@/ui/text';
import { TextField } from '@/ui/text-field';
import { size, space } from '@/ui/theme';
import { makeStyles } from '@/ui/theme-provider';
import { Touch } from '@/ui/touch';

type Activity = { name: string; met: number | null };
/** Para lo que no está en la lista: las calorías se escriben. */
const custom: Activity = { name: 'Otra actividad', met: null };
const MINUTES = [15, 30, 45, 60, 90];

/** Anotar algo que hiciste fuera de Forge. */
export default function ActividadScreen() {
  const styles = useStyles();
  const energy = useEnergy();
  const { unit } = usePrefs();
  const today = useToday();
  const params = useLocalSearchParams<{ date?: string }>();
  const date = params.date ?? today;
  const accountKg = useSession((s) => s.user?.bodyweightKg);
  const kg = useFood((s) => s.profile?.weightKg) ?? accountKg;
  const [picked, setPicked] = useState<Activity>(custom);
  const [open, setOpen] = useState(false);
  const [minutes, setMinutes] = useState('30');
  const [name, setName] = useState('');
  const [typed, setTyped] = useState('');

  const time = Math.min(1440, parseDecimal(minutes) ?? 0);
  const kcal =
    picked.met === null
      ? Math.min(10_000, kcalFrom(parseDecimal(typed) ?? 0, unit))
      : activityKcal(picked.met, kg ?? 0, time);

  const save = () => {
    const title = picked.met === null ? name.trim() || 'Actividad' : picked.name;
    addActivity(date, { name: title, minutes: time, kcal });
    const id = useFood.getState().days[date]?.activities.at(-1)?.id ?? '';
    say(`Anotaste ${title}`, () => removeActivity(date, id));
    setOpen(false);
    goBack();
  };

  return (
    <Screen withTabBar={false} scroll>
      <BackLink />
      <ScreenHeader title="¿Qué hiciste?" subtitle="Lo que entrenas en Forge ya se suma solo." />
      {kg ? (
        <Rows>
          {[...activityCatalog, custom].map((activity) => (
            <Touch
              key={activity.name}
              sink="row"
              accessibilityRole="button"
              onPress={() => {
                setPicked(activity);
                setOpen(true);
              }}
              style={styles.row}
            >
              <Text variant="cardTitle" style={styles.flex}>
                {activity.name}
              </Text>
              {activity.met === null ? null : (
                <Text variant="bodySm" tone="secondary">
                  {`${energy.full(activityKcal(activity.met, kg, 30))} en 30 min`}
                </Text>
              )}
            </Touch>
          ))}
        </Rows>
      ) : (
        <EmptyState
          title="Falta tu peso"
          message="Lo que gastas depende de cuánto pesas."
          action={{ label: 'Anotar mi peso', onPress: () => router.replace('/comida/peso') }}
        />
      )}
      <BottomSheet visible={open} onClose={() => setOpen(false)} title={picked.name}>
        {picked.met === null ? (
          <>
            <TextField label="Qué fue" maxLength={60} value={name} onChangeText={setName} />
            <TextField
              label={`Cuánto gastaste (${energy.unit})`}
              keyboardType="decimal-pad"
              maxLength={6}
              value={typed}
              onChangeText={setTyped}
            />
          </>
        ) : (
          <View style={styles.energy}>
            <Roll value={energy.show(kcal)} variant="timer" />
            <Text variant="cardTitle" tone="secondary">
              {energy.unit}
            </Text>
          </View>
        )}
        <View style={styles.chips}>
          {MINUTES.map((value) => (
            <Chip
              key={value}
              label={`${value} min`}
              selected={time === value}
              onPress={() => setMinutes(String(value))}
            />
          ))}
        </View>
        <TextField
          label="Minutos"
          keyboardType="number-pad"
          maxLength={4}
          value={minutes}
          onChangeText={setMinutes}
        />
        <PrimaryButton heat label="Agregar" disabled={time <= 0 || kcal <= 0} onPress={save} />
      </BottomSheet>
    </Screen>
  );
}

const useStyles = makeStyles(() => ({
  flex: { flex: 1 },
  row: { minHeight: size.cta, flexDirection: 'row', alignItems: 'center', gap: space.md },
  energy: { flexDirection: 'row', alignItems: 'baseline', gap: space.sm },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
}));
