import { Check, Plus } from 'lucide-react-native';
import { Pressable, View } from 'react-native';

import { Avatar } from '@/ui/avatar';
import { Text } from '@/ui/text';
import { radius, size, space } from '@/ui/theme';
import { makeStyles, useTheme } from '@/ui/theme-provider';

import type { GymOption } from './mock-gyms';

type GymRowProps = {
  gym: GymOption;
  selected: boolean;
  onPress: () => void;
};

/** Gym en el buscador del onboarding, con el estilo de una fila de ranking. */
export function GymRow({ gym, selected, onPress }: GymRowProps) {
  const { colors } = useTheme();
  const styles = useStyles();
  const place = [gym.address, gym.city].filter(Boolean).join(' · ');

  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ checked: selected }}
      onPress={onPress}
      style={({ pressed }) => [styles.row, selected && styles.selected, pressed && styles.pressed]}
    >
      <Avatar name={gym.name} size={40} />
      <View style={styles.text}>
        <Text variant="cardTitle" numberOfLines={1}>
          {gym.name}
        </Text>
        {place ? (
          <Text variant="bodySm" tone="secondary" numberOfLines={1}>
            {place}
          </Text>
        ) : null}
      </View>
      {selected ? <Check color={colors.fire} size={size.icon} strokeWidth={2} /> : null}
    </Pressable>
  );
}

/** "Crear «nombre»" cuando el gym no está en la lista. */
export function CreateGymRow({ name, onPress }: { name: string; onPress: () => void }) {
  const { colors } = useTheme();
  const styles = useStyles();

  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      <View style={styles.plus}>
        <Plus color={colors.fire} size={size.icon - 4} strokeWidth={2} />
      </View>
      <View style={styles.text}>
        <Text variant="cardTitle" numberOfLines={1}>
          Crear «{name}»
        </Text>
        <Text variant="bodySm" tone="secondary">
          Lo sumamos como gym nuevo
        </Text>
      </View>
    </Pressable>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    padding: space.md,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  selected: { borderColor: colors.fire, backgroundColor: colors.hotSurface },
  pressed: { opacity: 0.85 },
  text: { flex: 1, gap: 2 },
  plus: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.pill,
    backgroundColor: colors.hotSurface,
  },
}));
