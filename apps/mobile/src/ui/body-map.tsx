import { bodyMuscles, type MuscleSets } from '@forge/shared';
import { useEffect } from 'react';
import { Image, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';
import { useAthleteSex } from '@/lib/athlete';
import maleFront from '../../assets/athletes/male-front.webp';
import maleBack from '../../assets/athletes/male-back.webp';
import femaleFront from '../../assets/athletes/female-front.webp';
import femaleBack from '../../assets/athletes/female-back.webp';
import { STAGGER, timings } from './motion';

// Coordenadas en la lámina original de cada atleta. Cada zona se refleja en el eje del cuerpo.
type Zone = readonly [offset: number, y: number, width: number, height: number, angle: number];
type Regions = Partial<Record<keyof MuscleSets, Zone>>;
const arms: Regions = { shoulders: [80, 161, 42, 45, -25], forearms: [153, 260, 26, 73, -46] };
const front: Regions = {
  ...arms,
  chest: [31, 198, 57, 44, 0],
  core: [0, 271, 86, 94, 0],
  biceps: [108, 204, 31, 61, -43],
  quads: [46, 435, 54, 99, -8],
};
const back: Regions = {
  ...arms,
  back: [26, 220, 51, 126, 8],
  triceps: [110, 205, 33, 68, -43],
  glutes: [40, 365, 73, 72, 0],
  hamstrings: [46, 454, 52, 88, -8],
  calves: [64, 566, 43, 94, -6],
};

export function BodyMap({ sets, height }: { sets: MuscleSets; height: number }) {
  const female = useAthleteSex() === 'female';
  const max = Math.max(1, ...bodyMuscles.map((m) => sets[m] ?? 0));
  const worked = bodyMuscles.filter((m) => sets[m]).sort((a, b) => (sets[b] ?? 0) - (sets[a] ?? 0));
  const scale = height / 1076;
  const box = { width: 538 * scale, height: 731 * scale };
  return (
    <View
      accessible={false}
      importantForAccessibility="no-hide-descendants"
      style={{ flexDirection: 'row', justifyContent: 'center' }}
    >
      {[front, back].map((regions, i) => (
        <View key={i} style={box}>
          <Image
            source={i ? (female ? femaleBack : maleBack) : female ? femaleFront : maleFront}
            style={box}
            resizeMode="stretch"
          />
          {worked.map((m, order) => {
            const zone = regions[m];
            return (
              zone && (
                <Lit
                  key={m}
                  zone={zone}
                  center={i ? (female ? 238 : 254) : 264}
                  scale={scale}
                  heat={0.46 + (0.54 * (sets[m] ?? 0)) / max}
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
function Lit({
  zone,
  center,
  scale,
  heat,
  order,
}: {
  zone: Zone;
  center: number;
  scale: number;
  heat: number;
  order: number;
}) {
  const glow = useSharedValue(0);
  useEffect(() => {
    glow.value = withDelay(order * STAGGER, withTiming(heat, timings.heat));
  }, [glow, heat, order]);
  const lit = useAnimatedStyle(() => ({ opacity: glow.value }));
  const [dx, y, w, h, angle] = zone;
  return (
    <Animated.View style={[{ position: 'absolute', top: 0, left: 0 }, lit]}>
      {(dx ? [1, -1] : [1]).map((sign) => (
        <View
          key={sign}
          style={{
            position: 'absolute',
            left: (center + sign * dx - w / 2) * scale,
            top: (y - h / 2) * scale,
            width: w * scale,
            height: h * scale,
            transform: [{ rotate: angle * sign + 'deg' }],
            backgroundColor: '#ff481cc9',
            borderColor: '#ffb045',
            borderWidth: 1,
            borderRadius: 999,
            shadowColor: '#ff5b13',
            shadowOpacity: 1,
            shadowRadius: 5,
            shadowOffset: { width: 0, height: 0 },
          }}
        />
      ))}
    </Animated.View>
  );
}
