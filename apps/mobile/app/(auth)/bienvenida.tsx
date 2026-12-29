import { router } from 'expo-router';
import { useWindowDimensions, View } from 'react-native';

import { LightButton } from '@/ui/buttons';
import { Logo } from '@/ui/logo';
import { Piece } from '@/ui/piece';
import { PrimaryButton } from '@/ui/primary-button';
import { Screen } from '@/ui/screen';
import { Text } from '@/ui/text';
import { space } from '@/ui/theme';
import { makeStyles } from '@/ui/theme-provider';

/** Lo que ocupan el logo, la frase y los botones: el resto es de la pieza. */
const REST = 360;
const MAX_PIECE = 460;

/** Bienvenida (docs/16 §8): la pieza al rojo, FORGE, "Crear cuenta" y "Ya tengo cuenta". */
export default function BienvenidaScreen() {
  const styles = useStyles();
  const window = useWindowDimensions();
  const size = Math.min(window.width * 1.08, window.height - REST, MAX_PIECE);

  return (
    <Screen withTabBar={false}>
      <View style={styles.hero}>
        <Piece heat={0.5} size={size} />
      </View>
      <Logo size={34} />
      <Text variant="name" tone="secondary" style={styles.phrase}>
        Entrena, supera tus marcas y reta a tus amigos.
      </Text>
      <PrimaryButton label="Crear cuenta" onPress={() => router.push('/registro')} />
      <LightButton label="Ya tengo cuenta" onPress={() => router.push('/login')} />
    </Screen>
  );
}

const useStyles = makeStyles(() => ({
  hero: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  phrase: { maxWidth: 320, paddingBottom: space.md },
}));
