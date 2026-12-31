import { formatMonth, yearHeatmap, type CalendarDay } from '@forge/shared';
import { Snowflake } from 'lucide-react-native';
import { useEffect, useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSpring,
} from 'react-native-reanimated';

import { Emblem } from './emblem';
import { springs, STAGGER } from './motion';

import { Text } from './text';
import { iconSize, radius, size, space } from './theme';
import { makeStyles, useTheme } from './theme-provider';

/** Estado de un día: intensidad 1-3, congelado (escudo), hoy pendiente o vacío. */
export type DayCell =
  | { kind: 'trained'; intensity: 1 | 2 | 3 }
  | { kind: 'frozen' }
  | { kind: 'today' }
  | { kind: 'empty' };

const DAYS = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'] as const;

/** Cómo lee cada celda un lector de pantalla. */
const cellLabels: Record<DayCell['kind'], string> = {
  trained: 'entrenaste',
  frozen: 'congelado con un escudo',
  today: 'hoy, falta entrenar',
  empty: 'sin entreno',
};

type WeekStripProps = {
  days: readonly DayCell[];
  /** El número de cada día en el mes. */
  dates?: readonly number[];
  /** Índice de hoy (0 = lunes). */
  todayIndex: number;
  goal?: { done: number; target: number };
  shields?: number;
};

/** Cuánto se enciende un día según lo que moviste. En oscuro, un paso más: el número tiene que leerse. */
const LEVEL = { light: { 1: 2, 2: 3, 3: 3 }, dark: { 1: 3, 2: 3, 3: 4 } } as const;

/** El círculo de un día. Los entrenados se encienden de a uno. */
function Day({
  day,
  date,
  today,
  order,
}: {
  day: DayCell;
  date?: number;
  today: boolean;
  order: number;
}) {
  const { scheme, colors, gradients } = useTheme();
  const styles = useStyles();
  const lit = useSharedValue(0);
  const trained = day.kind === 'trained';
  useEffect(() => {
    lit.value = trained ? withDelay(200 + order * STAGGER, withSpring(1, springs.pop)) : 0;
  }, [lit, order, trained]);
  const style = useAnimatedStyle(() => ({
    opacity: Math.min(1, lit.value * 2),
    transform: [{ scale: 0.6 + lit.value * 0.4 }],
  }));
  return (
    <View style={[styles.circle, day.kind === 'frozen' && styles.frozen, today && styles.today]}>
      {trained ? (
        <Animated.View
          style={[
            styles.fill,
            { backgroundColor: gradients.heat[LEVEL[scheme][day.intensity]] },
            style,
          ]}
        />
      ) : null}
      {day.kind === 'frozen' ? (
        <Snowflake color={colors.ice} size={iconSize.row} />
      ) : (
        <Text
          variant="value"
          tone={trained ? undefined : today ? 'primary' : 'tertiary'}
          maxFontSizeMultiplier={1.2}
          style={trained && styles.onHeat}
        >
          {date ?? (trained ? '✓' : '')}
        </Text>
      )}
    </View>
  );
}

/** La semana: siete días en círculo, encendidos los que entrenaste, la meta y los escudos. */
export function WeekStrip({ days, dates, todayIndex, goal, shields }: WeekStripProps) {
  const { colors } = useTheme();
  const styles = useStyles();

  return (
    <View style={styles.weekBlock}>
      <View style={styles.header}>
        <Text variant="cardTitle" accessibilityRole="header">
          {goal
            ? `${goal.done} de ${goal.target} ${goal.target === 1 ? 'día' : 'días'} esta semana`
            : 'Esta semana'}
        </Text>
        {shields !== undefined ? (
          <View style={styles.shields}>
            <Emblem bare name="shield" size={24} />
            <Text variant="label" tone="ice">
              {shields} {shields === 1 ? 'escudo' : 'escudos'}
            </Text>
          </View>
        ) : null}
      </View>
      {goal ? (
        <View style={styles.week}>
          {Array.from({ length: goal.target }, (_, index) => (
            <View
              key={index}
              style={{
                flex: 1,
                height: 6,
                borderRadius: 6,
                backgroundColor: index < goal.done ? colors.heat : colors.track,
              }}
            />
          ))}
        </View>
      ) : null}
      <View style={styles.week}>
        {DAYS.map((name, index) => {
          const day = days[index] ?? { kind: 'empty' };
          return (
            <View
              key={name}
              accessible
              accessibilityLabel={`${name}: ${cellLabels[day.kind]}`}
              style={styles.day}
            >
              <Text variant="caption" tone={index === todayIndex ? 'primary' : 'tertiary'}>
                {name[0]}
              </Text>
              <Day day={day} date={dates?.[index]} today={index === todayIndex} order={index} />
            </View>
          );
        })}
      </View>
    </View>
  );
}

