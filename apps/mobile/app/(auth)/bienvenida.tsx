import { router } from 'expo-router';
import { useState } from 'react';
import { useWindowDimensions, View } from 'react-native';

import { LightButton } from '@/ui/buttons';
import { Logo } from '@/ui/logo';
import { PrimaryButton } from '@/ui/primary-button';
import { Scene, SceneSheet, SceneStatusBar, useSceneInk } from '@/ui/scene';
import { Screen } from '@/ui/screen';
import { Text } from '@/ui/text';
import { space } from '@/ui/theme';
import { makeStyles } from '@/ui/theme-provider';

/** Lo que ocupan la frase y los botones: el resto es paisaje. */
const REST = 290;

/** Bienvenida (docs/16 §8): la brasa sube el cerro, FORGE, "Crear cuenta" y "Ya tengo cuenta". */
export default function BienvenidaScreen() {
  const styles = useStyles();
  const { height } = useWindowDimensions();
  const [cheers, setCheers] = useState(0);
  const scene = height - REST;

  return (
    <Screen
      withTabBar={false}
      scroll
      scene={
        <Scene
          height={scene}
          clear={scene < 420}
          heat="hot"
          mood="happy"
          progress={0.62}
          cheer={cheers}
        />
      }
      style={styles.screen}
    >
      <SceneStatusBar />
      <SceneSheet
        scene={scene}
        onPoke={() => setCheers((count) => count + 1)}
        over={
          <View style={styles.logo}>
            <Logo size={38} ink={useSceneInk()} />
          </View>
        }
      >
        <Text variant="title">Entrena, supera tus marcas y reta a tus amigos.</Text>
        <View style={styles.actions}>
          <PrimaryButton heat label="Crear cuenta" onPress={() => router.push('/registro')} />
          <LightButton label="Ya tengo cuenta" onPress={() => router.push('/login')} />
        </View>
      </SceneSheet>
    </Screen>
  );
}

const useStyles = makeStyles(() => ({
  screen: { gap: 0, paddingTop: 0 },
  logo: { alignItems: 'center', paddingTop: space.xxxl },
  actions: { gap: space.md },
}));
