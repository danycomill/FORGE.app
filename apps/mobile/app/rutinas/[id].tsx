import { router, useLocalSearchParams } from 'expo-router';
import { MoreHorizontal, Play } from 'lucide-react-native';
import { useCallback, useState } from 'react';
import { useWindowDimensions, View } from 'react-native';

import { ask } from '@/lib/dialog';
import { muscleGroupLabels } from '@/lib/labels';
import { errorMessage } from '@/lib/query';
import {
  copiesLabel,
  exercisesLabel,
  targetLabel,
  useCopyRoutine,
  useDeleteRoutine,
  usePublishRoutine,
  useRoutine,
  useRoutineDraft,
} from '@/lib/routines';
import { useSession } from '@/lib/session';
import { startWorkout } from '@/lib/start-workout';
import { Avatar } from '@/ui/avatar';
import { BackLink } from '@/ui/back-link';
import { IconButton, LightButton } from '@/ui/buttons';
import { EmptyState, Skeleton, Toast } from '@/ui/feedback';
import { Pill } from '@/ui/pill';
import { stageOf, Studio } from '@/ui/post-media';
import { PrimaryButton } from '@/ui/primary-button';
import { Screen } from '@/ui/screen';
import { ScreenHeader } from '@/ui/screen-header';
import { Text } from '@/ui/text';
import { space } from '@/ui/theme';
import { makeStyles } from '@/ui/theme-provider';
import { Touch } from '@/ui/touch';
import { ExerciseSection } from '@/ui/workout';

const LEAD = 340;

type Notice = { message: string; tone: 'success' | 'error' };

