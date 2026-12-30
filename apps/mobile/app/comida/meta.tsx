import {
  activityLevels,
  ageOn,
  canLose,
  dailyGoal,
  defaultSplit,
  formatKg,
  formatNumber,
  macros,
  minTargetKg,
  nutritionProfileSchema,
  weeklyRates,
  weeksToTarget,
  type MacroSplit,
  type NutritionProfile,
  type Sex,
  type WeightGoal,
} from '@forge/shared';
import { Check } from 'lucide-react-native';
import { useState } from 'react';
import { KeyboardAvoidingView, View } from 'react-native';

import { activityLabels, macroLabels, useEnergy } from '@/features/food/labels';
import { MacroTrio } from '@/features/food/macros';
import { useToday } from '@/lib/clock';
import { saveProfile, useFood } from '@/lib/food';
import { parseDecimal, plural } from '@/lib/labels';
import { useSession } from '@/lib/session';
import { useUpdateMe } from '@/lib/users';
import { BackLink, goBack } from '@/ui/back-link';
import { Chip } from '@/ui/pill';
import { Plate } from '@/ui/plate';
import { PrimaryButton } from '@/ui/primary-button';
import { Roll } from '@/ui/roll';
import { Rows } from '@/ui/rows';
import { Screen } from '@/ui/screen';
import { ScreenHeader } from '@/ui/screen-header';
import { SegmentedControl } from '@/ui/segmented-control';
import { Text } from '@/ui/text';
import { TextField } from '@/ui/text-field';
import { iconSize, size, space } from '@/ui/theme';
import { makeStyles, useTheme } from '@/ui/theme-provider';
import { Touch } from '@/ui/touch';

const sexes = [
  { value: 'female', label: 'Mujer' },
  { value: 'male', label: 'Hombre' },
  { value: 'other', label: 'Prefiero no decir' },
] as const satisfies readonly { value: Sex; label: string }[];
const goals = [
  { value: 'lose', label: 'Bajar' },
  { value: 'keep', label: 'Mantener' },
  { value: 'gain', label: 'Subir' },
] as const satisfies readonly { value: WeightGoal; label: string }[];
const splits: readonly { label: string; split: MacroSplit }[] = [
  { label: 'Equilibrado', split: defaultSplit },
  { label: 'Más proteína', split: { protein: 35, carbs: 35, fat: 30 } },
  { label: 'Más carbos', split: { protein: 20, carbs: 55, fat: 25 } },
  { label: 'Menos carbos', split: { protein: 30, carbs: 25, fat: 45 } },
];

const MIN_AGE = 13;
const write = (value: number | null | undefined) => (value ? String(value).replace('.', ',') : '');

/** "26/04/2004", poniendo las barras mientras se escribe. */
const typeDate = (text: string): string => {
  const digits = text.replace(/\D/g, '').slice(0, 8);
  return [digits.slice(0, 2), digits.slice(2, 4), digits.slice(4)].filter(Boolean).join('/');
};
const toIso = (text: string): string | null => {
  const [day = '', month = '', year = ''] = text.split('/');
  if (year.length !== 4) return null;
  const iso = `${year}-${month}-${day}`;
  const date = new Date(`${iso}T00:00:00.000Z`);
  // El 31 de febrero se corre a marzo: no es una fecha.
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(iso) ? iso : null;
};
const fromIso = (iso: string): string => iso.split('-').reverse().join('/');

