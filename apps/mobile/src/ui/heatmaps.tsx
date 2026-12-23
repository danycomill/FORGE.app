import { formatMonth, yearHeatmap, type CalendarDay } from '@forge/shared';
import { Plus, Snowflake } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { View } from 'react-native';

import { Card } from './card';
import { Pill } from './pill';
import { Text } from './text';
import { fonts, iconSize, iconStroke, radius, size, space } from './theme';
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
  title?: string;
  days: readonly DayCell[];
  /** Índice de hoy (0 = lunes): su letra va en `fire`. */
  todayIndex: number;
  goal?: { done: number; target: number };
  shields?: number;
};

/** Card de la semana: pills de meta y escudos + 7 celdas de día (pantalla 01). */
export function WeekStrip({
  title = 'Esta semana',
  days,
  todayIndex,
  goal,
  shields,
}: WeekStripProps) {
  const { colors, gradients } = useTheme();
  const styles = useStyles();

  return (
    <Card>
      <View style={styles.header}>
        <Text variant="cardTitle">{title}</Text>
        <View style={styles.pills}>
          {goal ? <Pill label={`${goal.done}/${goal.target} meta`} tone="muted" small /> : null}
          {shields !== undefined ? (
            <Pill
              label={`×${shields} ${shields === 1 ? 'escudo' : 'escudos'}`}
              icon={Snowflake}
              tone="ice"
              small
            />
          ) : null}
        </View>
      </View>
      <View style={styles.week}>
        {DAYS.map((name, index) => {
          const day = days[index] ?? { kind: 'empty' };
          const isToday = index === todayIndex;
          return (
            <View
              key={name}
              accessible
              accessibilityLabel={`${name}: ${cellLabels[day.kind]}`}
              style={styles.day}
            >
              <View
                style={[
                  styles.cell,
                  // La semana usa los tres tonos altos del mapa: brasa, naranja y ámbar.
                  day.kind === 'trained' && { backgroundColor: gradients.heat[day.intensity + 1] },
                  day.kind === 'frozen' && styles.frozen,
                  day.kind === 'today' && styles.today,
                ]}
              >
                {day.kind === 'frozen' ? (
                  <Snowflake color={colors.ice} size={iconSize.pill} />
                ) : null}
                {day.kind === 'today' ? (
                  <Plus color={colors.fire} size={iconSize.pill} strokeWidth={iconStroke.bold} />
                ) : null}
              </View>
              <Text
                variant="bodySm"
                tone={isToday ? 'fire' : 'secondary'}
                style={isToday ? styles.todayLetter : styles.letter}
              >
                {name[0]}
              </Text>
            </View>
          );
        })}
      </View>
    </Card>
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
    <Card>
      <View style={styles.header}>
        <Text variant="sectionTitle" style={styles.shrink}>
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
    </Card>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  header: {
    flexDirection: 'row',
    // Con letra grande las pastillas no entran al lado del título: bajan.
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space.sm,
  },
  pills: { flexDirection: 'row', gap: space.xs },
  week: { flexDirection: 'row', justifyContent: 'space-between' },
  day: { alignItems: 'center', gap: space.xs + 2 },
  letter: { fontFamily: fonts.textMedium },
  todayLetter: { fontFamily: fonts.textBold },
  cell: {
    width: size.dayCell,
    height: size.dayCell,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.day,
    backgroundColor: colors.cellEmpty,
  },
  frozen: { backgroundColor: colors.iceSurface },
  today: {
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: colors.fire,
    backgroundColor: colors.bg,
  },
  shrink: { flexShrink: 1 },
  year: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    // El alto final, para que la tarjeta no salte cuando se mide el ancho.
    minHeight: size.yearCell * 7 + YEAR_ROW_GAP * 6,
  },
  yearWeek: { gap: YEAR_ROW_GAP },
  yearCell: { width: size.yearCell, height: size.yearCell, borderRadius: radius.yearCell },
  legend: { flexDirection: 'row', alignItems: 'center', gap: space.xs },
}));
