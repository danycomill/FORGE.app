import { formatMinute, shiftMinute, waterHours, type ReminderSettings } from '@forge/shared';
import { Minus, Plus } from 'lucide-react-native';
import { View } from 'react-native';

import { enablePush } from '@/lib/push';
import { setReminder, useReminders } from '@/lib/reminders';
import { IconButton } from '@/ui/buttons';
import type { EmblemName } from '@/ui/emblem';
import { SettingsGroup, SettingsRow } from '@/ui/settings-group';
import { Text } from '@/ui/text';
import { radius, size, space } from '@/ui/theme';
import { makeStyles } from '@/ui/theme-provider';
import { Toggle } from '@/ui/toggle';
import { Touch } from '@/ui/touch';

type Kind = keyof ReminderSettings;

const ROWS: { kind: Kind; object: EmblemName; title: string; detail: string }[] = [
  {
    kind: 'workout',
    object: 'dumbbell',
    title: 'Entrenar',
    detail: 'Los días y a la hora que elijas',
  },
  { kind: 'meal', object: 'apple', title: 'Anotar la comida', detail: 'Una vez al día' },
  {
    kind: 'water',
    object: 'glass',
    title: 'Tomar agua',
    detail: `A las ${waterHours.slice(0, -1).join(', ')} y ${waterHours.at(-1)} h`,
  },
  { kind: 'fast', object: 'clock', title: 'Fin del ayuno', detail: 'Al completar tus horas' },
];

/** Los recordatorios que programa este teléfono. Empiezan apagados. */
export function Reminders({ onDenied }: { onDenied: (message: string) => void }) {
  const settings = useReminders();

  const toggle = async (kind: Kind, on: boolean) => {
    if (on && !(await enablePush())) {
      onDenied('Permite las notificaciones de FORGE en los ajustes de tu teléfono.');
      return;
    }
    setReminder(kind, { on });
  };

  return (
    <SettingsGroup
      title="Recordatorios"
      footer="Los programa este teléfono: llegan aunque no tengas señal."
    >
      {ROWS.map(({ kind, object, title, detail }) => {
        const { on } = settings[kind];
        return (
          <View key={kind}>
            <SettingsRow
              object={object}
              title={title}
              detail={detail}
              right={
                <Toggle
                  accessibilityLabel={title}
                  value={on}
                  onValueChange={(next) => void toggle(kind, next)}
                />
              }
            />
            {on && kind === 'workout' ? <WorkoutDays {...settings.workout} /> : null}
            {on && (kind === 'workout' || kind === 'meal') ? (
              <TimeStepper
                minute={settings[kind].minute}
                onChange={(minute) => setReminder(kind, { minute })}
              />
            ) : null}
          </View>
        );
      })}
    </SettingsGroup>
  );
}

/** La semana empieza en lunes. */
const DAYS = [
  { day: 1, letter: 'L', name: 'Lunes' },
  { day: 2, letter: 'M', name: 'Martes' },
  { day: 3, letter: 'X', name: 'Miércoles' },
  { day: 4, letter: 'J', name: 'Jueves' },
  { day: 5, letter: 'V', name: 'Viernes' },
  { day: 6, letter: 'S', name: 'Sábado' },
  { day: 0, letter: 'D', name: 'Domingo' },
];

function WorkoutDays({ days }: { days: number[] }) {
  const styles = useStyles();
  return (
    <View style={styles.days}>
      {DAYS.map(({ day, letter, name }) => {
        const chosen = days.includes(day);
        return (
          <Touch
            key={day}
            accessibilityRole="checkbox"
            accessibilityLabel={name}
            accessibilityState={{ checked: chosen }}
            onPress={() =>
              setReminder('workout', {
                days: chosen ? days.filter((one) => one !== day) : [...days, day],
              })
            }
            style={[styles.day, chosen && styles.chosen]}
          >
            <Text variant="value" tone={chosen ? 'onHeat' : 'secondary'}>
              {letter}
            </Text>
          </Touch>
        );
      })}
    </View>
  );
}

const STEP = 30;

function TimeStepper({ minute, onChange }: { minute: number; onChange: (minute: number) => void }) {
  const styles = useStyles();
  return (
    <View style={styles.time}>
      <Text tone="secondary" style={styles.flex}>
        A las
      </Text>
      <IconButton
        icon={Minus}
        accessibilityLabel="Media hora antes"
        onPress={() => onChange(shiftMinute(minute, -STEP))}
      />
      <Text variant="stat" accessibilityLiveRegion="polite" style={styles.clock}>
        {formatMinute(minute)}
      </Text>
      <IconButton
        icon={Plus}
        accessibilityLabel="Media hora después"
        onPress={() => onChange(shiftMinute(minute, STEP))}
      />
    </View>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  flex: { flex: 1 },
  days: { flexDirection: 'row', gap: space.xs, paddingBottom: space.md },
  day: {
    flex: 1,
    height: size.touch,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.control,
    backgroundColor: colors.control,
  },
  chosen: { backgroundColor: colors.heat },
  time: { flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingBottom: space.lg },
  clock: { minWidth: 84, textAlign: 'center' },
}));
