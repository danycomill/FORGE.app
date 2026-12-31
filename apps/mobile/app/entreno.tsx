import { formatKg, formatNumber } from '@forge/shared';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { ChevronDown, MoreHorizontal, Plus } from 'lucide-react-native';
import { useCallback, useEffect, useState } from 'react';
import { KeyboardAvoidingView, StyleSheet, Vibration, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ask } from '@/lib/dialog';
import { useSecondsSince } from '@/lib/clock';
import { formatClock, muscleGroupLabels } from '@/lib/labels';
import { setWorkoutScreenOpen } from '@/lib/rest-notification';
import { livePRs, marksFrom, useWorkout, workoutTotals, type LiveExercise } from '@/lib/workout';
import { Brasa } from '@/ui/brasa';
import { IconButton, LightButton, TextLink } from '@/ui/buttons';
import { ExerciseArt } from '@/ui/exercise-art';
import { LivePill } from '@/ui/pill';
import { PrimaryButton } from '@/ui/primary-button';
import { Screen } from '@/ui/screen';
import { StatTiles } from '@/ui/stats';
import { Text } from '@/ui/text';
import { radius, size, space, type } from '@/ui/theme';
import { makeStyles, useTheme } from '@/ui/theme-provider';
import { ExerciseSection, GhostLine, RestBar, SetsTable } from '@/ui/workout';

/** Lo que se ve antes de sumar el primer ejercicio. */
const opener = { slug: 'peso-muerto', equipment: 'barbell' } as const;
const OPENER = 300;

