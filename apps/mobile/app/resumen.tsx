import {
  bodyMuscles,
  formatNumber,
  levelProgress,
  mainRecords,
  muscleSets,
  trainedDayMinDurationSec,
  type Forge,
} from '@forge/shared';
import { router } from 'expo-router';
import { Share } from 'lucide-react-native';
import { useEffect, useRef, useState } from 'react';
import { Vibration, View } from 'react-native';
import Animated, {
  FadeIn,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { forgeKey, useForge } from '@/lib/forge';
import { formatClock, levelLabel, recordLabels, recordValue } from '@/lib/labels';
import { queryClient } from '@/lib/query';
import { useWorkout } from '@/lib/workout';
import { BodyMap } from '@/ui/body-map';
import { LightButton } from '@/ui/buttons';
import { Forged } from '@/ui/forged';
import { springs, timings } from '@/ui/motion';
import { PieceView } from '@/ui/piece';
import { PieceStage } from '@/ui/piece-stage';
import { Plate } from '@/ui/plate';
import { PrimaryButton } from '@/ui/primary-button';
import { Roll } from '@/ui/roll';
import { Screen } from '@/ui/screen';
import { Sparks } from '@/ui/sparks';
import { StatTiles } from '@/ui/stats';
import { Text } from '@/ui/text';
import { space } from '@/ui/theme';
import { makeStyles } from '@/ui/theme-provider';

/** Resumen al terminar (T-11). Si no hay señal, espera a que la cola suba el entreno. */
export default function ResumenScreen() {
  const styles = useStyles();
  const result = useWorkout((s) => s.lastResult);
  const pending = useWorkout((s) => s.outbox.finish !== null);
  const sync = useWorkout((s) => s.sync);
  const catalog = useWorkout((s) => s.catalog);
  // Cómo estaba la pieza antes de este entreno: desde ahí se calienta.
  const [before] = useState(() => queryClient.getQueryData<Forge>(forgeKey));
  const forge = useForge();
  const ready = result !== null && !forge.isFetching;

  // Se borra al salir y no al tocar "Listo": si no, la pantalla se ve vacía mientras se cierra.
  useEffect(
    () => () => {
      useWorkout.setState({ lastResult: null });
    },
    [],
  );

  if (!result && !pending) {
    return (
      <Screen withTabBar={false} style={styles.nothing}>
        <Text variant="name">No hay un entreno para mostrar.</Text>
        <LightButton label="Volver a Forja" onPress={() => router.dismissTo('/')} />
      </Screen>
    );
  }

  const workout = result?.workout;
  const muscles = workout ? muscleSets([workout]) : {};
  // Uno por ejercicio, como en la publicación: el número coincide con el del entreno y el perfil.
  const records = mainRecords(
    (result?.newRecords ?? []).map((record) => ({
      ...record,
      exerciseName: catalog[record.exerciseId]?.name ?? 'Ejercicio',
    })),
  );

  return (
    <Screen withTabBar={false} scroll style={styles.screen}>
      <Forging before={before} after={ready ? forge.data : undefined} />

      {workout ? (
        <Animated.View
          entering={FadeIn.delay(REVEAL_MS).duration(timings.enter.duration)}
          style={styles.body}
        >
          <View style={styles.block}>
            <Text variant="name" accessibilityRole="header">
              {workout.title}
            </Text>
            <StatTiles
              tiles={[
                { value: formatClock(workout.durationSec ?? 0), label: 'duración' },
                { value: formatNumber(workout.volumeKg), label: 'kg volumen' },
                { value: String(workout.setsCount), label: 'series' },
              ]}
            />
          </View>

          {(workout.durationSec ?? 0) < trainedDayMinDurationSec ? (
            <Text tone="secondary">
              Duró menos de {trainedDayMinDurationSec / 60} minutos: queda en tu historial, pero no
              suma a la racha.
            </Text>
          ) : null}

          {records.length === 0 ? (
            <Text tone="secondary">Hoy no hubo récords. La próxima vas por ellos.</Text>
          ) : (
            <Plate
              hot
              title={`${records.length} ${records.length === 1 ? 'récord nuevo' : 'récords nuevos'}`}
              aside={<Forged name="medal" size={72} alive />}
            >
              {records.map((record) => (
                <View key={record.exerciseId} accessible style={styles.record}>
                  <View style={styles.flex}>
                    <Text>{record.exerciseName}</Text>
                    <Text variant="bodySm" tone="secondary">
                      {recordLabels[record.type]}
                      {record.previousValue !== null
                        ? ` · antes ${recordValue(record.type, record.previousValue)}`
                        : ' · primera marca'}
                    </Text>
                  </View>
                  <Text variant="stat" tone="fire">
                    {recordValue(record.type, record.value)}
                  </Text>
                </View>
              ))}
            </Plate>
          )}

          {bodyMuscles.some((muscle) => muscles[muscle]) ? (
            <Plate title="Lo que encendiste">
              <BodyMap sets={muscles} height={300} />
            </Plate>
          ) : null}

          <View style={styles.actions}>
            <PrimaryButton
              label="Compartir"
              icon={Share}
              onPress={() => router.push(`/compartir/${workout.id}`)}
            />
            <LightButton label="Listo" onPress={() => router.dismissTo('/')} />
          </View>
        </Animated.View>
      ) : (
        <View style={styles.block}>
          <Text variant="name">Guardando tu entreno…</Text>
          {sync.status === 'offline' ? (
            <Text tone="secondary">
              No hay señal. Queda guardado en el teléfono y se sube solo cuando vuelva.
            </Text>
          ) : null}
          <LightButton label="Volver a Forja" onPress={() => router.dismissTo('/')} />
        </View>
      )}
    </Screen>
  );
}

/** Tres golpes de martillo, cada uno más caliente. El último deja la pieza en su temperatura. */
const STRIKES = [
  { at: 260, flare: 0.16, x: 0.3, y: 0.34 },
  { at: 720, flare: 0.3, x: 0.44, y: 0.24 },
  { at: 1180, flare: 0.5, x: 0.27, y: 0.5 },
] as const;
const LAST_STRIKE_MS = STRIKES[2].at;
const REVEAL_MS = 900;

type ForgingProps = {
  before: Forge | undefined;
  /** Con este entreno contado. Hasta que llega, la pieza espera como estaba. */
  after: Forge | undefined;
};

/** El momento de la app: tu entreno, a golpes, calienta la pieza y suma el día a tu racha. */
function Forging({ before, after }: ForgingProps) {
  const styles = useStyles();
  const heatOf = (forge: Forge | undefined) =>
    forge ? levelProgress(forge.temperature, forge.level) : 0;
  const heat = useSharedValue(heatOf(before));
  const hit = useSharedValue(1);
  const pop = useSharedValue(1);
  const struck = useRef(false);
  const [strike, setStrike] = useState(0);
  const [forged, setForged] = useState(false);
  const target = heatOf(after);

  useEffect(() => {
    if (!after) return;
    if (struck.current) {
      heat.value = withTiming(target, timings.heat);
      return;
    }
    const timers = STRIKES.map(({ at, flare }, index) =>
      setTimeout(() => {
        struck.current = true;
        setStrike(index + 1);
        Vibration.vibrate(index === 2 ? 42 : 18);
        hit.value = withSequence(
          withTiming(index === 2 ? 0.95 : 0.972, { duration: 60 }),
          withSpring(1, springs.pop),
        );
        // El golpe la enciende de más y después se asienta, como el acero de verdad.
        heat.value = withSequence(
          withTiming(Math.min(1, target + flare), { duration: 90 }),
          withTiming(target, timings.heat),
        );
      }, at),
    );
    timers.push(
      setTimeout(() => {
        setForged(true);
        pop.value = withSequence(withTiming(1.06, { duration: 70 }), withSpring(1, springs.pop));
      }, LAST_STRIKE_MS),
    );
    return () => timers.forEach(clearTimeout);
  }, [after, target, heat, hit, pop]);

  const hitStyle = useAnimatedStyle(() => ({ transform: [{ scale: hit.value }] }));
  const popStyle = useAnimatedStyle(() => ({ transform: [{ scale: pop.value }] }));
  const at = STRIKES[Math.max(0, strike - 1)] ?? STRIKES[0];

  // El número sube con el último golpe. Si se abrió sin saber la racha de antes, ya va el de ahora.
  const shown = forged ? after : (before ?? after);
  const gained = before && after ? after.temperature - before.temperature : 0;
  return (
    <PieceStage
      piece={(side) => (
        <View style={{ width: side, height: side }}>
          <Animated.View style={hitStyle}>
            <PieceView heat={heat} size={side} />
          </Animated.View>
          <Sparks strike={strike} x={side * at.x} y={side * at.y} reach={side * 0.42} />
        </View>
      )}
    >
      {shown ? (
        <>
          <Animated.View
            accessible
            accessibilityLiveRegion="polite"
            style={[styles.streak, popStyle]}
          >
            <Roll
              value={formatNumber(shown.streakDays)}
              variant="hero"
              scale={shown.streakDays > 999 ? 0.8 : 1}
            />
            <Text variant="name" style={styles.unit}>
              {shown.streakDays === 1 ? 'día seguido' : 'días seguidos'}
            </Text>
          </Animated.View>
          <Text tone="secondary">
            {forged && gained > 0 ? <Text tone="fire">+{formatNumber(gained)}° · </Text> : null}
            {formatNumber(shown.temperature)}° · {levelLabel(shown.level, shown.heat)}
          </Text>
        </>
      ) : null}
    </PieceStage>
  );
}

const useStyles = makeStyles(() => ({
  flex: { flex: 1 },
  screen: { gap: space.xxl, paddingTop: space.xxxl },
  nothing: { justifyContent: 'center' },
  streak: { alignSelf: 'flex-start', transformOrigin: 'bottom left' },
  unit: { marginTop: -space.sm },
  body: { gap: space.xxl },
  block: { gap: space.lg },
  record: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
  },
  actions: { gap: space.sm },
}));
