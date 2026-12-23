import type { LucideIcon } from 'lucide-react-native';
import { Pressable, View } from 'react-native';

import { buttonStyles, type ButtonProps } from './primary-button';
import { Text } from './text';
import { radius, size } from './theme';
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
};

/** Círculo `surfaceRaised` de 44 pt con un ícono Lucide (campana, ajustes, buscar…). */
export function IconButton({ icon: Icon, accessibilityLabel, onPress, badge }: IconButtonProps) {
  const { colors } = useTheme();
  const styles = useStyles();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      hitSlop={4}
      onPress={onPress}
      style={({ pressed }) => [styles.iconButton, pressed && buttonStyles.pressed]}
    >
      <Icon color={colors.text} size={size.icon - 2} strokeWidth={size.iconStroke} />
      {badge ? <View style={styles.badge} /> : null}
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
