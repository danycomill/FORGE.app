import { router } from 'expo-router';
import { Dumbbell, ListChecks, Swords, type LucideIcon } from 'lucide-react-native';
import { Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useSession } from '@/lib/session';
import { useWorkout } from '@/lib/workout';
import { Text } from '@/ui/text';
import { radius, size, space } from '@/ui/theme';
import { makeStyles, useTheme } from '@/ui/theme-provider';

type Action = {
  icon: LucideIcon;
  title: string;
  /** Texto de abajo: qué hace, o en qué task llega. */
  detail: string;
  onPress?: () => void;
};

/** Empieza un entreno vacío, o vuelve al que está en curso (hay uno por usuario). */
function startWorkout() {
  const user = useSession.getState().user;
  useWorkout.getState().start(user?.id ?? null);
  router.replace('/entreno');
}

/** Lo que abre el "+" del tab bar. */
export default function NuevoScreen() {
  const { colors } = useTheme();
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const hasActive = useWorkout((s) => s.active !== null && !s.outbox.finish && !s.outbox.discard);

  const actions: Action[] = [
    {
      icon: Dumbbell,
      title: hasActive ? 'Volver al entreno' : 'Empezar entreno',
      detail: hasActive ? 'Tienes uno en curso' : 'Vacío, agregas los ejercicios sobre la marcha',
      onPress: startWorkout,
    },
    { icon: ListChecks, title: 'Empezar rutina', detail: 'Llega en T-13' },
    { icon: Swords, title: 'Retar a alguien', detail: 'Llega en T-22' },
  ];

  return (
    <View style={[styles.sheet, { paddingBottom: insets.bottom + space.xxl }]}>
      <Text variant="name">¿Qué quieres hacer?</Text>
      {actions.map(({ icon: Icon, title, detail, onPress }) => (
        <Pressable
          key={title}
          accessibilityRole="button"
          accessibilityState={{ disabled: !onPress }}
          disabled={!onPress}
          onPress={onPress}
          style={({ pressed }) => [styles.row, pressed && styles.pressed, !onPress && styles.soon]}
        >
          <View style={styles.icon}>
            <Icon color={colors.fire} size={size.icon} strokeWidth={size.iconStroke} />
          </View>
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
    paddingHorizontal: space.lg,
    backgroundColor: colors.surface,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    padding: space.lg,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceRaised,
  },
  pressed: { opacity: 0.7 },
  soon: { opacity: 0.5 },
  icon: {
    width: size.iconButton,
    height: size.iconButton,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.pill,
    backgroundColor: colors.hotSurface,
  },
  rowText: {
    flex: 1,
    gap: space.xs,
  },
}));
