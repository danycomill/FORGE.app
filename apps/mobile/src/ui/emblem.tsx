import pin from '../../assets/forge/map.png';
import art_shield from '../../assets/forge/shield.png';
import art_medal from '../../assets/forge/medal.png';
import art_cup from '../../assets/forge/cup.png';
import art_bell from '../../assets/forge/bell.png';
import art_dumbbell from '../../assets/forge/dumbbell.png';
import art_shoe from '../../assets/forge/shoe.png';
import art_phone from '../../assets/forge/phone.png';
import art_lock from '../../assets/forge/lock.png';
import art_apple from '../../assets/forge/apple.png';
import art_spark from '../../assets/forge/spark.png';
import art_glass from '../../assets/forge/glass.png';
import art_clock from '../../assets/forge/clock.png';
import { Image, type ImageSourcePropType, View } from 'react-native';

import { Drawing } from './drawing';
import { emblems, type EmblemName } from './emblem-art';
import { useTheme } from './theme-provider';

export type { EmblemName };

const badges: Partial<Record<EmblemName, ImageSourcePropType>> = {
  pin,
  shield: art_shield,
  medal: art_medal,
  cup: art_cup,
  bell: art_bell,
  dumbbell: art_dumbbell,
  shoe: art_shoe,
  phone: art_phone,
  lock: art_lock,
  apple: art_apple,
  spark: art_spark,
  glass: art_glass,
  clock: art_clock,
};
type EmblemProps = {
  name: EmblemName;
  size?: number;
  /** Sin su color detrás: el dibujo solo, más grande. */
  bare?: boolean;
};

/** Un dibujo sobre su color. Lo que quiere decir va siempre escrito al lado. */
export function Emblem({ name, size = 48, bare = false }: EmblemProps) {
  const { colors } = useTheme();
  const image = badges[name];
  const side = bare ? size : size * 0.84;
  const { paper, strokes } = emblems[name];
  return (
    <View
      accessible={false}
      importantForAccessibility="no-hide-descendants"
      style={[
        { width: size, height: size, alignItems: 'center', justifyContent: 'center' },
        !bare && { borderRadius: size * 0.32, backgroundColor: colors[paper] },
      ]}
    >
      {image ? (
        <Image source={image} resizeMode="contain" style={{ width: side, height: side }} />
      ) : (
        <Drawing strokes={strokes} size={bare ? size : size * 0.72} />
      )}
    </View>
  );
}
