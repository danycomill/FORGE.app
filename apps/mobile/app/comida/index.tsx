import {
  dailyGoal,
  dayNutrition,
  fastProgress,
  formatDay,
  formatKg,
  mealAt,
  meals,
} from '@forge/shared';
import { router, useLocalSearchParams } from 'expo-router';
import {
  Activity,
  CalendarDays,
  ChartNoAxesColumn,
  Dumbbell,
  Settings2,
  Target,
  Timer,
  Weight,
  type LucideIcon,
} from 'lucide-react-native';
import { useState } from 'react';
import { View } from 'react-native';

import { MonthSheet, WeekTanks } from '@/features/food/days';
import { say } from '@/features/food/draft';
import { Fuel } from '@/features/food/fuel';
import { useEnergy } from '@/features/food/labels';
import { MacroTrio } from '@/features/food/macros';
import { MealPlate } from '@/features/food/meal-plate';
import { UndoBar } from '@/features/food/undo-bar';
import { Water } from '@/features/food/water';
import { useNow, useToday } from '@/lib/clock';
import { addActivity, removeActivity, sharesOf, useFood, useFoodDay } from '@/lib/food';
import { useBurned } from '@/lib/food-search';
import { formatClock } from '@/lib/labels';
import { BackLink } from '@/ui/back-link';
import { Brasa } from '@/ui/brasa';
import { IconButton, TextLink } from '@/ui/buttons';
import { Plate } from '@/ui/plate';
import { PrimaryButton } from '@/ui/primary-button';
import { Rows } from '@/ui/rows';
import { Screen } from '@/ui/screen';
import { ScreenHeader } from '@/ui/screen-header';
import { Text } from '@/ui/text';
import { iconSize, size, space } from '@/ui/theme';
import { makeStyles, useTheme } from '@/ui/theme-provider';
import { Touch } from '@/ui/touch';

/** Comida (T-32): el combustible del día. */
export default function ComidaScreen() {
  const styles = useStyles();
  const today = useToday();
  const params = useLocalSearchParams<{ date?: string }>();
  // `null`: hoy, también después de la medianoche.
  const [picked, setPicked] = useState<string | null>(params.date ?? null);
  const [calendar, setCalendar] = useState(false);
  const date = picked ?? today;
  const change = (next: string) => setPicked(next === today ? null : next);

  const profile = useFood((s) => s.profile);
  const prefs = useFood((s) => s.prefs);
  const day = useFoodDay(date);
  const auto = useBurned(date);
  const eaten = dayNutrition(day.entries);
  const burned = [...auto, ...day.activities].reduce((total, { kcal }) => total + kcal, 0);
  const goal = profile ? dailyGoal(profile, date) : null;
  // Un día que ya pasó conserva la meta que tenía.
  const goalKcal = goal ? (day.goalKcal ?? goal.kcal) : null;
  const shares = sharesOf(prefs);
  const shown = meals.filter(
    (meal) => shares[meal] > 0 || day.entries.some((entry) => entry.meal === meal),
  );

  return (
    <View style={styles.root}>
      <Screen withTabBar={false} scroll sky="field" style={styles.screen}>
        <BackLink
          heading={
            date === today ? (
              <Text variant="title" accessibilityRole="header">
                Hoy
              </Text>
            ) : null
          }
          right={
            <>
              <IconButton
                icon={CalendarDays}
                accessibilityLabel="Elegir otro día"
                onPress={() => setCalendar(true)}
              />
              <IconButton
                icon={Settings2}
                accessibilityLabel="Ajustes de Comida"
                onPress={() => router.push('/comida/ajustes')}
              />
            </>
          }
        />
        {date === today && !picked ? null : (
          <ScreenHeader
            title={dayTitle(date)}
            right={
              picked ? <TextLink label="Volver a hoy" onPress={() => setPicked(null)} /> : null
            }
          />
        )}
        <WeekTanks date={date} today={today} onChange={change} />

        {goal && goalKcal ? (
          <Fuel
            eaten={eaten}
            burned={prefs.addBurned ? burned : 0}
            goal={goal}
            goalKcal={goalKcal}
            meals={day.entries.length}
          />
        ) : (
          <Plate>
            <NoGoal>{eaten.kcal > 0 ? <MacroTrio value={eaten} /> : null}</NoGoal>
          </Plate>
        )}

        {shown.map((meal) => (
          <MealPlate
            key={meal}
            meal={meal}
            date={date}
            day={day}
            isNow={date === today && meal === mealAt(new Date().getHours())}
            goalKcal={goalKcal ? Math.round((goalKcal * shares[meal]) / 100) : null}
          />
        ))}

        <Water day={day} date={date} />
        <Moved date={date} auto={auto} />
        <More />
      </Screen>
      <UndoBar />
      {calendar ? (
        <MonthSheet
          visible
          onClose={() => setCalendar(false)}
          date={date}
          today={today}
          onChange={change}
        />
      ) : null}
    </View>
  );
}

