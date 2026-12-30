import { useEffect } from 'react';
import { Image, View, type ImageSourcePropType } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';

import cadenaRota from '../../assets/objetos/cadena-rota.webp';
import cadena from '../../assets/objetos/cadena.webp';
import camara from '../../assets/objetos/camara.webp';
import campana from '../../assets/objetos/campana.webp';
import copa from '../../assets/objetos/copa.webp';
import engranaje from '../../assets/objetos/engranaje.webp';
import escudo from '../../assets/objetos/escudo.webp';
import lugar from '../../assets/objetos/lugar.webp';
import lupa from '../../assets/objetos/lupa.webp';
import martillo from '../../assets/objetos/martillo.webp';
import medalla from '../../assets/objetos/medalla.webp';
import plan from '../../assets/objetos/plan.webp';
import yunque from '../../assets/objetos/yunque.webp';

import { springs } from './motion';
import { useTheme } from './theme-provider';

const objects = {
  /** Algo se cortó: sin señal o un error. */
  broken: cadenaRota,
  /** Gente unida: amigos, seguidores. */
  chain: cadena,
  camera: camara,
  bell: campana,
  cup: copa,
  gear: engranaje,
  shield: escudo,
  pin: lugar,
  lens: lupa,
  hammer: martillo,
  medal: medalla,
  plan,
  anvil: yunque,
} satisfies Record<string, ImageSourcePropType>;

export type ForgedName = keyof typeof objects;

type ForgedProps = {
  name: ForgedName;
  size: number;
  /** Cae en su lugar y queda flotando, con luz detrás. Para el protagonista de una pantalla. */
  alive?: boolean;
  /** Sin la luz detrás: donde el borde de una lista la cortaría. */
  unlit?: boolean;
};

/**
 * Un objeto de acero martillado, del mismo taller que la pieza. Es dibujo: lo que quiere decir va
 * siempre escrito al lado.
 */
export function Forged({ name, size, alive = false, unlit = false }: ForgedProps) {
  const box = { width: size, height: size };
  const image = (
    <Image
      source={objects[name]}
      accessibilityIgnoresInvertColors
      resizeMode="contain"
      style={box}
    />
  );
  return (
    <View accessible={false} importantForAccessibility="no-hide-descendants" style={box}>
      {alive ? (
        <>
          {unlit ? null : <Halo size={size} />}
          <Alive>{image}</Alive>
        </>
      ) : (
        image
      )}
    </View>
  );
}

function Alive({ children }: { children: React.ReactNode }) {
  const reduced = useReducedMotion();
  const drop = useSharedValue(0);
  const float = useSharedValue(0);
  useEffect(() => {
    drop.value = withSpring(1, springs.drop);
    if (reduced) return;
    float.value = withDelay(
      700,
      withRepeat(withTiming(1, { duration: 2800, easing: Easing.inOut(Easing.sin) }), -1, true),
    );
  }, [drop, float, reduced]);
  const style = useAnimatedStyle(() => ({
    opacity: Math.min(1, drop.value * 2),
    transform: [
      { translateY: (1 - drop.value) * -46 - float.value * 7 },
      { rotate: `${(1 - drop.value) * -14 + float.value * 2.4}deg` },
    ],
  }));
  return <Animated.View style={style}>{children}</Animated.View>;
}

/** La luz que recorta el objeto contra el fondo. */
function Halo({ size }: { size: number }) {
  const { colors } = useTheme();
  const wide = size * 1.9;
  const offset = (size - wide) / 2;
  return (
    <View
      pointerEvents="none"
      style={{ position: 'absolute', left: offset, top: offset, width: wide, height: wide }}
    >
      <Svg width="100%" height="100%">
        <Defs>
          <RadialGradient id="halo" cx="50%" cy="50%" r="50%">
            <Stop offset="0" stopColor={colors.heat} stopOpacity={0.34} />
            <Stop offset="0.5" stopColor={colors.heat} stopOpacity={0.1} />
            <Stop offset="1" stopColor={colors.heat} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Rect width="100%" height="100%" fill="url(#halo)" />
      </Svg>
    </View>
  );
}
