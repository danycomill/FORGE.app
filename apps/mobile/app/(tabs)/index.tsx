import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { useSession } from '@/lib/session';
import { Avatar } from '@/ui/avatar';
import { Screen } from '@/ui/screen';
import { Text } from '@/ui/text';

/** Forja (Home). Provisoria: la pantalla del Figma 01 llega en T-15. */
export default function ForjaScreen() {
  const user = useSession((state) => state.user);

  return (
    <Screen>
      <View style={styles.header}>
        <Text variant="title">FORGE</Text>
        <Avatar
          name={user?.displayName ?? 'Tú'}
          uri={user?.avatarUrl}
          ring
          accessibilityLabel="Abrir tu perfil"
          onPress={() => router.push('/perfil')}
        />
      </View>
      <Text tone="secondary">Tu racha, tu semana y el botón para entrenar llegan en T-15.</Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
});