/** Detalle de una rutina propia o pública (T-13): ver, empezar, publicar o guardar. */
export default function RutinaScreen() {
  const styles = useStyles();
  const { width } = useWindowDimensions();
  const { id } = useLocalSearchParams<{ id: string }>();
  const userId = useSession((s) => s.user?.id);
  const { data: routine, error, isPending, refetch } = useRoutine(id);
  const publish = usePublishRoutine();
  const copy = useCopyRoutine();
  const remove = useDeleteRoutine();
  const [notice, setNotice] = useState<Notice | null>(null);
  const hideNotice = useCallback(() => setNotice(null), []);

  if (!routine) {
    return (
      <Screen withTabBar={false} scroll>
        <BackLink />
        {isPending ? [40, 60, 110, 110].map((h, i) => <Skeleton key={i} height={h} />) : null}
        {error ? (
          <EmptyState
            broken
            title="No pudimos abrir la rutina"
            message={errorMessage(error)}
            action={{ label: 'Reintentar', onPress: () => void refetch() }}
          />
        ) : null}
      </Screen>
    );
  }

  const isMine = routine.author.id === userId;
  const items = [...routine.items].sort((a, b) => a.order - b.order);
  const exercises = new Map(routine.exercises.map((e) => [e.id, e]));
  const lead = exercises.get(items[0]?.exerciseId ?? '');
  const fail = (reason: unknown) => setNotice({ message: errorMessage(reason), tone: 'error' });

  const onPublish = () =>
    ask(
      '¿Publicar la rutina?',
      'Cualquiera la va a poder ver y guardar, y sale en el feed de quienes te siguen.',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Publicar',
          onPress: () =>
            publish.mutate(routine.id, {
              onSuccess: () => setNotice({ message: 'Rutina publicada', tone: 'success' }),
              onError: fail,
            }),
        },
      ],
    );

  const onSave = () =>
    copy.mutate(routine.id, {
      onSuccess: () => setNotice({ message: 'Guardada en mis rutinas', tone: 'success' }),
      onError: fail,
    });

  const onDelete = () =>
    ask(
      '¿Borrar la rutina?',
      routine.isPublic
        ? 'También se borra su publicación. Quienes la guardaron conservan su copia.'
        : 'No se puede deshacer. Los entrenos que hiciste con ella quedan.',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Borrar',
          style: 'destructive',
          onPress: () =>
            remove.mutate(routine.id, { onSuccess: () => router.back(), onError: fail }),
        },
      ],
    );

  const onMenu = () =>
    ask(routine.title, undefined, [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Borrar', style: 'destructive', onPress: onDelete },
      {
        text: 'Editar',
        onPress: () => {
          useRoutineDraft.getState().open(routine);
          router.push('/rutinas/editar');
        },
      },
    ]);

  const saveLabel = copy.isSuccess
    ? 'Guardada'
    : copy.isPending
      ? 'Guardando…'
      : 'Guardar en mis rutinas';

  return (
    <View style={styles.root}>
      <Screen withTabBar={false} scroll>
        <BackLink />
        <ScreenHeader
          title={routine.title}
          right={
            isMine ? (
              <IconButton
                icon={MoreHorizontal}
                accessibilityLabel="Editar o borrar la rutina"
                onPress={onMenu}
              />
            ) : null
          }
        />
        {lead ? (
          <View style={styles.lead}>
            <Studio
              stage={stageOf(lead.muscleGroup)}
              exercise={lead}
              moving
              width={width}
              height={LEAD}
            />
          </View>
        ) : null}
        <Touch
          sink="row"
          accessibilityRole="button"
          accessibilityLabel={`Ver el perfil de ${routine.author.displayName}`}
          pointerEvents={isMine ? 'none' : 'auto'}
          onPress={() => router.push(`/perfil/${routine.author.id}`)}
          style={styles.author}
        >
          <Avatar name={routine.author.displayName} uri={routine.author.avatarUrl} />
          <View style={styles.flex}>
            <Text variant="cardTitle">{isMine ? 'Tuya' : routine.author.displayName}</Text>
            <Text variant="bodySm" tone="secondary">
              {isMine && routine.copiedFromId
                ? 'Guardada de otro atleta'
                : `@${routine.author.username}`}
            </Text>
          </View>
          <Pill label={routine.isPublic ? copiesLabel(routine.copiesCount) : 'Privada'} />
        </Touch>
        {routine.description ? <Text tone="secondary">{routine.description}</Text> : null}

        <PrimaryButton
          heat
          iconFill
          label="Empezar rutina"
          icon={Play}
          onPress={() => startWorkout(routine)}
        />
        {isMine && !routine.isPublic ? (
          <LightButton
            label={publish.isPending ? 'Publicando…' : 'Publicar'}
            disabled={publish.isPending}
            onPress={onPublish}
          />
        ) : null}
        {!isMine ? (
          <LightButton
            label={saveLabel}
            disabled={copy.isPending || copy.isSuccess}
            onPress={onSave}
          />
        ) : null}

        <Text variant="name" accessibilityRole="header" style={styles.count}>
          {exercisesLabel(items.length)}
        </Text>
        {items.map((item, index) => {
          const exercise = exercises.get(item.exerciseId);
          const muscle = exercise ? `${muscleGroupLabels[exercise.muscleGroup]} · ` : '';
          return (
            <ExerciseSection
              key={item.order}
              name={exercise?.name ?? 'Ejercicio'}
              exercise={exercise}
              actions={
                <View
                  accessible
                  accessibilityLabel={targetLabel(exercise, item)}
                  style={styles.target}
                >
                  <Text variant="stat">
                    {item.targetSets}
                    <Text variant="value" tone="tertiary">
                      {' × '}
                    </Text>
                    {item.targetReps}
                  </Text>
                  <Text variant="caption" tone="secondary">
                    {exercise?.trackingType === 'time' ? 'segundos' : 'reps'}
                  </Text>
                </View>
              }
              subtitle={`${muscle}${index + 1} de ${items.length}`}
            >
              {item.notes ? (
                <Text variant="bodySm" tone="secondary">
                  {item.notes}
                </Text>
              ) : null}
            </ExerciseSection>
          );
        })}
      </Screen>
      <Toast
        visible={notice !== null}
        message={notice?.message ?? ''}
        tone={notice?.tone}
        onHide={hideNotice}
      />
    </View>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  root: { flex: 1, backgroundColor: colors.bg },
  author: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  lead: { height: LEAD, marginHorizontal: -space.xl },
  target: { alignItems: 'flex-end' },
  count: { paddingTop: space.lg },
  flex: { flex: 1 },
}));
