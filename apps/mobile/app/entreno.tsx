import { formatKg, formatNumber } from '@forge/shared';
import { router } from 'expo-router';
import { ChevronDown, MoreHorizontal, Plus } from 'lucide-react-native';
import { useCallback, useEffect } from 'react';
import { Alert, KeyboardAvoidingView, Pressable, Vibration, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useSecondsSince } from '@/lib/clock';
import { formatClock, muscleGroupLabels } from '@/lib/labels';
import { setWorkoutScreenOpen } from '@/lib/rest-notification';
import { livePRs, marksFrom, useWorkout, workoutTotals, type LiveExercise } from '@/lib/workout';
import { IconButton, LightButton } from '@/ui/buttons';
import { LivePill } from '@/ui/pill';
import { Screen } from '@/ui/screen';
import { StatTiles } from '@/ui/stats';
import { Text, useFitLabel } from '@/ui/text';
import { fonts, iconSize, radius, size, space, type } from '@/ui/theme';
import { makeStyles, useTheme } from '@/ui/theme-provider';
import { ExerciseCard, GhostBanner, RestBar, SetsTable } from '@/ui/workout';

/** Pantalla 02 · Entreno en vivo (T-11). Pensada para usarse con una mano entre series. */
export default function EntrenoScreen() {
  const styles = useStyles();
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

  const onFinish = () => {
    if (totals.setsCount === 0) {
      Alert.alert('Todavía no marcaste ninguna serie', 'Marca al menos una con ✓ para terminar.', [
        { text: 'Seguir entrenando', style: 'cancel' },
      ]);
      return;
    }
    Alert.alert('¿Terminar el entreno?', 'Se guarda y se publica en tu feed.', [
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
    Alert.alert(active.title, undefined, [
      {
        text: 'Descartar entreno',
        style: 'destructive',
        onPress: () =>
          Alert.alert('¿Descartar el entreno?', 'Se borran todas sus series.', [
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
        style={{ paddingBottom: insets.bottom + size.restBar + 106 }}
      >
        <View style={styles.topBar}>
          <IconButton
            icon={ChevronDown}
            accessibilityLabel="Minimizar el entreno"
            onPress={() => router.dismissTo('/')}
          />
          <LivePill
            gym={active.verified ? (active.gymName ?? undefined) : undefined}
            verified={active.verified ?? false}
          />
          <IconButton
            icon={MoreHorizontal}
            accessibilityLabel="Opciones del entreno"
            onPress={onMenu}
          />
        </View>

        <Elapsed startedAt={active.startedAt} />
        <Text variant="rowTitle" tone="secondary" style={[styles.center, styles.medium]}>
          {active.title}
        </Text>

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
          />
        ))}

        <Pressable
          accessibilityRole="button"
          onPress={() => router.push('/ejercicios')}
          style={styles.addExercise}
        >
          <Plus color={styles.addText.color} size={iconSize.button} />
          <Text variant="cardTitle" tone="fire">
            Agregar ejercicio
          </Text>
        </Pressable>

        {/* Guarda su lugar aunque haya señal, también para que la lista no salte. */}
        <View style={styles.offline}>
          {offline ? (
            <Text variant="bodySm" tone="tertiary" style={styles.center}>
              Sin señal: tus series quedan guardadas en el teléfono y se suben solas.
            </Text>
          ) : null}
        </View>
      </Screen>

      <View style={[styles.footer, { paddingBottom: insets.bottom + space.md }]}>
        {active.rest ? (
          <RestBar
            endsAt={active.rest.endsAt}
            totalSec={active.rest.totalSec}
            onAdd={() => addRest(15)}
            onSkip={skipRest}
            onDone={onRestDone}
          />
        ) : null}
        <LightButton label="Terminar y publicar" onPress={onFinish} />
      </View>
    </KeyboardAvoidingView>
  );
}

/** Cronómetro grande: se separa para que solo él se redibuje cada segundo. */
function Elapsed({ startedAt }: { startedAt: string }) {
  const seconds = useSecondsSince(startedAt);
  const styles = useStyles();
  const fit = useFitLabel();
  return (
    <Text
      variant="timer"
      style={styles.center}
      {...fit}
      accessibilityLabel={`Tiempo de entreno ${formatClock(seconds)}`}
    >
      {formatClock(seconds)}
    </Text>
  );
}

function ExerciseBlock({
  exercise,
  index,
  total,
}: {
  exercise: LiveExercise;
  index: number;
  total: number;
}) {
  const { colors } = useTheme();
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
    Alert.alert(name, undefined, [
      {
        text: 'Quitar ejercicio',
        style: 'destructive',
        onPress: () => removeExercise(exercise.exerciseId),
      },
      { text: 'Cancelar', style: 'cancel' },
    ]);

  return (
    <ExerciseCard
      name={name}
      subtitle={`${info ? muscleGroupLabels[info.muscleGroup] : ''} · Ejercicio ${index + 1} de ${total}`}
      onMenu={onMenu}
    >
      {ghost ? <GhostBanner text={ghost} beaten={beaten} /> : null}
      <SetsTable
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
        onToggle={toggleSet}
        onLongPress={(clientId, i) =>
          Alert.alert(`¿Borrar la serie ${i + 1}?`, undefined, [
            { text: 'Cancelar', style: 'cancel' },
            { text: 'Borrar', style: 'destructive', onPress: () => removeSet(clientId) },
          ])
        }
      />
      <Pressable
        accessibilityRole="button"
        onPress={() => addSet(exercise.exerciseId)}
        style={styles.addSet}
      >
        <Plus color={colors.textSecondary} size={iconSize.inline} />
        <Text variant="bodySm" tone="secondary">
          Agregar serie
        </Text>
      </Pressable>
    </ExerciseCard>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  root: { flex: 1, backgroundColor: colors.bg },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space.sm,
  },
  center: { textAlign: 'center' },
  medium: { fontFamily: fonts.textMedium },
  offline: { minHeight: type.bodySm.lineHeight * 2 },
  addExercise: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.sm,
    paddingVertical: space.lg,
    borderRadius: radius.item,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: colors.fire,
  },
  addText: { color: colors.fire },
  addSet: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.xs,
    paddingVertical: space.sm,
    borderRadius: radius.input,
    backgroundColor: colors.track,
  },
  footer: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    gap: space.sm + 2,
    paddingTop: space.md,
    paddingHorizontal: space.xl,
    backgroundColor: colors.bg,
  },
}));