/** "martes 29 dic", con mayúscula por ser un título. */
function dayTitle(date: string): string {
  const text = formatDay(new Date(`${date}T12:00:00`));
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/** Todavía no hay meta: se puede anotar igual, pero acá se entiende para qué sirve. */
function NoGoal({ children }: { children: React.ReactNode }) {
  const styles = useStyles();
  return (
    <>
      <View style={styles.noGoal}>
        <View style={styles.flex}>
          <Text variant="name">¿Cuánto necesitas comer?</Text>
          <Text tone="secondary">Seis datos y te lo calculo.</Text>
        </View>
        <Brasa playful size={104} heat="cold" mood="asleep" />
      </View>
      {children}
      <PrimaryButton
        heat
        icon={Target}
        label="Calcular mi meta"
        onPress={() => router.push('/comida/meta')}
      />
    </>
  );
}

/** Lo que gastaste: lo de Forge aparece solo y lo demás se anota. */
function Moved({ date, auto }: { date: string; auto: ReturnType<typeof useBurned> }) {
  const { colors } = useTheme();
  const styles = useStyles();
  const energy = useEnergy();
  const day = useFoodDay(date);
  const row = (
    key: string,
    Icon: LucideIcon,
    name: string,
    detail: string,
    kcal: number,
    right?: React.ReactNode,
  ) => (
    <View key={key} style={styles.moved}>
      <Icon color={colors.text} size={iconSize.button} />
      <View style={styles.flex}>
        <Text variant="cardTitle" numberOfLines={1}>
          {name}
        </Text>
        <Text variant="bodySm" tone="secondary">
          {detail}
        </Text>
      </View>
      <Text variant="value">{`+${energy.show(kcal)}`}</Text>
      {right}
    </View>
  );
  return (
    <Plate
      title="Movimiento"
      aside={
        <TextLink
          label="Agregar"
          accessibilityLabel="Agregar una actividad"
          onPress={() => router.push({ pathname: '/comida/actividad', params: { date } })}
        />
      }
    >
      {auto.length + day.activities.length > 0 ? (
        <Rows>
          {[
            ...auto.map(({ id, name, minutes, kcal }) =>
              row(id, Dumbbell, name, `${minutes} min · en Forge`, kcal),
            ),
            ...day.activities.map((activity) =>
              row(
                activity.id,
                Activity,
                activity.name,
                `${activity.minutes} min`,
                activity.kcal,
                <TextLink
                  label="Quitar"
                  accessibilityLabel={`Quitar ${activity.name}`}
                  onPress={() => {
                    removeActivity(date, activity.id);
                    const { name, minutes, kcal } = activity;
                    say(`Quitaste ${name}`, () => addActivity(date, { name, minutes, kcal }));
                  }}
                />,
              ),
            ),
          ]}
        </Rows>
      ) : (
        <Text variant="bodySm" tone="secondary">
          Tus entrenos y carreras de Forge se suman solos.
        </Text>
      )}
    </Plate>
  );
}

/** A dónde más se va desde acá. */
function More() {
  const weights = useFood((s) => s.weights);
  const fast = useFood((s) => s.fast);
  const last = weights.at(-1);
  return (
    <Plate>
      <Rows>
        <Link
          icon={ChartNoAxesColumn}
          title="Tu progreso"
          detail="Calorías, macros y vitaminas por semana"
          href="/comida/progreso"
        />
        <Link
          icon={Weight}
          title="Tu peso"
          detail={last ? formatKg(last.kg) : 'Anótalo para ver cómo cambia'}
          href="/comida/peso"
        />
        <Link
          icon={Timer}
          title="Ayuno"
          detail={fast ? <FastLeft /> : 'Un reloj para las horas sin comer'}
          href="/comida/ayuno"
        />
      </Rows>
    </Plate>
  );
}

function FastLeft() {
  const fast = useFood((s) => s.fast);
  const now = useNow(1000);
  if (!fast) return null;
  const { done, leftSec } = fastProgress(fast, now);
  return <>{done ? 'Llegaste. Puedes comer' : `Faltan ${formatClock(leftSec)}`}</>;
}

function Link({
  icon: Icon,
  title,
  detail,
  href,
}: {
  icon: LucideIcon;
  title: string;
  detail: React.ReactNode;
  href: '/comida/progreso' | '/comida/peso' | '/comida/ayuno';
}) {
  const { colors } = useTheme();
  const styles = useStyles();
  return (
    <Touch
      sink="row"
      accessibilityRole="button"
      onPress={() => router.push(href)}
      style={styles.link}
    >
      <Icon color={colors.text} size={iconSize.button} />
      <View style={styles.flex}>
        <Text variant="cardTitle">{title}</Text>
        <Text variant="bodySm" tone="secondary">
          {detail}
        </Text>
      </View>
    </Touch>
  );
}

const useStyles = makeStyles(() => ({
  root: { flex: 1 },
  screen: { paddingTop: space.xxl, gap: space.lg, paddingBottom: space.xxxl * 2 },
  flex: { flex: 1 },
  noGoal: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  moved: {
    minHeight: size.cta,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    paddingVertical: space.sm,
  },
  link: {
    minHeight: size.cta + space.sm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.lg,
    paddingVertical: space.sm,
  },
}));
