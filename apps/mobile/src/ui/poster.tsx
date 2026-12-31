import { useAthleteSex } from '@/lib/athlete';
import pressF from '../../assets/forge/pressF.webp';
import squatM from '../../assets/forge/squatM.webp';
import curlM from '../../assets/forge/curlM.webp';
import athleteF from '../../assets/forge/athleteF.webp';
import { LinearGradient } from 'expo-linear-gradient';
import type { MuscleGroup } from '@forge/shared';
import { useEffect, useId } from 'react';
import { StyleSheet, Image, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, Defs, Path, Text as SvgText, TextPath } from 'react-native-svg';

import { Text } from './text';
import press from '../../assets/forge/press.webp';
import squat from '../../assets/forge/squat.webp';
import curl from '../../assets/forge/curl.webp';
import athlete from '../../assets/forge/athlete.webp';
import { fonts, posterColors, space, type PosterTone } from './theme';
import { makeStyles } from './theme-provider';

/**
 * El cartel de una publicación sin foto (docs/16 §6): un color entero, el número que cuenta la
 * sesión y un disco de gimnasio con la mejor marca grabada, como vienen los de verdad.
 */

/** Como los discos olímpicos, el color dice algo: qué se trabajó. */
const tones: Record<MuscleGroup, PosterTone> = {
  chest: 'orange',
  shoulders: 'orange',
  triceps: 'orange',
  back: 'blue',
  biceps: 'blue',
  forearms: 'blue',
  quads: 'green',
  hamstrings: 'green',
  glutes: 'green',
  calves: 'green',
  core: 'gold',
  full_body: 'gold',
  cardio: 'gold',
};

/** El color del músculo que más se repite. */
export function posterTone(groups: readonly MuscleGroup[]): PosterTone {
  const count = new Map<PosterTone, number>();
  for (const group of groups) count.set(tones[group], (count.get(tones[group]) ?? 0) + 1);
  return [...count].sort((a, b) => b[1] - a[1])[0]?.[0] ?? 'orange';
}

type Stat = { value: string; label: string };

export type PosterProps = {
  tone: PosterTone;
  title: string;
  /** La cifra que manda y qué cuenta. */
  hero: Stat;
  stats?: readonly Stat[];
  /** Lo que lleva grabado el disco: "95 kg" y de qué. */
  mark: { value: string; label: string } | null;
};

export function Poster({ tone, title, hero, stats = [], mark }: PosterProps) {
  const female = useAthleteSex() === 'female';
  const styles = useStyles();
  const { bg, lift } = posterColors[tone];
  const paint = { color: '#FFF' };
  return (
    <View style={[StyleSheet.absoluteFill, styles.poster, { backgroundColor: bg }]}>
      <LinearGradient
        colors={['#111629', bg, lift]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0.75 }}
        style={StyleSheet.absoluteFill}
      />
      <Disc tone={tone} mark={mark} />
      <Text variant="title" numberOfLines={2} style={[styles.title, paint]}>
        {title}
      </Text>
      <Image
        accessible={false}
        source={
          {
            orange: female ? pressF : press,
            blue: female ? curl : curlM,
            green: female ? squat : squatM,
            gold: female ? athleteF : athlete,
          }[tone]
        }
        style={styles.figure}
        resizeMode="contain"
      />
      <LinearGradient colors={['#10132200', '#101322DF', '#101322']} style={styles.fade} />
      <View style={styles.bottom}>
        <View accessible>
          <Text
            variant="hero"
            numberOfLines={1}
            adjustsFontSizeToFit
            style={[paint, { fontSize: 64, lineHeight: 70, letterSpacing: -2.5 }]}
          >
            {hero.value}
          </Text>
          <Text variant="name" style={[styles.unit, paint]}>
            {hero.label}
          </Text>
        </View>
        {stats.length > 0 ? (
          <View style={styles.stats}>
            {stats.map(({ value, label }) => (
              <View key={label} accessible style={styles.stat}>
                <Text variant="stat" style={paint}>
                  {value}
                </Text>
                <Text variant="label" style={paint}>
                  {label}
                </Text>
              </View>
            ))}
          </View>
        ) : null}
      </View>
    </View>
  );
}

