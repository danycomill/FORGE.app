import { router } from 'expo-router';
import { Dumbbell, Footprints, ListChecks, Swords, type LucideIcon } from 'lucide-react-native';
import { Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { startWorkout } from '@/lib/start-workout';
import { useRun } from '@/lib/run';
import { useWorkout } from '@/lib/workout';
import { IconTile } from '@/ui/icon-tile';
import { Text } from '@/ui/text';
import { radius, space } from '@/ui/theme';
import { makeStyles } from '@/ui/theme-provider';

type Action = {
  icon: LucideIcon;
  title: string;
  /** Texto de abajo: qué hace, o que todavía no está. */
  detail: string;
  onPress?: () => void;
};

/** Lo que abre el "+" del tab bar. */
export default function NuevoScreen() {
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const hasActive = useWorkout((s) => s.active !== null && !s.outbox.finish && !s.outbox.discard);

  const isRunning = useRun((s) => s.active !== null);

  const actions: Action[] = [
    {
      icon: Dumbbell,
      title: hasActive ? 'Volver al entreno' : 'Empezar entreno',
      detail: hasActive ? 'Tienes uno en curso' : 'Vacío, agregas los ejercicios sobre la marcha',
      onPress: () => startWorkout(undefined, { replace: true }),
    },
    {
      icon: ListChecks,
      title: 'Empezar rutina',
      detail: 'Elige una de las tuyas o crea una nueva',
      onPress: () => router.replace('/rutinas'),
    },
    {
      icon: Footprints,
      title: isRunning ? 'Volver a la carrera' : 'Salir a correr',
      detail: isRunning ? 'Tienes una en curso' : 'Cierra una vuelta y gana lo de adentro',
      onPress: () => router.replace('/correr'),
    },
    // Llega en T-22.
    { icon: Swords, title: 'Retar a alguien', detail: 'Muy pronto' },
  ];

  return (
    <View style={[styles.sheet, { paddingBottom: insets.bottom + space.xxl }]}>
      <Text variant="name">¿Qué quieres hacer?</Text>
      {actions.map(({ icon, title, detail, onPress }) => (
        <Pressable
          key={title}
          accessibilityRole="button"
          accessibilityState={{ disabled: !onPress }}
          disabled={!onPress}
          onPress={onPress}
          style={({ pressed }) => [styles.row, pressed && styles.pressed, !onPress && styles.soon]}
        >
          <IconTile icon={icon} />
          <View style={styles.rowText}>
            <Text variant="cardTitle">{title}</Text>
            <Text variant="bodySm" tone="secondary">
              {detail}
            </Text>
          </View>
        </Pressable>
      ))}
    </View>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  sheet: {
    gap: space.md,
    paddingTop: space.xxl,
    paddingHorizontal: space.xl,
    backgroundColor: colors.surface,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    padding: space.lg,
    borderRadius: radius.item,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceRaised,
  },
  pressed: { opacity: 0.7 },
  soon: { opacity: 0.5 },
  rowText: {
    flex: 1,
    gap: space.xs,
  },
}));