/** Pantalla 02 · Entreno en vivo (T-11). Pensada para usarse con una mano entre series. */
export default function EntrenoScreen() {
  const { gradients } = useTheme();
  const styles = useStyles();
  const [picked, setPicked] = useState<string | null>(null);
  const insets = useSafeAreaInsets();
  const active = useWorkout((s) => s.active);
  const outbox = useWorkout((s) => s.outbox);
  const catalog = useWorkout((s) => s.catalog);
  const history = useWorkout((s) => s.history);
  const offline = useWorkout((s) => s.sync.status === 'offline');
  const { addRest, skipRest, finish, discard } = useWorkout.getState();

  const onRestDone = useCallback(() => {
    const endsAt = useWorkout.getState().active?.rest?.endsAt;
    // Si terminó con la app en segundo plano ya avisó la notificación: no vibra de nuevo al volver.
    if (endsAt && Date.now() - Date.parse(endsAt) < 2000) Vibration.vibrate([0, 350, 150, 350]);
    useWorkout.getState().skipRest();
  }, []);

  // Con esta pantalla abierta el descanso avisa vibrando; si no, con una notificación.
  useEffect(() => {
    setWorkoutScreenOpen(true);
    return () => setWorkoutScreenOpen(false);
  }, []);

  if (!active || outbox.finish || outbox.discard) {
    return (
      <Screen withTabBar={false}>
        <Text tone="secondary">No tienes un entreno en curso.</Text>
        <LightButton label="Volver a Forja" onPress={() => router.dismissTo('/')} />
      </Screen>
    );
  }

  const totals = workoutTotals(active, catalog, history);
  // El ejercicio que se está haciendo: el que se tocó y, cuando lo termina, el primero con series
  // por hacer. Si no queda ninguno, sigue en el último: lo más común es sumarle otra serie.
  const isOpen = ({ sets }: LiveExercise) => sets.some((set) => set.completedAt === null);
  const chosen = active.exercises.find((item) => item.exerciseId === picked);
  const nextOpen = active.exercises.find(isOpen);
  const currentId = (chosen && isOpen(chosen) ? chosen : (nextOpen ?? chosen))?.exerciseId;

  const allDone = totals.setsCount > 0 && !nextOpen;

  const onFinish = () => {
    if (totals.setsCount === 0) {
      ask('Todavía no marcaste ninguna serie', 'Marca al menos una con ✓ para terminar.', [
        { text: 'Seguir entrenando', style: 'cancel' },
      ]);
      return;
    }
    ask('¿Terminar el entreno?', 'Se guarda y se publica en tu feed.', [
      { text: 'Seguir', style: 'cancel' },
      {
        text: 'Terminar',
        onPress: () => {
          finish({ publish: true });
          router.replace('/resumen');
        },
      },
    ]);
  };

  const onMenu = () =>
    ask(active.title, undefined, [
      {
        text: 'Descartar entreno',
        style: 'destructive',
        onPress: () =>
          ask('¿Descartar el entreno?', 'Se borran todas sus series.', [
            { text: 'Cancelar', style: 'cancel' },
            {
              text: 'Descartar',
              style: 'destructive',
              onPress: () => {
                discard();
                router.dismissTo('/');
              },
            },
          ]),
      },
      { text: 'Cancelar', style: 'cancel' },
    ]);

  // Con el teclado abierto se achica solo la lista, y así la serie que se escribe queda a la vista. El
  // pie es absoluto: se queda abajo, tapado por el teclado.
  return (
    <KeyboardAvoidingView style={styles.root} behavior="padding">
      {/* Lugar para el pie fijo, siempre con la barra de descanso: si se achicara cuando termina el
          descanso, la lista saltaría justo cuando se va a tocar la serie que sigue. */}
      <Screen
        withTabBar={false}
        scroll
        sky="ember"
        header={
          <View style={styles.topBar}>
            <IconButton
              icon={ChevronDown}
              accessibilityLabel="Minimizar el entreno"
              onPress={() => router.dismissTo('/')}
            />
            <View style={styles.clock}>
              <Elapsed startedAt={active.startedAt} />
              <LivePill
                gym={active.verified ? (active.gymName ?? undefined) : undefined}
                verified={active.verified ?? false}
              />
            </View>
            <View style={styles.topActions}>
              {allDone ? null : (
                <TextLink
                  label="Terminar"
                  accessibilityLabel="Terminar y publicar"
                  onPress={onFinish}
                />
              )}
              <IconButton
                icon={MoreHorizontal}
                accessibilityLabel="Opciones del entreno"
                onPress={onMenu}
              />
            </View>
          </View>
        }
        style={[
          styles.screen,
          { paddingBottom: insets.bottom + size.restBar + size.cta + space.xxxl },
        ]}
      >
        <View style={styles.titleRow}>
          <Text variant="title" accessibilityRole="header" style={styles.flex}>
            {active.title}
          </Text>
          <Brasa
            playful
            size={88}
            heat={totals.prCount > 0 ? 'molten' : 'hot'}
            mood={active.rest ? 'calm' : 'effort'}
            cheer={totals.setsCount}
          />
        </View>
        <StatTiles
          tiles={[
            { value: formatNumber(totals.volumeKg), label: 'kg volumen' },
            { value: String(totals.setsCount), label: 'series' },
            { value: String(totals.prCount), label: 'récords', highlight: totals.prCount > 0 },
          ]}
        />

        {active.exercises.map((exercise, index) => (
          <ExerciseBlock
            key={exercise.exerciseId}
            exercise={exercise}
            index={index}
            total={active.exercises.length}
            current={exercise.exerciseId === currentId}
            open={exercise.exerciseId === currentId || exercise.exerciseId === picked}
            onFocus={() => setPicked(exercise.exerciseId)}
          />
        ))}

        <View style={styles.add}>
          {active.exercises.length === 0 ? (
            <>
              <View style={styles.first}>
                <ExerciseArt exercise={opener} size={OPENER} moving bare />
              </View>
              <Text tone="secondary">
                Suma el primer ejercicio. Tus kilos y repeticiones de la última vez ya vienen
                puestos.
              </Text>
              <PrimaryButton
                icon={Plus}
                label="Agregar ejercicio"
                onPress={() => router.push('/ejercicios')}
              />
            </>
          ) : (
            <LightButton
              icon={Plus}
              label="Agregar ejercicio"
              onPress={() => router.push('/ejercicios')}
            />
          )}
        </View>

        {/* Guarda su lugar aunque haya señal, también para que la lista no salte. */}
        <View style={styles.offline}>
          {offline ? (
            <Text variant="bodySm" tone="secondary">
              Sin señal: tus series quedan guardadas en el teléfono y se suben solas.
            </Text>
          ) : null}
        </View>
      </Screen>

      <View
        pointerEvents="box-none"
        style={[styles.footer, { paddingBottom: insets.bottom + space.md }]}
      >
        <LinearGradient
          pointerEvents="none"
          colors={gradients.fade}
          locations={[0, 0.4]}
          style={StyleSheet.absoluteFill}
        />
        {active.rest ? (
          <RestBar
            endsAt={active.rest.endsAt}
            totalSec={active.rest.totalSec}
            onAdd={() => addRest(15)}
            onSkip={skipRest}
            onDone={onRestDone}
          />
        ) : null}
        {/* Con todo marcado, terminar es lo que sigue: aparece acá y encendido. */}
        {allDone ? <PrimaryButton heat label="Terminar y publicar" onPress={onFinish} /> : null}
      </View>
    </KeyboardAvoidingView>
  );
}

/** El cronómetro se separa para que solo él se redibuje cada segundo. */
function Elapsed({ startedAt }: { startedAt: string }) {
  const seconds = useSecondsSince(startedAt);
  return (
    <Text variant="stat" accessibilityLabel={`Tiempo de entreno ${formatClock(seconds)}`}>
      {formatClock(seconds)}
    </Text>
  );
}