const ROLL_MS = 1100;
/** Con más letras que estas, lo grabado se achica para entrar en el arco. */
const RING_LETTERS = 17;
const RING_SIZE = 24;

/** El disco, más grande que el cartel: entra rodando desde el borde y se frena. */
function Disc({ tone, mark }: { tone: PosterTone; mark: PosterProps['mark'] }) {
  const styles = useStyles();
  const id = useId();
  const { deep, lift, ink } = posterColors[tone];
  const roll = useSharedValue(0);
  useEffect(() => {
    roll.value = withTiming(1, { duration: ROLL_MS, easing: Easing.out(Easing.cubic) });
  }, [roll]);
  const style = useAnimatedStyle(() => ({
    transform: [{ translateX: (1 - roll.value) * 140 }, { rotate: `${(1 - roll.value) * 75}deg` }],
  }));
  const ring = (mark?.label ?? 'Forge').toUpperCase();
  const ringSize = RING_SIZE * Math.min(1, RING_LETTERS / ring.length);
  return (
    <Animated.View
      pointerEvents="none"
      accessible={mark !== null}
      accessibilityLabel={mark ? `Mejor marca: ${mark.label}, ${mark.value}` : undefined}
      style={[styles.disc, style]}
    >
      <Svg width="100%" height="100%" viewBox="0 0 400 400">
        <Defs>
          <Path id={`${id}arriba`} d="M62 200A138 138 0 0 1 338 200" />
        </Defs>
        <Circle cx={200} cy={200} r={198} fill={deep} />
        <Circle cx={200} cy={200} r={186} fill="none" stroke={lift} strokeWidth={3} />
        <Circle cx={200} cy={200} r={112} fill={lift} />
        <Circle cx={200} cy={200} r={112} fill="none" stroke={deep} strokeWidth={3} />
        <Circle cx={200} cy={200} r={98} fill="none" stroke={deep} strokeWidth={2} />
        <SvgText fill={ink} fontSize={ringSize} fontFamily={fonts.textBold} letterSpacing={2}>
          {/* Corrido a la izquierda: la derecha del disco queda fuera del cartel. */}
          <TextPath href={`#${id}arriba`} startOffset="34%" textAnchor="middle">
            {ring}
          </TextPath>
        </SvgText>
        {/* El eje, de acero. */}
        <Circle cx={200} cy={200} r={34} fill="#B9C0CB" />
        <Circle cx={200} cy={200} r={34} fill="none" stroke="#7D8694" strokeWidth={3} />
        <Circle cx={200} cy={200} r={19} fill="#2A2F38" />
        {mark ? (
          <SvgText
            x={200}
            y={144}
            fill={ink}
            fontSize={mark.value.length > 7 ? 26 : 34}
            fontFamily={fonts.textBold}
            textAnchor="middle"
          >
            {mark.value}
          </SvgText>
        ) : null}
      </Svg>
    </Animated.View>
  );
}

const useStyles = makeStyles(() => ({
  poster: { overflow: 'hidden', padding: space.xl, justifyContent: 'space-between' },
  // Se va por la derecha: se lee lo grabado y se nota que es enorme.
  disc: { position: 'absolute', width: '64%', aspectRatio: 1, right: '-11%', top: '14%' },
  figure: { position: 'absolute', left: '2%', top: '20%', width: '51%', height: '42%' },
  fade: { position: 'absolute', left: 0, right: 0, top: '43%', bottom: 0 },
  title: { maxWidth: '84%' },
  bottom: { gap: space.sm },
  unit: { marginTop: -space.sm },
  stats: {
    flexDirection: 'row',
    gap: space.lg,
    borderTopWidth: 1,
    borderTopColor: '#FFFFFF35',
    paddingTop: space.sm,
    flexWrap: 'wrap',
  },
  stat: { flexDirection: 'row', alignItems: 'baseline', gap: space.xs + 2 },
}));
