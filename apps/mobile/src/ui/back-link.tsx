import { router } from 'expo-router';
import { Pressable } from 'react-native';

import { Text } from './text';

/** "‹ Volver" arriba de las pantallas que se abren sobre las tabs. */
export function BackLink() {
  return (
    <Pressable accessibilityRole="button" hitSlop={8} onPress={() => router.back()}>
      <Text variant="cardTitle" tone="secondary">
        ‹ Volver
      </Text>
    </Pressable>
  );
}
