import { bodyMuscles, type MuscleSets } from '@forge/shared';
import { useEffect } from 'react';
import { Image, View, type ImageRequireSource } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';

import espaldaBack from '../../assets/cuerpo/espalda-back.webp';
import espaldaBiceps from '../../assets/cuerpo/espalda-biceps.webp';
import espaldaCalves from '../../assets/cuerpo/espalda-calves.webp';
import espaldaCore from '../../assets/cuerpo/espalda-core.webp';
import espaldaCuerpo from '../../assets/cuerpo/espalda-cuerpo.webp';
import espaldaForearms from '../../assets/cuerpo/espalda-forearms.webp';
import espaldaGlutes from '../../assets/cuerpo/espalda-glutes.webp';
import espaldaHamstrings from '../../assets/cuerpo/espalda-hamstrings.webp';
import espaldaQuads from '../../assets/cuerpo/espalda-quads.webp';
import espaldaShoulders from '../../assets/cuerpo/espalda-shoulders.webp';
import espaldaTriceps from '../../assets/cuerpo/espalda-triceps.webp';
import frenteBiceps from '../../assets/cuerpo/frente-biceps.webp';
import frenteCalves from '../../assets/cuerpo/frente-calves.webp';
import frenteChest from '../../assets/cuerpo/frente-chest.webp';
import frenteCore from '../../assets/cuerpo/frente-core.webp';
import frenteCuerpo from '../../assets/cuerpo/frente-cuerpo.webp';
import frenteForearms from '../../assets/cuerpo/frente-forearms.webp';
import frenteQuads from '../../assets/cuerpo/frente-quads.webp';
import frenteShoulders from '../../assets/cuerpo/frente-shoulders.webp';
import frenteTriceps from '../../assets/cuerpo/frente-triceps.webp';

import { STAGGER, timings } from './motion';
import { makeStyles } from './theme-provider';

type Muscle = (typeof bodyMuscles)[number];

const sides: { body: ImageRequireSource; muscles: Partial<Record<Muscle, ImageRequireSource>> }[] =
  [
    {
      body: frenteCuerpo,
      muscles: {
        biceps: frenteBiceps,
        calves: frenteCalves,
        chest: frenteChest,
        core: frenteCore,
        forearms: frenteForearms,
        quads: frenteQuads,
        shoulders: frenteShoulders,
        triceps: frenteTriceps,
      },
    },
    {
      body: espaldaCuerpo,
      muscles: {
        back: espaldaBack,
        biceps: espaldaBiceps,
        calves: espaldaCalves,
        core: espaldaCore,
        forearms: espaldaForearms,
        glutes: espaldaGlutes,
        hamstrings: espaldaHamstrings,
        quads: espaldaQuads,
        shoulders: espaldaShoulders,
        triceps: espaldaTriceps,
      },
    },
  ];

/** Lo menos que brilla un músculo que sí trabajaste: se tiene que distinguir de uno frío. */
const FAINT = 0.4;

type BodyMapProps = {
  sets: MuscleSets;
  height: number;
};

/** Tu cuerpo de frente y de espalda: cada músculo, tan encendido como lo trabajaste. */
export function BodyMap({ sets, height }: BodyMapProps) {
  const styles = useStyles();
  const max = Math.max(1, ...bodyMuscles.map((muscle) => sets[muscle] ?? 0));
  const worked = bodyMuscles
    .filter((muscle) => sets[muscle])
    .sort((a, b) => (sets[b] ?? 0) - (sets[a] ?? 0));
  const box = { width: height / 2, height };
  return (
    <View accessible={false} importantForAccessibility="no-hide-descendants" style={styles.row}>
      {sides.map(({ body, muscles }, index) => (
        <View key={index} style={[box, index > 0 && { marginLeft: -height * OVERLAP }]}>
          <Image source={body} accessibilityIgnoresInvertColors style={box} />
          {worked.map((muscle, order) => {
            const source = muscles[muscle];
            return (
              source && (
                <Lit
                  key={muscle}
                  source={source}
                  heat={FAINT + (1 - FAINT) * ((sets[muscle] ?? 0) / max)}
                  order={order}
                />
              )
            );
          })}
        </View>
      ))}
    </View>
  );
}

/** El cuadro trae aire a los costados: las dos figuras se acercan. */
const OVERLAP = 0.03;

function Lit({ source, heat, order }: { source: ImageRequireSource; heat: number; order: number }) {
  const styles = useStyles();
  const glow = useSharedValue(0);
  useEffect(() => {
    glow.value = withDelay(order * STAGGER, withTiming(heat, timings.heat));
  }, [glow, heat, order]);
  const lit = useAnimatedStyle(() => ({ opacity: glow.value }));
  return (
    <Animated.Image source={source} accessibilityIgnoresInvertColors style={[styles.fill, lit]} />
  );
}

const useStyles = makeStyles(() => ({
  row: { flexDirection: 'row', justifyContent: 'center' },
  fill: { position: 'absolute', width: '100%', height: '100%' },
}));
