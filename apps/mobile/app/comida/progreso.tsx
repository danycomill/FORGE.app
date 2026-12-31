import { Brasa } from '@/ui/brasa';
import {
  ageOn,
  averageNutrition,
  dailyGoal,
  dayNutrition,
  daysBetween,
  lastDays,
  loggedStreak,
  macroGoals,
  referenceIntake,
} from '@forge/shared';
import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { goalOf } from '@/features/food/days';
import { formatNutrient, nutrientLabels, otherNutrients, useEnergy } from '@/features/food/labels';
import { Fill, MacroTrio } from '@/features/food/macros';
import { useToday } from '@/lib/clock';
import { useFood } from '@/lib/food';
import { plural } from '@/lib/labels';
import { BackLink } from '@/ui/back-link';
import { EmptyState } from '@/ui/feedback';
import { Plate } from '@/ui/plate';
import { Roll } from '@/ui/roll';
import { Screen } from '@/ui/screen';
import { ScreenHeader } from '@/ui/screen-header';
import { SegmentedControl } from '@/ui/segmented-control';
import { Text } from '@/ui/text';
import { radius, space } from '@/ui/theme';
import { makeStyles, useTheme } from '@/ui/theme-provider';

const ranges = [
  { value: '7', label: '7 días' },
  { value: '30', label: '30 días' },
  { value: '90', label: '90 días' },
  { value: 'all', label: 'Todo' },
] as const;
type Range = (typeof ranges)[number]['value'];

/** En más de estas barras el dedo no distingue una: se juntan varios días en cada una. */
const MAX_BARS = 30;

/** Cómo vienes comiendo: calorías por día, macros y lo demás, en promedio (T-32). */
export default function ProgresoScreen() {
  const styles = useStyles();
  const energy = useEnergy();
  const today = useToday();
  const days = useFood((s) => s.days);
  const profile = useFood((s) => s.profile);
  const [range, setRange] = useState<Range>('7');

  const first = Object.keys(days).sort()[0] ?? today;
  const count = range === 'all' ? Math.max(7, daysBetween(first, today) + 1) : Number(range);
  const list = lastDays(days, today, count);
  const logged = list.flatMap(({ day }) => day ?? []);
  const average = averageNutrition(logged);
  const goal = profile ? dailyGoal(profile, today) : null;
  const streak = loggedStreak(days, today);
  // Acertar es quedar a menos de un 10 %: contar calorías nunca es más exacto que eso.
  const hits = list.filter(({ date, day }) => {
    const target = day && goalOf(day, profile, date);
    return target && Math.abs(dayNutrition(day.entries).kcal / target - 1) <= 0.1;
  }).length;

  return (
    <Screen withTabBar={false} scroll sky="field">
      <BackLink />
      <ScreenHeader title="Tu progreso" />
      <SegmentedControl options={ranges} value={range} onChange={setRange} />
      {average ? (
        <>
          <Plate>
            <View style={styles.overview}>
              <View style={{ flex: 1 }}>
                <Text variant="label" tone="secondary">
                  En promedio, por día
                </Text>
                <View style={styles.energy}>
                  <Roll value={energy.show(average.kcal)} variant="timer" scale={0.79} />
                  <Text variant="cardTitle" tone="secondary">
                    {energy.unit}
                  </Text>
                </View>
              </View>
              <Brasa pose="chef" heat="hot" size={78} playful />
            </View>
            <Bars list={list} goal={goal?.kcal ?? null} />
            <View style={styles.facts}>
              <Fact value={String(logged.length)} label="días anotados" />
              {goal ? <Fact value={String(hits)} label="cerca de tu meta" /> : null}
              <Fact value={String(streak)} label={streak === 1 ? 'día seguido' : 'días seguidos'} />
            </View>
          </Plate>
          <Plate title="Macros">
            <MacroTrio
              value={average}
              goal={profile && goal ? macroGoals(goal.kcal, profile.split) : undefined}
            />
          </Plate>
          <Plate title="Fibra, vitaminas y minerales">
            <View style={styles.nutrients}>
              {otherNutrients.map((key, index) => {
                const value = average[key];
                if (value === undefined) return null;
                const { label, unit } = nutrientLabels[key] ?? { label: key, unit: '' };
                const reference =
                  profile && goal
                    ? referenceIntake(key, {
                        sex: profile.sex,
                        age: ageOn(profile.birthDate, today),
                        kcal: goal.kcal,
                      })
                    : null;
                return (
                  <Nutrient
                    key={key}
                    order={index}
                    label={label}
                    value={`${formatNutrient(value)} ${unit}`}
                    share={reference ? value / reference.amount : null}
                    detail={
                      reference
                        ? `${reference.limit ? 'hasta' : 'de'} ${formatNutrient(reference.amount)}`
                        : null
                    }
                    over={reference?.limit === true && value > reference.amount}
                  />
                );
              })}
            </View>
            <Text variant="caption" tone="secondary">
              No todos los productos dicen sus vitaminas y minerales: puede ser más de lo que se ve.
            </Text>
          </Plate>
        </>
      ) : (
        <EmptyState
          title="Todavía no hay nada que contar"
          message={`Anota lo que comes y en ${plural(3, 'día', 'días')} vas a ver cómo vienes.`}
          action={{ label: 'Anotar algo', onPress: () => router.push('/comida/agregar') }}
        />
      )}
    </Screen>
  );
}

