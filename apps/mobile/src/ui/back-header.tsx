import { router } from 'expo-router';
import { ChevronLeft } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { IconButton } from './buttons';
import { Text } from './text';
import { space } from './theme';

type BackHeaderProps = {
  title: string;
  subtitle?: string;
  /** Sin botón de volver, por ejemplo en el primer paso del onboarding. */
  hideBack?: boolean;
  /** Por defecto vuelve a la pantalla anterior. */
  onBack?: () => void;
};

/** Volver + título Unbounded + bajada: registro, login, onboarding y Ajustes. */
export function BackHeader({ title, subtitle, hideBack = false, onBack }: BackHeaderProps) {
  return (
    <View style={styles.root}>
      {hideBack ? null : (
        <IconButton
          icon={ChevronLeft}
          accessibilityLabel="Volver"
          onPress={onBack ?? (() => router.back())}
        />
      )}
      <View style={styles.text}>
        <Text variant="title" accessibilityRole="header">
          {title}
        </Text>
        {subtitle ? <Text tone="secondary">{subtitle}</Text> : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { gap: space.xl },
  text: { gap: space.xs },
});