/** Cuánto necesitas comer. La cuenta se ve abajo mientras completas. */
export default function MetaScreen() {
  const { colors } = useTheme();
  const styles = useStyles();
  const energy = useEnergy();
  const today = useToday();
  const before = useFood((s) => s.profile);
  const accountKg = useSession((s) => s.user?.bodyweightKg);
  const updateMe = useUpdateMe();
  const [sex, setSex] = useState<Sex>(before?.sex ?? 'female');
  const [birth, setBirth] = useState(before ? fromIso(before.birthDate) : '');
  const [height, setHeight] = useState(write(before?.heightCm));
  const [weight, setWeight] = useState(write(before?.weightKg ?? accountKg));
  const [activity, setActivity] = useState(before?.activity ?? 'sedentary');
  const [goal, setGoal] = useState<WeightGoal>(before?.goal ?? 'keep');
  const [weeklyKg, setWeeklyKg] = useState(before?.weeklyKg ?? 0.25);
  const [target, setTarget] = useState(write(before?.targetKg));
  const [split, setSplit] = useState<MacroSplit>(before?.split ?? defaultSplit);
  const [adjust, setAdjust] = useState(before?.adjustKcal ?? 0);

  const birthDate = toIso(birth);
  const age = birthDate ? ageOn(birthDate, today) : null;
  const heightCm = parseDecimal(height) ?? 0;
  const weightKg = parseDecimal(weight) ?? 0;
  const targetKg = goal === 'keep' ? null : parseDecimal(target);
  const draft: NutritionProfile = {
    sex,
    birthDate: birthDate ?? '',
    heightCm,
    weightKg,
    activity,
    goal,
    weeklyKg: goal === 'keep' ? 0 : weeklyKg,
    targetKg,
    adjustKcal: adjust,
    split,
  };
  const isOld = age !== null && age >= MIN_AGE && age < 110;
  const isReady = isOld && nutritionProfileSchema.safeParse(draft).success;
  const losing = goal === 'lose' && isReady;
  const blocked = losing && !canLose(draft, age);
  const lowest = minTargetKg(heightCm);
  const targetError =
    targetKg === null || !isReady
      ? undefined
      : goal === 'lose' && targetKg >= weightKg
        ? 'Tiene que ser menos de lo que pesas hoy.'
        : goal === 'gain' && targetKg <= weightKg
          ? 'Tiene que ser más de lo que pesas hoy.'
          : targetKg < lowest
            ? `Para tu altura, menos de ${formatKg(lowest)} no es saludable.`
            : undefined;
  const result = isReady ? dailyGoal(draft, today) : null;
  const weeks = isReady && !blocked && !targetError ? weeksToTarget(draft) : null;

  const save = () => {
    saveProfile(draft);
    // El mismo peso que usan los rankings. Sin señal, queda en el teléfono y no pasa nada.
    if (weightKg !== accountKg) updateMe.mutate({ bodyweightKg: weightKg });
    goBack();
  };

  return (
    <KeyboardAvoidingView behavior="padding" style={styles.root}>
      <Screen withTabBar={false} scroll sky="ember">
        <BackLink />
        <ScreenHeader
          title="Tu meta"
          subtitle="Estos datos quedan en tu teléfono. Tu peso también va a tu cuenta."
        />

        <View style={styles.block}>
          <SegmentedControl options={sexes} value={sex} onChange={setSex} />
          <TextField
            label="Fecha de nacimiento"
            placeholder="DD/MM/AAAA"
            keyboardType="number-pad"
            maxLength={10}
            value={birth}
            onChangeText={(text) => setBirth(typeDate(text))}
            error={
              birth.length === 10 && !isOld
                ? birthDate && age !== null && age < MIN_AGE
                  ? `Comida es para mayores de ${MIN_AGE} años.`
                  : 'Esa fecha no existe.'
                : undefined
            }
          />
          <View style={styles.pair}>
            <View style={styles.flex}>
              <TextField
                label="Altura (cm)"
                placeholder="170"
                keyboardType="decimal-pad"
                maxLength={5}
                value={height}
                onChangeText={setHeight}
              />
            </View>
            <View style={styles.flex}>
              <TextField
                label="Peso (kg)"
                placeholder="70"
                keyboardType="decimal-pad"
                maxLength={5}
                value={weight}
                onChangeText={setWeight}
              />
            </View>
          </View>
        </View>

        <Plate title="Un día normal">
          <Text variant="bodySm" tone="secondary" style={styles.under}>
            Sin contar los entrenos: esos se suman solos.
          </Text>
          <View accessibilityRole="radiogroup">
            <Rows>
              {activityLevels.map((level) => (
                <Touch
                  key={level}
                  sink="row"
                  accessibilityRole="radio"
                  accessibilityState={{ checked: activity === level }}
                  onPress={() => setActivity(level)}
                  style={styles.option}
                >
                  <View style={styles.flex}>
                    <Text variant="cardTitle">{activityLabels[level].title}</Text>
                    <Text variant="bodySm" tone="secondary">
                      {activityLabels[level].detail}
                    </Text>
                  </View>
                  {activity === level ? <Check color={colors.fire} size={iconSize.tab} /> : null}
                </Touch>
              ))}
            </Rows>
          </View>
        </Plate>

        <View style={styles.block}>
          <Text variant="name" accessibilityRole="header">
            Tu peso
          </Text>
          <SegmentedControl
            options={goals}
            value={goal}
            onChange={(next) => {
              setGoal(next);
              if (next !== 'keep' && !weeklyRates[next].includes(weeklyKg)) setWeeklyKg(0.25);
            }}
          />
          {goal !== 'keep' ? (
            <>
              <View style={styles.chips}>
                {weeklyRates[goal].map((rate) => (
                  <Chip
                    key={rate}
                    label={`${formatNumber(rate, 2)} kg por semana`}
                    selected={rate === weeklyKg}
                    onPress={() => setWeeklyKg(rate)}
                  />
                ))}
              </View>
              <TextField
                label="Hasta cuánto (kg, opcional)"
                keyboardType="decimal-pad"
                maxLength={5}
                value={target}
                onChangeText={setTarget}
                error={targetError}
              />
            </>
          ) : null}
        </View>

        <View style={styles.block}>
          <Text variant="name" accessibilityRole="header">
            Tus macros
          </Text>
          <View style={styles.chips}>
            {splits.map((option) => (
              <Chip
                key={option.label}
                label={option.label}
                selected={macros.every((macro) => option.split[macro] === split[macro])}
                onPress={() => setSplit(option.split)}
              />
            ))}
          </View>
          <Text variant="bodySm" tone="secondary">
            {macros.map((macro) => `${macroLabels[macro]} ${split[macro]} %`).join(' · ')}
          </Text>
        </View>

        <Plate hot={result !== null}>
          {result ? (
            <>
              <View>
                <Text variant="label" tone="secondary">
                  Por día
                </Text>
                <View style={styles.energy}>
                  <Roll value={energy.show(result.kcal)} variant="timer" />
                  <Text variant="cardTitle" tone="secondary">
                    {energy.unit}
                  </Text>
                </View>
                <Text variant="bodySm" tone="secondary">
                  {`Para mantenerte necesitas ${energy.full(result.maintenance)}.`}
                  {weeks ? ` A este ritmo, llegas en ${plural(weeks, 'semana', 'semanas')}.` : ''}
                </Text>
              </View>
              <MacroTrio value={result.macros} />
              <View style={styles.chips}>
                <Chip label="−50" onPress={() => setAdjust(Math.max(-1000, adjust - 50))} />
                <Chip label="+50" onPress={() => setAdjust(Math.min(1000, adjust + 50))} />
                {adjust !== 0 ? (
                  <Chip
                    label={`Quitar ajuste (${adjust > 0 ? '+' : '−'}${energy.show(Math.abs(adjust))})`}
                    onPress={() => setAdjust(0)}
                  />
                ) : null}
              </View>
            </>
          ) : (
            <Text tone="secondary">Completa tu fecha de nacimiento, altura y peso.</Text>
          )}
        </Plate>
        {blocked ? (
          <Text variant="bodySm" tone="secondary">
            {age < 18
              ? 'Antes de los 18 Forge no propone comer menos: tu meta es la de mantenerte.'
              : 'Tu peso ya es bajo para tu altura: tu meta es la de mantenerte.'}
          </Text>
        ) : result?.floored ? (
          <Text variant="bodySm" tone="secondary">
            La cuenta daba menos. Este es el mínimo que propone Forge: para comer menos, habla antes
            con un profesional.
          </Text>
        ) : null}
        <PrimaryButton
          heat
          label="Guardar"
          disabled={!isReady || targetError !== undefined}
          onPress={save}
        />
        <Text variant="caption" tone="secondary">
          Es una estimación con las fórmulas del Institute of Medicine. No reemplaza a un
          profesional: consúltalo si estás embarazada, amamantas o tienes alguna condición.
        </Text>
      </Screen>
    </KeyboardAvoidingView>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  root: { flex: 1, backgroundColor: colors.bg },
  flex: { flex: 1 },
  block: { gap: space.md },
  pair: { flexDirection: 'row', gap: space.md },
  under: { marginTop: -space.md },
  option: {
    minHeight: size.cta + space.sm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    paddingVertical: space.sm,
  },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  energy: { flexDirection: 'row', alignItems: 'baseline', gap: space.sm },
}));