function ExerciseBlock({
  exercise,
  index,
  total,
  current,
  open,
  onFocus,
}: {
  exercise: LiveExercise;
  index: number;
  total: number;
  /** Es el que se está haciendo. */
  current: boolean;
  /** Se ven sus series. Los demás quedan en un renglón, y se abren al tocarlos. */
  open: boolean;
  onFocus: () => void;
}) {
  const styles = useStyles();
  const info = useWorkout((s) => s.catalog[exercise.exerciseId]);
  const history = useWorkout((s) => s.history[exercise.exerciseId]);
  const { updateSet, stepSet, toggleSet, removeSet, addSet, removeExercise } =
    useWorkout.getState();

  const prs = livePRs(info, history, exercise.sets);
  const name = info?.name ?? 'Ejercicio';
  const trackingType = info?.trackingType ?? 'weight_reps';
  const marks = marksFrom(history);
  const hadMark = Object.keys(marks).length > 0;
  const beaten = hadMark && prs.some(Boolean);
  const ghost = beaten
    ? '¡Superaste tu marca! Es un récord nuevo.'
    : trackingType === 'weight_reps' && marks.max_weight !== undefined
      ? `Fantasma: tu mejor marca es ${formatKg(marks.max_weight)}. Hoy puedes superarla.`
      : trackingType === 'reps' && marks.max_reps !== undefined
        ? `Fantasma: tu mejor marca es ${marks.max_reps} reps. Hoy puedes superarla.`
        : null;

  const onMenu = () =>
    ask(name, undefined, [
      {
        text: 'Quitar ejercicio',
        style: 'destructive',
        onPress: () => removeExercise(exercise.exerciseId),
      },
      { text: 'Cancelar', style: 'cancel' },
    ]);

  return (
    <ExerciseSection
      name={name}
      subtitle={`${info ? `${muscleGroupLabels[info.muscleGroup]} · ` : ''}${index + 1} de ${total}`}
      exercise={info}
      pips={
        open
          ? undefined
          : exercise.sets.map((set, i) =>
              set.completedAt === null ? 'left' : prs[i] ? 'record' : 'done',
            )
      }
      current={current}
      onPress={open ? undefined : onFocus}
      onMenu={open ? undefined : onMenu}
    >
      {ghost && (open || beaten) ? <GhostLine text={ghost} beaten={beaten} /> : null}
      {open ? (
        <SetsTable
          barbell={info?.equipment === 'barbell'}
          focused={current}
          trackingType={trackingType}
          sets={exercise.sets.map((set, i) => ({
            clientId: set.clientId,
            weightKg: set.weightKg,
            reps: set.reps,
            durationSec: set.durationSec,
            completed: set.completedAt !== null,
            isPR: prs[i] ?? false,
          }))}
          previous={history?.lastSets ?? []}
          onChange={updateSet}
          onStep={stepSet}
          onToggle={(clientId) => {
            onFocus();
            toggleSet(clientId);
          }}
          onLongPress={(clientId, i) =>
            ask(`¿Borrar la serie ${i + 1}?`, undefined, [
              { text: 'Cancelar', style: 'cancel' },
              { text: 'Borrar', style: 'destructive', onPress: () => removeSet(clientId) },
            ])
          }
        />
      ) : null}
      {open ? (
        <View style={styles.addSet}>
          {current && exercise.sets.every((set) => set.completedAt !== null) ? (
            <View style={styles.flex}>
              <LightButton label="Agregar serie" onPress={() => addSet(exercise.exerciseId)} />
            </View>
          ) : (
            <TextLink label="Agregar serie" onPress={() => addSet(exercise.exerciseId)} />
          )}
          <IconButton
            icon={MoreHorizontal}
            accessibilityLabel={`Opciones de ${name}`}
            onPress={onMenu}
          />
        </View>
      ) : null}
    </ExerciseSection>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  root: { flex: 1, backgroundColor: colors.bg },
  screen: { gap: space.lg, paddingTop: space.sm },
  // Fija: el cronómetro y la salida están siempre a la vista.
  topBar: {
    paddingHorizontal: space.xl,
    minHeight: size.touch + space.sm,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space.sm,
  },
  clock: {
    backgroundColor: colors.hotSurface,
    borderRadius: radius.control,
    paddingHorizontal: space.md,
    paddingVertical: space.xs,
    flexShrink: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs,
  },
  topActions: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  add: { gap: space.lg },
  first: {
    alignItems: 'center',
    backgroundColor: colors.paperRed,
    borderRadius: radius.surface,
    paddingVertical: space.sm,
  },
  flex: { flex: 1 },
  addSet: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space.sm,
  },
  offline: { minHeight: type.bodySm.lineHeight * 2 },
  footer: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    gap: space.sm,
    paddingTop: space.xxl,
    paddingHorizontal: space.xl,
  },
}));
