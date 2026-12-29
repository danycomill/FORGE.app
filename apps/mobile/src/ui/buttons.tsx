import type { LucideIcon } from 'lucide-react-native';
import { ActivityIndicator, View } from 'react-native';

import { CapsuleButton, type ButtonProps } from './primary-button';
import { Text } from './text';
import { iconSize, radius, size, space } from './theme';
import { makeStyles, useTheme } from './theme-provider';
import { Touch } from './touch';

/** El botón que acompaña al principal, o el único cuando no hay apuro. */
export function LightButton(props: ButtonProps) {
  const { colors } = useTheme();
  return <CapsuleButton {...props} background={colors.control} tint={colors.text} tone="primary" />;
}

type TextLinkProps = {
  label: string;
  onPress: () => void;
  /** Borra o cierra algo: en rojo. */
  danger?: boolean;
  /** `heat`: enciende algo, como empezar una rutina desde una lista. */
  heat?: boolean;
  disabled?: boolean;
  accessibilityLabel?: string;
};

/** Acción chica, para el costado de un título, de una fila o de un mensaje. */
export function TextLink({
  label,
  onPress,
  danger = false,
  heat = false,
  disabled,
  accessibilityLabel,
}: TextLinkProps) {
  const styles = useStyles();
  return (
    <Touch
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      disabled={disabled}
      hitSlop={6}
      onPress={onPress}
      style={[styles.small, danger && styles.danger, heat && styles.heat]}
    >
      <Text
        variant="label"
        tone={heat ? 'onHeat' : danger ? 'danger' : 'primary'}
        numberOfLines={1}
        style={styles.smallLabel}
      >
        {label}
      </Text>
    </Touch>
  );
}

type IconButtonProps = {
  icon: LucideIcon;
  accessibilityLabel: string;
  onPress: () => void;
  /** Punto naranja arriba a la derecha (notificaciones nuevas). */
  badge?: boolean;
  disabled?: boolean;
  /** Con fondo: para lo que flota sobre un mapa o una foto. */
  floating?: boolean;
};

/** Un ícono que se toca. Sin fondo salvo que flote: la zona del dedo es de 48. */
export function IconButton({
  icon: Icon,
  accessibilityLabel,
  onPress,
  badge,
  disabled = false,
  floating = false,
}: IconButtonProps) {
  const { colors } = useTheme();
  const styles = useStyles();
  return (
    <Touch
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={[styles.iconButton, floating && styles.floating]}
    >
      <Icon color={colors.text} size={iconSize.tab} />
      {badge ? <View style={styles.badge} /> : null}
    </Touch>
  );
}

type RoundButtonProps = {
  icon: LucideIcon;
  label: string;
  onPress: () => void;
  /** El destino principal. */
  primary?: boolean;
  /** Trabajando: gira en lugar del ícono. */
  busy?: boolean;
  disabled?: boolean;
};

/** Círculo con su nombre abajo: a dónde va lo que se comparte. */
export function RoundButton({
  icon: Icon,
  label,
  onPress,
  primary = false,
  busy = false,
  disabled = false,
}: RoundButtonProps) {
  const { colors } = useTheme();
  const styles = useStyles();
  const tint = primary ? colors.onCream : colors.text;
  return (
    <Touch
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ busy, disabled }}
      disabled={disabled}
      onPress={onPress}
      style={styles.round}
    >
      <View style={[styles.circle, primary && styles.primary]}>
        {busy ? <ActivityIndicator color={tint} /> : <Icon color={tint} size={iconSize.tab} />}
      </View>
      <Text variant="caption" tone="secondary">
        {label}
      </Text>
    </Touch>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  small: {
    minHeight: 36,
    justifyContent: 'center',
    paddingHorizontal: space.md + 2,
    borderRadius: radius.pill,
    backgroundColor: colors.control,
  },
  danger: { backgroundColor: colors.dangerSurface },
  heat: { backgroundColor: colors.heat },
  smallLabel: { textAlign: 'center' },
  iconButton: {
    width: size.touch,
    height: size.touch,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.pill,
  },
  floating: {
    backgroundColor: colors.surface,
    shadowColor: colors.shadow,
    shadowOpacity: 0.16,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 4 },
    elevation: 6,
  },
  badge: {
    position: 'absolute',
    top: 11,
    right: 12,
    width: 9,
    height: 9,
    borderRadius: radius.pill,
    borderWidth: 1.5,
    borderColor: colors.bg,
    backgroundColor: colors.heat,
  },
  round: { alignItems: 'center', gap: space.sm, minWidth: size.cta + space.lg },
  circle: {
    width: size.cta,
    height: size.cta,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.pill,
    backgroundColor: colors.control,
  },
  primary: { backgroundColor: colors.cream },
}));
