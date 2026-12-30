import type { LucideIcon } from 'lucide-react-native';
import { ActivityIndicator, StyleSheet, View, type GestureResponderEvent } from 'react-native';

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
      disc={heat}
      tone={heat ? 'onHeat' : 'onInk'}
      tint={heat ? colors.onHeat : colors.onInk}
    />
  );
}

type CapsuleProps = ButtonProps & {
  background: string;
  /** El ícono va en su propio círculo, contra el borde. */
  disc?: boolean;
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
  disc = false,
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
      {busy || Icon ? (
        <View style={disc && [styles.disc, { backgroundColor: tint }]}>
          {busy ? (
            <ActivityIndicator color={disc ? background : tint} size="small" />
          ) : Icon ? (
            <Icon
              color={disc ? background : tint}
              fill={iconFill ? (disc ? background : tint) : 'none'}
              size={iconSize.button}
              strokeWidth={iconFill ? 0 : iconStroke.regular}
            />
          ) : null}
        </View>
      ) : null}
      <Text variant="button" tone={tone} style={styles.label}>
        {label}
      </Text>
    </Touch>
  );
}

const DISC_INSET = 6;

const styles = StyleSheet.create({
  disc: {
    position: 'absolute',
    left: DISC_INSET,
    width: size.cta - DISC_INSET * 2,
    height: size.cta - DISC_INSET * 2,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.pill,
  },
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
