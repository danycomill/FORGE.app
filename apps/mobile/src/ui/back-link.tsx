import { router } from 'expo-router';
import { Pressable } from 'react-native';

import { Text } from './text';

/** Vuelve atrás. Quien entró por un link no tiene a dónde volver: va a Forja. */
export const goBack = (): void => (router.canGoBack() ? router.back() : router.replace('/'));

/** "‹ Volver" arriba de las pantallas que se abren sobre las tabs. */
export function BackLink() {
  return (
    <Pressable accessibilityRole="button" hitSlop={8} onPress={goBack}>
      <Text variant="cardTitle" tone="secondary">
        ‹ Volver
      </Text>
    </Pressable>
  );
}
