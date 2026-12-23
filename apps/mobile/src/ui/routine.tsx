import { ListChecks, Play } from 'lucide-react-native';
import { ActivityIndicator, Pressable, View } from 'react-native';

import { Text } from './text';
import { radius, size, space } from './theme';
import { makeStyles, useTheme } from './theme-provider';

type RoutineCardProps = {
  title: string;
  /** "5 ejercicios · Publicada · 3 copias". */
  subtitle: string;
  /** Abre el detalle. Sin esto, el toque le llega a lo que la contiene (una publicación). */
  onPress?: () => void;
  /** Empezarla sin pasar por el detalle. */
  onStart: () => void;
  starting?: boolean;
  /** Adentro de una publicación: sin fondo ni borde propios. */
  plain?: boolean;
};

/** Rutina en una lista: tocarla abre el detalle y el botón de play la empieza. */
export function RoutineCard({
  title,
  subtitle,
  onPress,
  onStart,
  starting,
  plain = false,
}: RoutineCardProps) {
  const { colors } = useTheme();
  const styles = useStyles();

  return (
    <Pressable
      accessible={onPress !== undefined}
      accessibilityRole="button"
      accessibilityLabel={`${title}, ${subtitle}`}
      disabled={!onPress}
      onPress={onPress}
      style={({ pressed }) => [styles.row, !plain && styles.card, pressed && styles.pressed]}
    >
      <View style={styles.tile}>
        <ListChecks color={colors.fire} size={size.icon} strokeWidth={size.iconStroke} />
      </View>
      <View style={styles.text}>
        <Text variant="cardTitle" numberOfLines={2}>
          {title}
        </Text>
        <Text variant="bodySm" tone="secondary">
          {subtitle}
        </Text>
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Empezar ${title}`}
        disabled={starting}
        hitSlop={8}
        onPress={onStart}
        style={({ pressed }) => [styles.play, pressed && styles.pressed]}
      >
        {starting ? (
          <ActivityIndicator color={colors.onAccent} />
        ) : (
          <Play color={colors.onAccent} fill={colors.onAccent} size={size.iconSm + 2} />
        )}
      </Pressable>
    </Pressable>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  card: {
    padding: space.lg,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  pressed: { opacity: 0.8 },
  tile: {
    width: size.iconButton,
    height: size.iconButton,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.input,
    backgroundColor: colors.hotSurface,
  },
  text: { flex: 1, gap: space.xs },
  play: {
    width: size.iconButton,
    height: size.iconButton,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.pill,
    backgroundColor: colors.fire,
  },
}));
