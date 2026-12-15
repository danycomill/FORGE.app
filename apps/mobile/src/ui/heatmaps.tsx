import { Plus, Snowflake } from 'lucide-react-native';
import { View } from 'react-native';

import { Card } from './card';
import { Pill } from './pill';
import { Text } from './text';
import { radius, size, space } from './theme';
import { makeStyles, useTheme } from './theme-provider';

/** Estado de un día: intensidad 1-3, congelado (escudo), hoy pendiente o vacío. */
export type DayCell =
  | { kind: 'trained'; intensity: 1 | 2 | 3 }
  | { kind: 'frozen' }
  | { kind: 'today' }
  | { kind: 'empty' };

const DAY_LETTERS = ['L', 'M', 'M', 'J', 'V', 'S', 'D'] as const;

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
          {goal ? <Pill label={`${goal.done}/${goal.target} meta`} tone="hot" /> : null}
          {shields !== undefined ? (
            <Pill label={`×${shields} escudos`} icon={Snowflake} tone="ice" />
          ) : null}
        </View>
      </View>
      <View style={styles.week}>
        {DAY_LETTERS.map((letter, index) => {
          const day = days[index] ?? { kind: 'empty' };
          return (
            <View key={index} style={styles.day}>
              <View
                style={[
                  styles.cell,
                  day.kind === 'trained' && { backgroundColor: gradients.heat[day.intensity + 1] },
                  day.kind === 'frozen' && styles.frozen,
                  day.kind === 'today' && styles.today,
                ]}
              >
                {day.kind === 'frozen' ? (
                  <Snowflake color={colors.ice} size={size.iconSm} strokeWidth={2} />
                ) : null}
                {day.kind === 'today' ? (
                  <Plus color={colors.fire} size={size.iconSm} strokeWidth={2.25} />
                ) : null}
              </View>
              <Text variant="label" tone={index === todayIndex ? 'fire' : 'tertiary'}>
                {letter}
              </Text>
            </View>
          );
        })}
      </View>
    </Card>
  );
}

type YearHeatmapProps = {
  /** Un valor 0-4 por día, del más viejo al más nuevo (0 = sin actividad). */
  levels: readonly number[];
  cell?: number;
};

/** Calendario día a día con `gradientHeat`, en columnas de semana, y leyenda "Menos … Más". */
export function YearHeatmap({ levels, cell = 11 }: YearHeatmapProps) {
  const { gradients } = useTheme();
  const styles = useStyles();
  const weeks: number[][] = [];
  for (let i = 0; i < levels.length; i += 7) weeks.push(levels.slice(i, i + 7));

  const square = { width: cell, height: cell, borderRadius: 3 };

  return (
    <View style={styles.year}>
      <View style={styles.grid}>
        {weeks.map((week, w) => (
          <View key={w} style={styles.column}>
            {week.map((level, d) => (
              <View
                key={d}
                style={[square, { backgroundColor: gradients.heat[clampLevel(level)] }]}
              />
            ))}
          </View>
        ))}
      </View>
      <View style={styles.legend}>
        <Text variant="bodySm" tone="tertiary">
          Menos
        </Text>
        {gradients.heat.map((color) => (
          <View key={color} style={[square, { backgroundColor: color }]} />
        ))}
        <Text variant="bodySm" tone="tertiary">
          Más
        </Text>
      </View>
    </View>
  );
}

function clampLevel(level: number): 0 | 1 | 2 | 3 | 4 {
  return Math.min(4, Math.max(0, Math.round(level))) as 0 | 1 | 2 | 3 | 4;
}

const useStyles = makeStyles(({ colors }) => ({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space.sm,
  },
  pills: { flexDirection: 'row', gap: space.xs },
  week: { flexDirection: 'row', justifyContent: 'space-between' },
  day: { alignItems: 'center', gap: space.sm },
  cell: {
    width: size.dayCell,
    height: size.dayCell,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.cell,
    backgroundColor: colors.cellEmpty,
  },
  frozen: { backgroundColor: colors.iceSurface },
  today: {
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: colors.fire,
    backgroundColor: colors.hotSurfaceStrong,
  },
  year: { gap: space.sm },
  grid: { flexDirection: 'row', gap: 3 },
  column: { gap: 3 },
  legend: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-end', gap: 3 },
}));
