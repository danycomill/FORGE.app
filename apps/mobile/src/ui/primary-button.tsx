import { LinearGradient } from 'expo-linear-gradient';
import { Pressable, StyleSheet } from 'react-native';

import { Text } from './text';
import { colors, gradients, radius, size, space } from './theme';

type PrimaryButtonProps = {
  label: string;
  onPress: () => void;
};

/** CTA principal: pastilla con `gradientPrimary` y texto oscuro. Versión inicial: T-04 la completa. */
export function PrimaryButton({ label, onPress }: PrimaryButtonProps) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress}>
      <LinearGradient
        colors={gradients.primary}
        start={{ x: 0, y: 0.5 }}
        end={{ x: 1, y: 0.5 }}
        style={styles.button}
      >
        <Text variant="button" style={styles.label}>
          {label}
        </Text>
      </LinearGradient>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    height: size.cta,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: space.xxl,
    borderRadius: radius.pill,
  },
  label: {
    color: colors.bg,
  },
});
