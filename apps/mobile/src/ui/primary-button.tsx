import type { LucideIcon } from 'lucide-react-native';
import { ActivityIndicator, StyleSheet, type GestureResponderEvent } from 'react-native';

import { Text } from './text';
import { iconSize, iconStroke, radius, size, space } from './theme';
import { useTheme } from './theme-provider';
import { Touch } from './touch';

export type ButtonProps = {
  label: string;
  onPress: (event: GestureResponderEvent) => void;
  icon?: LucideIcon;
  /** Ícono relleno, como el rayo de "Empezar entreno". Solo para formas cerradas. */
  iconFill?: boolean;
  disabled?: boolean;
  /** Trabajando: gira en el lugar del ícono y no se puede tocar. */
  busy?: boolean;
};

type PrimaryButtonProps = ButtonProps & {
  /** Naranja: solo para lo que calienta la pieza (empezar o terminar un entreno, salir a correr). */
  heat?: boolean;
};

/** El botón principal, uno por pantalla. */
export function PrimaryButton({ heat = false, ...props }: PrimaryButtonProps) {
  const { colors } = useTheme();
  return (
    <CapsuleButton
      {...props}
      background={heat ? colors.heat : colors.ink}
      tone={heat ? 'onHeat' : 'onInk'}
      tint={heat ? colors.onHeat : colors.onInk}
    />
  );
}

type CapsuleProps = ButtonProps & {
  background: string;
  tint: string;
  tone: 'onHeat' | 'onInk' | 'primary' | 'danger';
};

export function CapsuleButton({
  label,
  onPress,
  icon: Icon,
  iconFill = false,
  disabled = false,
  busy = false,
  background,
  tint,
  tone,
}: CapsuleProps) {
  return (
    <Touch
      accessibilityRole="button"
      accessibilityState={{ disabled, busy }}
      disabled={disabled || busy}
      onPress={onPress}
      style={[styles.button, { backgroundColor: background }]}
    >
      {busy ? (
        <ActivityIndicator color={tint} size="small" />
      ) : Icon ? (
        <Icon
          color={tint}
          fill={iconFill ? tint : 'none'}
          size={iconSize.button}
          strokeWidth={iconFill ? 0 : iconStroke.regular}
        />
      ) : null}
      <Text variant="button" tone={tone} style={styles.label}>
        {label}
      </Text>
    </Touch>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: size.cta,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.sm,
    paddingHorizontal: space.xl,
    paddingVertical: space.md,
    borderRadius: radius.pill,
  },
  label: { flexShrink: 1, textAlign: 'center' },
});
