import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { PrimaryButton } from '@/ui/primary-button';
import { RingGauge } from '@/ui/ring-gauge';
import { Screen } from '@/ui/screen';
import { Text } from '@/ui/text';
import { TextLink } from '@/ui/text-link';
import { space } from '@/ui/theme';

/** Bienvenida: el logo sobre el brillo del anillo, "Crear cuenta" y "Ya tengo cuenta" (docs/16 §8). */
export default function BienvenidaScreen() {
  return (
    <Screen withTabBar={false}>
      <View style={styles.hero}>
        <RingGauge progress={0.75} value="FORGE" caption="Tu racha empieza hoy" />
        <Text tone="secondary" style={styles.center}>
          Entrena, supera tus marcas y reta a tus amigos.
        </Text>
      </View>
      <PrimaryButton label="Crear cuenta" onPress={() => router.push('/registro')} />
      <TextLink label="Ya tengo cuenta" onPress={() => router.push('/login')} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: {
    flex: 1,
    justifyContent: 'center',
    gap: space.xxl,
  },
  center: {
    textAlign: 'center',
  },
});
