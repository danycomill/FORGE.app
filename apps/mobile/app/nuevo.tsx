import { Dumbbell, ListChecks, Swords, type LucideIcon } from 'lucide-react-native';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Text } from '@/ui/text';
import { radius, size, space } from '@/ui/theme';
import { makeStyles, useTheme } from '@/ui/theme-provider';

type Action = { icon: LucideIcon; title: string; task: string };

const ACTIONS: Action[] = [
  { icon: Dumbbell, title: 'Empezar entreno', task: 'T-11' },
  { icon: ListChecks, title: 'Empezar rutina', task: 'T-13' },
  { icon: Swords, title: 'Retar a alguien', task: 'T-22' },
];

/** Lo que abre el "+" del tab bar. Provisorio: cada acción se conecta en su task. */
export default function NuevoScreen() {
  const { colors } = useTheme();
  const styles = useStyles();
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.sheet, { paddingBottom: insets.bottom + space.xxl }]}>
      <Text variant="name">¿Qué quieres hacer?</Text>
      {ACTIONS.map(({ icon: Icon, title, task }) => (
        <View key={title} style={styles.row}>
          <View style={styles.icon}>
            <Icon color={colors.fire} size={size.icon} strokeWidth={size.iconStroke} />
          </View>
          <View style={styles.rowText}>
            <Text variant="cardTitle">{title}</Text>
            <Text variant="bodySm" tone="secondary">
              Llega en {task}
            </Text>
          </View>
        </View>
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
