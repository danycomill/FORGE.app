import { useState, type ReactNode } from 'react';
import {
  Platform,
  Pressable,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';

import { springs } from './motion';
import { useTheme } from './theme-provider';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export type TouchProps = Omit<PressableProps, 'style' | 'children'> & {
  children?: ReactNode;
  style?: StyleProp<ViewStyle>;
  /** Cuánto se hunde. Una fila ancha casi no se mueve; un botón, más. */
  sink?: 'button' | 'row';
};

const DEPTH = { button: 0.05, row: 0.015 } as const;
const DISABLED_OPACITY = 0.4;

/** Todo lo que se toca: se hunde en el instante en que baja el dedo y vuelve con un resorte. */
export function Touch({
  style,
  sink = 'button',
  disabled,
  onPressIn,
  onPressOut,
  onFocus,
  onBlur,
  ...props
}: TouchProps) {
  const { colors } = useTheme();
  const down = useSharedValue(0);
  // Con teclado o control: en web el navegador ya dibuja su propio borde.
  const [focused, setFocused] = useState(false);
  const pressed = useAnimatedStyle(() => ({
    opacity: disabled ? DISABLED_OPACITY : 1 - down.value * 0.3,
    transform: [{ scale: 1 - down.value * DEPTH[sink] }],
  }));
  return (
    <AnimatedPressable
      {...props}
      disabled={disabled}
      onPressIn={(event) => {
        down.value = withSpring(1, springs.press);
        onPressIn?.(event);
      }}
      onPressOut={(event) => {
        down.value = withSpring(0, springs.press);
        onPressOut?.(event);
      }}
      onFocus={(event) => {
        if (Platform.OS !== 'web') setFocused(true);
        onFocus?.(event);
      }}
      onBlur={(event) => {
        setFocused(false);
        onBlur?.(event);
      }}
      style={[
        style,
        focused && { outlineWidth: 2, outlineOffset: 2, outlineColor: colors.fire },
        pressed,
      ]}
    />
  );
}
