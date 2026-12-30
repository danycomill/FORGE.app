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
import { ImagePlus, Share } from 'lucide-react-native';
import { useEffect, useRef, useState } from 'react';
import { Vibration, View } from 'react-native';
import Animated, { FadeIn, useSharedValue } from 'react-native-reanimated';

import { forgeKey, useForge } from '@/lib/forge';
import { formatClock, levelLabel, recordLabels, recordValue } from '@/lib/labels';
import { queryClient } from '@/lib/query';
import { useWorkout } from '@/lib/workout';
import { BodyMap } from '@/ui/body-map';
import { LightButton } from '@/ui/buttons';
import { Emblem } from '@/ui/emblem';
import { timings } from '@/ui/motion';
import { Plate } from '@/ui/plate';
import { Brasa } from '@/ui/brasa';
import { PrimaryButton } from '@/ui/primary-button';
import { Roll } from '@/ui/roll';
import { Scene, SceneSheet, SceneStatusBar, useSceneHeight, useSceneInk } from '@/ui/scene';
import { Screen } from '@/ui/screen';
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
  // Cómo estaba la brasa antes de este entreno: desde ahí se calienta.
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

  const { strike, forged, shown, gained } = useForging(before, ready ? forge.data : undefined);
  const scrollY = useSharedValue(0);
  const sceneHeight = useSceneHeight();

  if (!result && !pending) {
    return (
      <Screen withTabBar={false} style={styles.nothing}>
        <Brasa playful size={128} heat="cold" mood="asleep" />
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
    <Screen
      withTabBar={false}
      scroll
      scrollY={scrollY}
      scene={
        <Scene
          height={sceneHeight}
          scrollY={scrollY}
          heat={shown?.heat ?? 'cold'}
          mood={forged ? 'happy' : 'effort'}
          progress={shown ? levelProgress(shown.temperature, shown.level) : 0}
          cheer={strike}
          strike={strike}
        />
      }
      style={styles.screen}
    >
      <SceneStatusBar />
      <SceneSheet scene={sceneHeight} over={shown ? <Streak days={shown.streakDays} /> : null}>
        {shown ? (
          <View accessible accessibilityLiveRegion="polite">
            <Text variant="title">
              {forged && gained > 0
                ? `+${formatNumber(gained)}° para tu brasa`
                : 'Así está tu brasa'}
            </Text>
            <Text tone="secondary">
              {formatNumber(shown.temperature)}° · {levelLabel(shown.level, shown.heat)}
            </Text>
          </View>
        ) : null}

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
                Duró menos de {trainedDayMinDurationSec / 60} minutos: queda en tu historial, pero
                no suma a la racha.
              </Text>
            ) : null}

            {records.length === 0 ? (
              <Text tone="secondary">Hoy no hubo récords. La próxima vas por ellos.</Text>
            ) : (
              <Plate
                hot
                title={`${records.length} ${records.length === 1 ? 'récord nuevo' : 'récords nuevos'}`}
                aside={<Emblem name="medal" />}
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
              {result?.postId ? (
                <LightButton
                  label="Sumar una foto"
                  icon={ImagePlus}
                  onPress={() => router.push(`/publicacion/editar/${result.postId}`)}
                />
              ) : null}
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
      </SceneSheet>
    </Screen>
  );
}

/** Tres golpes de martillo, cada uno más fuerte. El último deja la brasa en su temperatura. */
const STRIKES = [260, 720, 1180] as const;
const REVEAL_MS = 900;

/**
 * El momento de la app: tu entreno, a golpes, enciende la brasa, que sube lo que ganó. `after` es con
 * este entreno contado: hasta que llega, la brasa espera como estaba.
 */
function useForging(before: Forge | undefined, after: Forge | undefined) {
  const [strike, setStrike] = useState(0);
  const struck = useRef(false);
  const ready = after !== undefined;
  useEffect(() => {
    if (!ready || struck.current) return;
    const timers = STRIKES.map((at, index) =>
      setTimeout(() => {
        struck.current = true;
        setStrike(index + 1);
        Vibration.vibrate(index === 2 ? 42 : 18);
      }, at),
    );
    return () => timers.forEach(clearTimeout);
  }, [ready]);

  // El número sube con el último golpe. Si se abrió sin saber la racha de antes, ya va el de ahora.
  const forged = strike === STRIKES.length;
  return {
    strike,
    forged,
    shown: forged ? after : (before ?? after),
    gained: before && after ? after.temperature - before.temperature : 0,
  };
}

function Streak({ days }: { days: number }) {
  const styles = useStyles();
  const ink = useSceneInk();
  return (
    <View accessible style={styles.streak}>
      <Roll value={formatNumber(days)} variant="hero" color={ink} scale={days > 999 ? 0.62 : 0.9} />
      <Text variant="cardTitle" style={{ color: ink }}>
        {days === 1 ? 'día seguido' : 'días seguidos'}
      </Text>
    </View>
  );
}

const useStyles = makeStyles(() => ({
  flex: { flex: 1 },
  screen: { gap: 0, paddingTop: 0 },
  nothing: { justifyContent: 'center' },
  streak: { alignSelf: 'flex-start' },
  body: { gap: space.xxl },
  block: { gap: space.lg },
  record: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
  },
  actions: { gap: space.sm },
}));
