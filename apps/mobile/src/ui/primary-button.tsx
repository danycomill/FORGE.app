import { LinearGradient } from 'expo-linear-gradient';
import type { LucideIcon } from 'lucide-react-native';
import { Pressable, StyleSheet, View } from 'react-native';

import { Text } from './text';
import { radius, size, space } from './theme';
import { useTheme } from './theme-provider';

export type ButtonProps = {
  label: string;
  onPress: () => void;
  icon?: LucideIcon;
  disabled?: boolean;
};

/** CTA principal: pastilla con `gradientPrimary`, ícono opcional y texto sobre el acento. */
export function PrimaryButton({ label, onPress, icon: Icon, disabled = false }: ButtonProps) {
  const { colors, gradients } = useTheme();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [disabled && styles.disabled, pressed && styles.pressed]}
    >
      <LinearGradient
        colors={gradients.primary}
        start={{ x: 0, y: 0.5 }}
        end={{ x: 1, y: 0.5 }}
        style={styles.button}
      >
        <View style={styles.row}>
          {Icon ? <Icon color={colors.onAccent} size={size.icon} strokeWidth={2} /> : null}
          <Text variant="button" tone="onAccent">
            {label}
          </Text>
        </View>
      </LinearGradient>
    </Pressable>
  );
}

export const buttonStyles = StyleSheet.create({
  button: {
    height: size.cta,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: space.xxl,
    borderRadius: radius.pill,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  pressed: { opacity: 0.85, transform: [{ scale: 0.98 }] },
  disabled: { opacity: 0.4 },
});

const styles = buttonStyles;
