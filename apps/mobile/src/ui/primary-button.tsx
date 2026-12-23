import { LinearGradient } from 'expo-linear-gradient';
import type { LucideIcon } from 'lucide-react-native';
import { Pressable, StyleSheet, View } from 'react-native';

import { Text } from './text';
import { iconSize, iconStroke, radius, size, space } from './theme';
import { useTheme } from './theme-provider';

export type ButtonProps = {
  label: string;
  onPress: () => void;
  icon?: LucideIcon;
  /** Ícono relleno, como el rayo de "Empezar entreno". Solo para formas cerradas. */
  iconFill?: boolean;
  disabled?: boolean;
};

/** CTA principal: pastilla con `gradientPrimary`, ícono opcional y texto sobre el acento. */
export function PrimaryButton({
  label,
  onPress,
  icon: Icon,
  iconFill = false,
  disabled = false,
}: ButtonProps) {
  const { colors, gradients } = useTheme();
  const tint = disabled ? colors.textSecondary : colors.onAccent;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => pressed && styles.pressed}
    >
      <LinearGradient
        colors={disabled ? [colors.track, colors.track] : gradients.primary}
        start={{ x: 0, y: 0.5 }}
        end={{ x: 1, y: 0.5 }}
        style={styles.button}
      >
        <View style={styles.row}>
          {Icon ? (
            <Icon
              color={tint}
              fill={iconFill ? tint : 'none'}
              size={iconSize.button}
              strokeWidth={iconFill ? 0 : iconStroke.regular}
            />
          ) : null}
          <Text variant="button" tone={disabled ? 'secondary' : 'onAccent'}>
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
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  pressed: { opacity: 0.85, transform: [{ scale: 0.98 }] },
  disabled: { opacity: 0.4 },
});

const styles = buttonStyles;
