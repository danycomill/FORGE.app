import { StyleSheet, View } from 'react-native';

import { useSession } from '@/lib/session';
import { PrimaryButton } from '@/ui/primary-button';
import { Screen } from '@/ui/screen';
import { Text } from '@/ui/text';
import { space } from '@/ui/theme';

/** Bienvenida provisoria: "Entrar" abre la app sin cuenta. El registro y el login llegan en T-07. */
export default function BienvenidaScreen() {
  const signIn = useSession((state) => state.signIn);

  return (
    <Screen withTabBar={false}>
      <View style={styles.hero}>
        <Text variant="title">FORGE</Text>
        <Text tone="secondary">Entrena, supera tus marcas y reta a tus amigos.</Text>
      </View>
      <PrimaryButton label="Entrar" onPress={signIn} />
      <Text variant="bodySm" tone="tertiary" style={styles.note}>
        Acceso provisorio: el registro y el login llegan en T-07.
      </Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: {
    flex: 1,
    justifyContent: 'center',
    gap: space.sm,
  },
  note: {
    textAlign: 'center',
  },
});
