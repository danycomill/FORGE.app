import { LinearGradient } from 'expo-linear-gradient';
import { useIsFocused } from 'expo-router';
import type { LucideIcon } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, View, type GestureResponderEvent } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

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
      background={heat ? colors.heat : colors.cream}
      ember={heat && !props.disabled}
      tone={heat ? 'onHeat' : 'onCream'}
      tint={heat ? colors.onHeat : colors.onCream}
    />
  );
}

type CapsuleProps = ButtonProps & {
  background: string;
  /** Metal encendido: degradado y un reflejo que lo recorre cada tanto. */
  ember?: boolean;
  tint: string;
  tone: 'onHeat' | 'onCream' | 'primary' | 'danger';
};

export function CapsuleButton({
  label,
  onPress,
  icon: Icon,
  iconFill = false,
  disabled = false,
  busy = false,
  background,
  ember = false,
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
      {ember ? <Ember /> : null}
      {busy ? (
        <ActivityIndicator color={tint} size="small" />
      ) : Icon ? (
        // Con su propia vista, para quedar por encima del metal encendido.
        <View>
          <Icon
            color={tint}
            fill={iconFill ? tint : 'none'}
            size={iconSize.button}
            strokeWidth={iconFill ? 0 : iconStroke.regular}
          />
        </View>
      ) : null}
      <Text variant="button" tone={tone} style={styles.label}>
        {label}
      </Text>
    </Touch>
  );
}

/** El reflejo que recorre el metal caliente, una vez cada varios segundos. */
function Ember() {
  const { gradients } = useTheme();
  const reduced = useReducedMotion();
  const focused = useIsFocused();
  const [width, setWidth] = useState(0);
  const sweep = useSharedValue(0);
  const running = focused && !reduced && width > 0;
  useEffect(() => {
    if (!running) return;
    sweep.value = 0;
    sweep.value = withRepeat(
      withDelay(3400, withTiming(1, { duration: 1100, easing: Easing.inOut(Easing.quad) })),
      -1,
    );
  }, [running, sweep]);
  const shine = useAnimatedStyle(() => ({
    transform: [{ translateX: -SHINE + sweep.value * (width + SHINE) }, { skewX: '-18deg' }],
  }));
  return (
    <View
      pointerEvents="none"
      onLayout={({ nativeEvent }) => setWidth(nativeEvent.layout.width)}
      style={styles.ember}
    >
      <LinearGradient colors={gradients.ember} style={StyleSheet.absoluteFill} />
      {running ? (
        <Animated.View style={[styles.shine, shine]}>
          <LinearGradient
            colors={gradients.shine}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={StyleSheet.absoluteFill}
          />
        </Animated.View>
      ) : null}
    </View>
  );
}

const SHINE = 110;

const styles = StyleSheet.create({
  ember: { ...StyleSheet.absoluteFill, overflow: 'hidden', borderRadius: radius.pill },
  shine: { position: 'absolute', top: 0, bottom: 0, left: 0, width: SHINE },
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
