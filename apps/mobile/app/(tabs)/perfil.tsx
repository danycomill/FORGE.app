import { router } from 'expo-router';
import { Pressable } from 'react-native';

import { useSession } from '@/lib/session';
import { Screen } from '@/ui/screen';
import { Text } from '@/ui/text';

/** Perfil. Provisoria: la pantalla del Figma 08 llega en T-16. */
export default function PerfilScreen() {
  const user = useSession((state) => state.user);

  return (
    <Screen>
      <Text variant="title">{user?.displayName ?? 'Perfil'}</Text>
      <Text tone="secondary">Tu calendario, tus récords y tu progreso llegan en T-16.</Text>
      <Pressable accessibilityRole="button" onPress={() => router.push('/ajustes')}>
        <Text variant="cardTitle" tone="fire">
          Ajustes
        </Text>
      </Pressable>
    </Screen>
  );
}