const CHART = 148;
/** De arriba abajo: la proteína es la base. */
const barMacros = ['fat', 'carbs', 'protein'] as const;

/** Una barra por día, partida por macros y con la meta cruzada. Un día sin anotar queda vacío. */
function Bars({ list, goal }: { list: ReturnType<typeof lastDays>; goal: number | null }) {
  const { colors } = useTheme();
  const styles = useStyles();
  const energy = useEnergy();
  const size = Math.ceil(list.length / MAX_BARS);
  const bars = Array.from({ length: Math.ceil(list.length / size) }, (_, index) => {
    const part = list.slice(index * size, (index + 1) * size).flatMap(({ day }) => day ?? []);
    return averageNutrition(part);
  });
  const max = Math.max(goal ?? 0, ...bars.map((bar) => bar?.kcal ?? 0), 1) * 1.08;
  return (
    <View
      accessible
      accessibilityLabel={bars.flatMap((bar) => (bar ? energy.full(bar.kcal) : [])).join(', ')}
      style={styles.chart}
    >
      {bars.map((bar, index) => (
        <View
          key={index}
          style={[
            styles.bar,
            {
              height: bar ? Math.max(4, (bar.kcal / max) * CHART) : 3,
              borderRadius: bars.length > 14 ? radius.cell : radius.small - 2,
            },
          ]}
        >
          {bar
            ? barMacros.map((macro) => (
                <View
                  key={macro}
                  style={{
                    flex: bar[macro] * (macro === 'fat' ? 9 : 4),
                    backgroundColor: colors[macro],
                  }}
                />
              ))
            : null}
        </View>
      ))}
      {goal ? (
        <View pointerEvents="none" style={[styles.goal, { bottom: (goal / max) * CHART }]}>
          <View style={styles.dash} />
          <Text variant="caption" tone="secondary" style={styles.goalText}>
            {`Meta ${energy.show(goal)}`}
          </Text>
        </View>
      ) : null}
    </View>
  );
}

function Fact({ value, label }: { value: string; label: string }) {
  const styles = useStyles();
  return (
    <View accessible style={styles.fact}>
      <Text variant="stat">{value}</Text>
      <Text variant="caption" tone="secondary">
        {label}
      </Text>
    </View>
  );
}

function Nutrient({
  label,
  value,
  detail,
  share,
  over,
  order,
}: {
  label: string;
  value: string;
  detail: string | null;
  share: number | null;
  over: boolean;
  order: number;
}) {
  const { colors } = useTheme();
  const styles = useStyles();
  return (
    <View accessible style={styles.nutrient}>
      <View style={styles.nutrientTop}>
        <Text variant="label" style={styles.flex}>
          {label}
        </Text>
        <Text variant="label" tone={over ? 'danger' : 'primary'}>
          {value}
        </Text>
        {detail ? (
          <Text variant="label" tone="secondary">
            {detail}
          </Text>
        ) : null}
      </View>
      {share !== null ? (
        <Fill share={share} order={order} height={6} color={over ? colors.danger : colors.fat} />
      ) : null}
    </View>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  flex: { flex: 1 },
  overview: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  energy: { flexWrap: 'wrap', flexDirection: 'row', alignItems: 'baseline', gap: space.sm },
  chart: { height: CHART, flexDirection: 'row', alignItems: 'flex-end', gap: 4 },
  bar: { flex: 1, gap: 1, overflow: 'hidden', backgroundColor: colors.track },
  goal: { position: 'absolute', left: 0, right: 0, height: 0 },
  dash: { borderTopWidth: 1.5, borderStyle: 'dashed', borderColor: colors.text, opacity: 0.45 },
  goalText: {
    position: 'absolute',
    right: 0,
    bottom: 3,
    paddingHorizontal: space.xs,
    borderRadius: radius.cell,
    backgroundColor: colors.surface,
  },
  facts: { flexDirection: 'row', gap: space.lg },
  fact: { flex: 1 },
  nutrients: { gap: space.lg },
  nutrient: { gap: space.xs + 2 },
  nutrientTop: { flexDirection: 'row', gap: space.xs + 2 },
}));
