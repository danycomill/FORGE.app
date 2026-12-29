import { formatMonth, yearHeatmap, type CalendarDay } from '@forge/shared';
import { Snowflake } from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSpring,
} from 'react-native-reanimated';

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
  /** Índice de hoy (0 = lunes). */
  todayIndex: number;
  goal?: { done: number; target: number };
  shields?: number;
};

/** Qué parte de la barra se llena según cuánto entrenaste ese día. */
const FILL = { 1: 0.45, 2: 0.72, 3: 1 } as const;
const DAY_HEIGHT = 72;

function DayFill({ intensity, order }: { intensity: 1 | 2 | 3; order: number }) {
  const { gradients } = useTheme();
  const styles = useStyles();
  const rise = useSharedValue(0);
  useEffect(() => {
    rise.value = withDelay(200 + order * STAGGER, withSpring(FILL[intensity], springs.drop));
  }, [intensity, order, rise]);
  const style = useAnimatedStyle(() => ({
    transform: [{ translateY: (1 - rise.value) * DAY_HEIGHT }],
  }));
  return (
    <Animated.View style={[styles.fill, style]}>
      <LinearGradient
        colors={[gradients.heat[4], gradients.heat[3], gradients.heat[2]]}
        style={StyleSheet.absoluteFill}
      />
    </Animated.View>
  );
}

/** La semana: siete barras de acero que se calientan de abajo hacia arriba, la meta y los escudos. */
export function WeekStrip({ days, todayIndex, goal, shields }: WeekStripProps) {
  const { colors } = useTheme();
  const styles = useStyles();

  return (
    <View style={styles.weekBlock}>
      <View style={styles.header}>
        <Text variant="name" accessibilityRole="header">
          {goal
            ? `${goal.done} de ${goal.target} ${goal.target === 1 ? 'día' : 'días'} esta semana`
            : 'Esta semana'}
        </Text>
        {shields !== undefined ? (
          <View style={styles.shields}>
            <Snowflake color={colors.ice} size={iconSize.inline} />
            <Text variant="label" tone="ice">
              {shields} {shields === 1 ? 'escudo' : 'escudos'}
            </Text>
          </View>
        ) : null}
      </View>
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
              <View
                style={[
                  styles.bar,
                  day.kind === 'frozen' && styles.frozen,
                  day.kind === 'today' && styles.today,
                ]}
              >
                {day.kind === 'trained' ? (
                  <DayFill intensity={day.intensity} order={index} />
                ) : null}
                {day.kind === 'frozen' ? (
                  <View style={styles.mark}>
                    <Snowflake color={colors.ice} size={iconSize.inline} />
                  </View>
                ) : null}
              </View>
              <Text variant="caption" tone={index === todayIndex ? 'primary' : 'tertiary'}>
                {name[0]}
              </Text>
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
  weekBlock: { gap: space.lg },
  week: { flexDirection: 'row', gap: space.sm },
  day: { flex: 1, alignItems: 'center', gap: space.sm },
  bar: {
    alignSelf: 'stretch',
    height: DAY_HEIGHT,
    overflow: 'hidden',
    borderRadius: radius.small,
    backgroundColor: colors.control,
  },
  // Más alta que la barra: al caer no deja ver el fondo.
  fill: { position: 'absolute', left: 0, right: 0, top: 0, height: DAY_HEIGHT * 1.3 },
  frozen: { backgroundColor: colors.iceSurface },
  today: { borderWidth: 1.5, borderColor: colors.fire, backgroundColor: 'transparent' },
  mark: { flex: 1, alignItems: 'center', justifyContent: 'center' },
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
