import { LinearGradient } from 'expo-linear-gradient';
import type { LucideIcon } from 'lucide-react-native';
import { ActivityIndicator, Pressable, View } from 'react-native';

import { buttonStyles, type ButtonProps } from './primary-button';
import { Text } from './text';
import { radius, size, space } from './theme';
import { makeStyles, useTheme } from './theme-provider';

/** Botón secundario: pastilla `cream` con texto `onCream` ("Terminar y publicar"). */
export function LightButton({ label, onPress, icon: Icon, disabled = false }: ButtonProps) {
  const { colors } = useTheme();
  const styles = useStyles();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        buttonStyles.button,
        styles.light,
        disabled && buttonStyles.disabled,
        pressed && buttonStyles.pressed,
      ]}
    >
      <View style={buttonStyles.row}>
        {Icon ? <Icon color={colors.onCream} size={size.icon} strokeWidth={2} /> : null}
        <Text variant="button" tone="onCream">
          {label}
        </Text>
      </View>
    </Pressable>
  );
}

/** Acción de texto en `fire`, para el costado de un título o de un mensaje. */
export function TextLink({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" hitSlop={12} onPress={onPress}>
      <Text variant="rowTitle" tone="fire">
        {label}
      </Text>
    </Pressable>
  );
}

type IconButtonProps = {
  icon: LucideIcon;
  accessibilityLabel: string;
  onPress: () => void;
  /** Punto naranja arriba a la derecha (notificaciones nuevas). */
  badge?: boolean;
  disabled?: boolean;
};

/** Círculo `surfaceRaised` de 44 pt con un ícono Lucide (campana, ajustes, buscar…). */
export function IconButton({
  icon: Icon,
  accessibilityLabel,
  onPress,
  badge,
  disabled = false,
}: IconButtonProps) {
  const { colors } = useTheme();
  const styles = useStyles();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled }}
      disabled={disabled}
      hitSlop={4}
      onPress={onPress}
      style={({ pressed }) => [
        styles.iconButton,
        disabled && buttonStyles.disabled,
        pressed && buttonStyles.pressed,
      ]}
    >
      <Icon color={colors.text} size={size.icon - 2} strokeWidth={size.iconStroke} />
      {badge ? <View style={styles.badge} /> : null}
    </Pressable>
  );
}

type RoundButtonProps = {
  icon: LucideIcon;
  label: string;
  onPress: () => void;
  /** Con el degradé del CTA. */
  primary?: boolean;
  /** Trabajando: gira en lugar del ícono. */
  busy?: boolean;
  disabled?: boolean;
};

/** Círculo de 58 pt con su nombre abajo: a dónde va lo que se comparte (pantalla 09). */
export function RoundButton({
  icon: Icon,
  label,
  onPress,
  primary = false,
  busy = false,
  disabled = false,
}: RoundButtonProps) {
  const { colors, gradients } = useTheme();
  const styles = useStyles();
  const tint = primary ? colors.onAccent : colors.text;
  const inside = busy ? (
    <ActivityIndicator color={tint} />
  ) : (
    <Icon color={tint} size={size.icon} strokeWidth={size.iconStroke} />
  );

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ busy, disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.round,
        disabled && !busy && buttonStyles.disabled,
        pressed && buttonStyles.pressed,
      ]}
    >
      {primary ? (
        <LinearGradient colors={gradients.primary} style={styles.circle}>
          {inside}
        </LinearGradient>
      ) : (
        <View style={[styles.circle, styles.plainCircle]}>{inside}</View>
      )}
      <Text variant="caption" tone="secondary">
        {label}
      </Text>
    </Pressable>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  light: {
    backgroundColor: colors.cream,
    borderWidth: 1,
    borderColor: colors.border,
  },
  iconButton: {
    width: size.iconButton,
    height: size.iconButton,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceRaised,
  },
  round: { alignItems: 'center', gap: space.sm, minWidth: size.round + space.lg },
  circle: {
    width: size.round,
    height: size.round,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.pill,
  },
  plainCircle: {
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceRaised,
  },
  badge: {
    position: 'absolute',
    top: 10,
    right: 11,
    width: 8,
    height: 8,
    borderRadius: radius.pill,
    backgroundColor: colors.fire,
  },
}));
