import { router } from 'expo-router';
import { Pressable } from 'react-native';

import { config } from '@/lib/config';
import { useSession } from '@/lib/session';
import { Screen } from '@/ui/screen';
import { Text } from '@/ui/text';
import { ThemeSwitch } from '@/ui/theme-switch';

/** Perfil. Provisoria: la pantalla del Figma 08 llega en T-16 y Ajustes con cerrar sesión, en T-07. */
export default function PerfilScreen() {
  const signOut = useSession((state) => state.signOut);

  return (
    <Screen>
      <Text variant="title">Perfil</Text>
      <Text tone="secondary">Tu calendario, tus récords y tu progreso llegan en T-16.</Text>

      {/* Tema: provisorio acá hasta que exista Ajustes (T-07). */}
      <Text variant="label" tone="secondary">
        Tema
      </Text>
      <ThemeSwitch />

      <Text variant="bodySm" tone="tertiary">
        Entorno: {config.appEnv} · API: {config.apiUrl}
      </Text>
      {__DEV__ ? (
        <Pressable accessibilityRole="button" onPress={() => router.push('/dev/ui')}>
          <Text variant="cardTitle" tone="amber">
            Ver design system
          </Text>
        </Pressable>
      ) : null}
      <Pressable accessibilityRole="button" onPress={signOut}>
        <Text variant="cardTitle" tone="fire">
          Cerrar sesión
        </Text>
      </Pressable>
    </Screen>
  );
}
