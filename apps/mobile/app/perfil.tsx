import { router } from 'expo-router';
import { Pressable } from 'react-native';

import { useSession } from '@/lib/session';
import { Screen } from '@/ui/screen';
import { Text } from '@/ui/text';

/**
 * Perfil. Provisoria: la pantalla del Figma 08 llega en T-16. Se abre desde el avatar de Forja
 * como pantalla del stack raíz: una tab oculta con `href: null` no se puede abrir con router.push.
 */
export default function PerfilScreen() {
  const user = useSession((state) => state.user);

  return (
    <Screen withTabBar={false}>
      <Pressable accessibilityRole="button" onPress={() => router.back()}>
        <Text variant="cardTitle" tone="secondary">
          ‹ Volver
        </Text>
      </Pressable>
      <Text variant="title">{user?.displayName ?? 'Perfil'}</Text>
      <Text tone="secondary">Tu calendario, tus récords y tu progreso llegan en T-16.</Text>
      <Pressable accessibilityRole="button" onPress={() => router.push('/rutinas')}>
        <Text variant="cardTitle" tone="fire">
          Mis rutinas
        </Text>
      </Pressable>
      <Pressable accessibilityRole="button" onPress={() => router.push('/ajustes')}>
        <Text variant="cardTitle" tone="fire">
          Ajustes
        </Text>
      </Pressable>
    </Screen>
  );
}