type YearHeatmapProps = {
  /** "312 entrenos en 2026". */
  title: string;
  /** Días con actividad, del más viejo al más nuevo (`userStats.calendar`). */
  calendar: readonly CalendarDay[];
  /** Hoy en la zona horaria de esa persona: la última semana es la suya. */
  today: string;
};

/** Separación mínima entre semanas. Lo que sobra de ancho se reparte entre todas. */
const MIN_WEEK_GAP = 2.5;
const YEAR_ROW_GAP = 2.2;

/**
 * Calendario día a día (pantalla 08): una columna por semana, tantas como entren en el ancho, con el
 * rango de meses y la leyenda "Menos … Más".
 */
export function YearHeatmap({ title, calendar, today }: YearHeatmapProps) {
  const { gradients } = useTheme();
  const styles = useStyles();
  const [width, setWidth] = useState(0);
  const columns = Math.floor((width + MIN_WEEK_GAP) / (size.yearCell + MIN_WEEK_GAP));
  const year = useMemo(
    () => (columns > 0 ? yearHeatmap(calendar, today, columns) : null),
    [calendar, today, columns],
  );
  const range = year ? `${formatMonth(year.from)} → ${formatMonth(year.to)}` : ' ';
  const trainedDays = year?.weeks.flat().filter((level) => level > 0).length ?? 0;

  return (
    <View style={styles.yearBlock}>
      <View style={styles.header}>
        <Text variant="cardTitle" style={styles.shrink}>
          {title}
        </Text>
        <Text variant="caption" tone="secondary" accessible={false}>
          {range}
        </Text>
      </View>
      <View
        accessible
        accessibilityLabel={`Calendario de las últimas ${columns} semanas: ${trainedDays} ${trainedDays === 1 ? 'día entrenado' : 'días entrenados'}`}
        onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
        style={styles.year}
      >
        {year?.weeks.map((week, w) => (
          <View key={w} style={styles.yearWeek}>
            {week.map((level, d) => (
              <View key={d} style={[styles.yearCell, { backgroundColor: gradients.heat[level] }]} />
            ))}
          </View>
        ))}
      </View>
      <View style={styles.legend} accessible accessibilityLabel="Menos a más kilos por día">
        <Text variant="tab" tone="tertiary">
          Menos
        </Text>
        {gradients.heat.map((color) => (
          <View key={color} style={[styles.yearCell, { backgroundColor: color }]} />
        ))}
        <Text variant="tab" tone="tertiary">
          Más
        </Text>
      </View>
    </View>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  header: {
    flexDirection: 'row',
    // Con letra grande los escudos no entran al lado de la meta: bajan.
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space.sm,
  },
  shields: { flexDirection: 'row', alignItems: 'center', gap: space.xs + 2 },
  weekBlock: { gap: space.md },
  week: { flexDirection: 'row', gap: space.xs + 2 },
  day: { flex: 1, alignItems: 'center', gap: space.xs },
  circle: {
    width: '100%',
    maxWidth: 44,
    aspectRatio: 1,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    borderRadius: radius.small,
    backgroundColor: colors.control,
  },
  fill: { ...StyleSheet.absoluteFill, borderRadius: radius.small },
  onHeat: { color: colors.onHeat },
  frozen: { backgroundColor: colors.iceSurface },
  today: { borderWidth: 2, borderColor: colors.heat },
  yearBlock: { gap: space.md },
  shrink: { flexShrink: 1 },
  year: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    // El alto final, para que la pantalla no salte cuando se mide el ancho.
    minHeight: size.yearCell * 7 + YEAR_ROW_GAP * 6,
  },
  yearWeek: { gap: YEAR_ROW_GAP },
  yearCell: { width: size.yearCell, height: size.yearCell, borderRadius: radius.cell },
  legend: { flexDirection: 'row', alignItems: 'center', gap: space.xs },
}));
