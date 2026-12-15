import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { PrimaryButton } from '@/ui/primary-button';
import { Screen } from '@/ui/screen';
import { Text } from '@/ui/text';
import { space } from '@/ui/theme';
import { useTheme } from '@/ui/theme-provider';

/** Bienvenida (docs/16 §8): logo FORGE sobre el brillo del anillo, "Crear cuenta" y "Ya tengo cuenta". */
export default function BienvenidaScreen() {
  const { gradients } = useTheme();

  return (
    <Screen withTabBar={false}>
      <View style={styles.hero}>
        <LinearGradient colors={gradients.ring} style={styles.glow} />
        <Text variant="hero" style={styles.logo}>
          FORGE
        </Text>
        <Text tone="secondary" style={styles.center}>
          Entrena, supera tus marcas y reta a tus amigos.
        </Text>
      </View>
      <PrimaryButton label="Crear cuenta" onPress={() => router.push('/registro')} />
      <Pressable
        accessibilityRole="button"
        onPress={() => router.push('/login')}
        style={styles.link}
      >
        <Text variant="cardTitle" tone="secondary">
          Ya tengo cuenta
        </Text>
      </Pressable>
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.md,
  },
  glow: {
    position: 'absolute',
    width: 260,
    height: 260,
    borderRadius: 130,
    opacity: 0.25,
  },
  logo: {
    fontSize: 64,
    lineHeight: 72,
  },
  center: {
    textAlign: 'center',
  },
  link: {
    alignItems: 'center',
    paddingVertical: space.md,
  },
});
