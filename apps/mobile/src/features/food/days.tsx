import {
  addDays,
  dayNutrition,
  formatMonth,
  weekStart,
  type FoodDay,
  type NutritionProfile,
  dailyGoal,
} from '@forge/shared';
import { ChevronLeft, ChevronRight } from 'lucide-react-native';
import { useState } from 'react';
import { View, type DimensionValue } from 'react-native';

import { useFood } from '@/lib/food';
import { IconButton } from '@/ui/buttons';
import { BottomSheet } from '@/ui/feedback';
import { Text } from '@/ui/text';
import { radius, space } from '@/ui/theme';
import { makeStyles, useTheme } from '@/ui/theme-provider';
import { Touch } from '@/ui/touch';

const LETTERS = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];
const NAMES = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo'];

/** La meta de un día: la que tenía entonces, o la de ahora. */
export const goalOf = (day: FoodDay | undefined, profile: NutritionProfile | null, date: string) =>
  day?.goalKcal ?? (profile ? dailyGoal(profile, date).kcal : null);

/** Qué parte de la meta comiste, de 0 a 1 o más. */
function useShare() {
  const days = useFood((s) => s.days);
  const profile = useFood((s) => s.profile);
  return (date: string): number => {
    const day = days[date];
    if (!day || day.entries.length === 0) return 0;
    const goal = goalOf(day, profile, date);
    const { kcal } = dayNutrition(day.entries);
    // Sin meta, un día anotado se ve lleno.
    return goal ? kcal / goal : kcal > 0 ? 1 : 0;
  };
}

type DaysProps = { date: string; today: string; onChange: (date: string) => void };

/** La semana: cada día es un tanque que se llenó hasta donde comiste. Tocarlo lo abre. */
export function WeekTanks({ date, today, onChange }: DaysProps) {
  const { colors } = useTheme();
  const styles = useStyles();
  const share = useShare();
  const start = weekStart(date);
  return (
    <View style={styles.week}>
      {LETTERS.map((letter, index) => {
        const day = addDays(start, index);
        const selected = day === date;
        const future = day > today;
        const filled = share(day);
        return (
          <Touch
            key={day}
            accessibilityRole="button"
            accessibilityState={{ selected, disabled: future }}
            accessibilityLabel={`${NAMES[index]} ${Number(day.slice(8))}, ${Math.round(filled * 100)} % de la meta`}
            disabled={future}
            onPress={() => onChange(day)}
            style={styles.day}
          >
            <Text variant="caption" style={{ fontWeight: '700' }}>
              {letter}
            </Text>
            <View style={[styles.tank, selected && styles.selected]}>
              <Text variant="cardTitle" tone={selected ? 'onInk' : 'primary'}>
                {Number(day.slice(8))}
              </Text>
            </View>
            <View style={styles.track}>
              <View
                style={{
                  height: 7,
                  borderRadius: 7,
                  width: (Math.min(1, filled) * 100 + '%') as DimensionValue,
                  backgroundColor: selected ? colors.heat : colors.fat,
                }}
              />
            </View>
          </Touch>
        );
      })}
    </View>
  );
}

const pad = (value: number) => String(value).padStart(2, '0');
/** El primer día del mes que está a `by` meses. */
function shiftMonth(month: string, by: number): string {
  const index = Number(month.slice(0, 4)) * 12 + Number(month.slice(5, 7)) - 1 + by;
  return `${Math.floor(index / 12)}-${pad((index % 12) + 1)}-01`;
}

/** El mes entero, para ir a un día de antes. */
export function MonthSheet({
  visible,
  onClose,
  date,
  today,
  onChange,
}: DaysProps & { visible: boolean; onClose: () => void }) {
  const { colors } = useTheme();
  const styles = useStyles();
  const share = useShare();
  const [month, setMonth] = useState(`${date.slice(0, 7)}-01`);
  const next = shiftMonth(month, 1);
  const from = weekStart(month);
  const cells: string[] = [];
  for (let day = from; day < next || cells.length % 7 > 0; day = addDays(day, 1)) cells.push(day);
  return (
    <BottomSheet visible={visible} onClose={onClose}>
      <View style={styles.month}>
        <IconButton
          icon={ChevronLeft}
          accessibilityLabel="Mes anterior"
          onPress={() => setMonth(shiftMonth(month, -1))}
        />
        <Text variant="name">{`${monthName(month)} ${month.slice(0, 4)}`}</Text>
        <IconButton
          icon={ChevronRight}
          accessibilityLabel="Mes siguiente"
          disabled={next > today}
          onPress={() => setMonth(next)}
        />
      </View>
      <View style={styles.grid}>
        {cells.map((day) => {
          const inside = day >= month && day < next;
          const filled = share(day);
          const selected = day === date;
          return (
            <View key={day} style={styles.cell}>
              {inside ? (
                <Touch
                  accessibilityRole="button"
                  accessibilityState={{ selected, disabled: day > today }}
                  accessibilityLabel={`${Number(day.slice(8))}${filled > 0 ? ', con registro' : ''}`}
                  disabled={day > today}
                  onPress={() => {
                    onChange(day);
                    onClose();
                  }}
                  style={[styles.number, selected && { backgroundColor: colors.ink }]}
                >
                  <Text variant="value" tone={selected ? 'onInk' : 'primary'}>
                    {Number(day.slice(8))}
                  </Text>
                  <View style={[styles.dot, filled > 0 && { backgroundColor: colors.heat }]} />
                </Touch>
              ) : null}
            </View>
          );
        })}
      </View>
    </BottomSheet>
  );
}

const MONTHS = [
  'Enero',
  'Febrero',
  'Marzo',
  'Abril',
  'Mayo',
  'Junio',
  'Julio',
  'Agosto',
  'Septiembre',
  'Octubre',
  'Noviembre',
  'Diciembre',
];
const monthName = (month: string): string =>
  MONTHS[Number(month.slice(5, 7)) - 1] ?? formatMonth(month);

const useStyles = makeStyles(({ colors }) => ({
  week: { flexDirection: 'row', gap: space.sm },
  day: { flex: 1, alignItems: 'center', gap: space.xs + 2 },
  tank: {
    width: '100%',
    maxWidth: 40,
    minHeight: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.small,
    backgroundColor: colors.surface,
  },
  track: { width: '100%', maxWidth: 40, borderRadius: 7, backgroundColor: colors.track },
  selected: { backgroundColor: colors.ink },
  month: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  cell: { width: `${100 / 7}%`, alignItems: 'center', paddingVertical: 2 },
  number: {
    width: 46,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    borderRadius: radius.control,
  },
  dot: { width: 5, height: 5, borderRadius: radius.pill },
}));
