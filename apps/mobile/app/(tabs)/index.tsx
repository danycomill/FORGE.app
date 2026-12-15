import { router } from 'expo-router';
import { User } from 'lucide-react-native';
import { Pressable, StyleSheet, View } from 'react-native';

import { Screen } from '@/ui/screen';
import { Text } from '@/ui/text';
import { colors, radius, size } from '@/ui/theme';

/** Forja (Home). Provisoria: la pantalla del Figma 01 llega en T-15. */
export default function ForjaScreen() {
  return (
    <Screen>
      <View style={styles.header}>
        <Text variant="title">FORGE</Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Abrir tu perfil"
          onPress={() => router.push('/perfil')}
          style={styles.avatar}
        >
          <User color={colors.text} size={size.icon} strokeWidth={size.iconStroke} />
        </Pressable>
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
  avatar: {
    width: size.avatarHeader,
    height: size.avatarHeader,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.pill,
    borderWidth: 2,
    borderColor: colors.fire,
    backgroundColor: colors.surfaceRaised,
  },
});
