import { formatKg, mainRecords, type Post } from '@forge/shared';
import { router } from 'expo-router';
import { Play } from 'lucide-react-native';
import { memo, useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { duelTitle, postDetail, useFeedPost, useLike, workoutStats } from '@/lib/feed';
import { formatClock, plural, recordLabels, recordValue } from '@/lib/labels';
import { errorMessage } from '@/lib/query';
import { useRoutine } from '@/lib/routines';
import { useSession } from '@/lib/session';
import { useStartRoutine } from '@/lib/start-workout';
import { LightButton, TextLink } from '@/ui/buttons';
import { DuelCard } from '@/ui/duel-card';
import { Photo } from '@/ui/photo';
import { PostCard } from '@/ui/post';
import { ExerciseLines, ExercisePage, MediaCaption, MediaPager } from '@/ui/post-media';
import { Poster, posterTone } from '@/ui/poster';
import { Text } from '@/ui/text';
import { space } from '@/ui/theme';
import { makeStyles } from '@/ui/theme-provider';

import { PostMenu } from './post-menu';

type WorkoutPost = NonNullable<Post['workout']>;

type FeedPostProps = {
  postId: string;
  now: number;
  /** Mensaje para mostrar si no se pudo guardar la chispa. */
  onError: (message: string) => void;
};

/** Una publicación en el feed. Tocarla la abre; si comparte una rutina, abre la rutina. */
export const FeedPost = memo(function FeedPost({ postId, now, onError }: FeedPostProps) {
  const { data: post } = useFeedPost(postId);
  if (!post) return null;
  const openPost = () => router.push(`/publicacion/${postId}`);
  const { routine } = post;
  return (
    <PostView
      post={post}
      now={now}
      onOpen={routine ? () => router.push(`/rutinas/${routine.routineId}`) : openPost}
      onComments={openPost}
      onError={onError}
    />
  );
});

type PostViewProps = {
  post: Post;
  now: number;
  /** En su propia pantalla: la foto se abre entera. */
  full?: boolean;
  onOpen?: () => void;
  onComments: () => void;
  onError: (message: string) => void;
  /** La borré desde su propia pantalla. */
  onDeleted?: () => void;
};

/** Una publicación con sus datos: la chispa se guarda sola y cada tipo muestra lo suyo. */
export function PostView({
  post,
  now,
  full = false,
  onOpen,
  onComments,
  onError,
  onDeleted,
}: PostViewProps) {
  const styles = useStyles();
  const like = useLike(post.id);
  const isMine = useSession((s) => s.user?.id === post.author.id);
  const [menu, setMenu] = useState(false);
  const { author, workout, routine, record, duel } = post;
  const editable = isMine && (post.type === 'workout' || post.type === 'photo');

  return (
    <>
      <PostCard
        author={{ name: author.displayName, uri: author.avatarUrl }}
        detail={postDetail(post, now)}
        verified={workout?.verified ?? record?.verified}
        text={post.text}
        liked={post.likedByMe}
        likesCount={post.likesCount}
        commentsCount={post.commentsCount}
        full={full}
        onAuthor={() => router.push(`/perfil/${author.id}`)}
        onLike={(liked) => like.mutate(liked, { onError: (error) => onError(errorMessage(error)) })}
        onOpen={onOpen}
        onComments={onComments}
        onMenu={editable ? () => setMenu(true) : undefined}
        onShare={
          isMine && workout ? () => router.push(`/compartir/${workout.workoutId}`) : undefined
        }
        media={post.imageUrl ? <PhotoMedia post={post} zoom={full} /> : <PosterMedia post={post} />}
      >
        {full && workout ? <AllExercises workout={workout} /> : null}
        {routine ? <StartRoutine routineId={routine.routineId} /> : null}
        {duel ? <Duel duel={duel} /> : null}
        {isMine && workout && !post.imageUrl ? (
          <View style={styles.addPhoto}>
            <TextLink
              label="Agregar una foto tuya"
              onPress={() => router.push(`/publicacion/editar/${post.id}`)}
            />
          </View>
        ) : null}
      </PostCard>
      {editable ? (
        <PostMenu
          post={post}
          visible={menu}
          onClose={() => setMenu(false)}
          onError={onError}
          onDeleted={onDeleted}
        />
      ) : null}
    </>
  );
}

/** El entreno. Con foto: la foto y, al deslizar, lo que hizo. Sin foto: todo a la vista. */
function workoutLines(workout: WorkoutPost) {
  const records = mainRecords(workout.highlights);
  const lines = workout.exercises.map((exercise) => ({
    name: exercise.name,
    best: bestSet(exercise),
    record: records.some(({ exerciseName }) => exerciseName === exercise.name),
  }));
  // Los récords van primero: son la noticia.
  return lines.sort((a, b) => Number(b.record) - Number(a.record));
}

function PhotoMedia({ post, zoom }: { post: Post; zoom: boolean }) {
  const { author, workout, imageUrl } = post;
  if (!imageUrl) return null;
  const photo = <Photo fill uri={imageUrl} label={`Foto de ${author.displayName}`} zoom={zoom} />;
  return workout ? (
    <WorkoutPhoto workout={workout} photo={photo} />
  ) : (
    <MediaPager pages={[photo]} />
  );
}

/** Los ejercicios que entran al deslizar la foto. */
const PAGE_EXERCISES = 7;

function WorkoutPhoto({ workout, photo }: { workout: WorkoutPost; photo: ReactNode }) {
  const lines = workoutLines(workout);
  return (
    <MediaPager
      pages={[
        <View key="foto" style={StyleSheet.absoluteFill}>
          {photo}
          <MediaCaption title={workout.title} stats={workoutStats(workout)} />
        </View>,
        ...(lines.length > 0
          ? [
              <ExercisePage
                key="ejercicios"
                title={workout.title}
                exercises={lines.slice(0, PAGE_EXERCISES)}
                more={lines.length - PAGE_EXERCISES}
              />,
            ]
          : []),
      ]}
    />
  );
}

/** Sin foto, un cartel: el entreno, el récord o la rutina a todo color. */
function PosterMedia({ post }: { post: Post }) {
  const { workout, record, routine } = post;
  if (workout) return <WorkoutPoster workout={workout} />;
  if (record) return <RecordPoster record={record} />;
  if (routine) return <RoutinePoster routine={routine} />;
  return null;
}

function WorkoutPoster({ workout }: { workout: WorkoutPost }) {
  const [hero = { value: '', label: '' }, ...stats] = workoutStats(workout);
  const tone = posterTone(workout.exercises.map(({ muscleGroup }) => muscleGroup));
  // El disco lleva lo más pesado que se levantó.
  const top = workout.exercises.reduce<WorkoutPost['exercises'][number] | null>(
    (best, item) => ((item.weightKg ?? 0) > (best?.weightKg ?? 0) ? item : best),
    null,
  );
  const lines = workoutLines(workout);
  return (
    <MediaPager
      pages={[
        <Poster
          key="cartel"
          tone={tone}
          title={workout.title}
          hero={hero}
          stats={stats}
          mark={top?.weightKg ? { value: formatKg(top.weightKg), label: top.name } : null}
        />,
        ...(lines.length > 0
          ? [
              <ExercisePage
                key="ejercicios"
                tone={tone}
                title={workout.title}
                exercises={lines.slice(0, PAGE_EXERCISES)}
                more={lines.length - PAGE_EXERCISES}
              />,
            ]
          : []),
      ]}
    />
  );
}

function RecordPoster({ record }: { record: NonNullable<Post['record']> }) {
  const value = recordValue(record.type, record.value);
  return (
    <MediaPager
      pages={[
        <Poster
          key="cartel"
          tone="gold"
          title={record.exerciseName}
          hero={{ value, label: `Récord · ${recordLabels[record.type].toLowerCase()}` }}
          mark={{ value: 'Récord', label: record.exerciseName }}
        />,
      ]}
    />
  );
}

function RoutinePoster({ routine }: { routine: NonNullable<Post['routine']> }) {
  const { routineId, title, exercisesCount, copiesCount } = routine;
  const detail = useRoutine(routineId).data;
  const exercises = new Map(detail?.exercises.map((exercise) => [exercise.id, exercise]));
  const items = [...(detail?.items ?? [])].sort((a, b) => a.order - b.order);
  const tone = posterTone(
    items.flatMap(({ exerciseId }) => exercises.get(exerciseId)?.muscleGroup ?? []),
  );
  const lines = items.map(({ exerciseId, targetSets, targetReps }) => ({
    name: exercises.get(exerciseId)?.name ?? '',
    best: targetReps ? `${targetSets} × ${targetReps}` : plural(targetSets, 'serie', 'series'),
    record: false,
  }));
  const sets = items.reduce((total, { targetSets }) => total + targetSets, 0);
  return (
    <MediaPager
      pages={[
        <Poster
          key="cartel"
          tone={tone}
          title={title}
          hero={{
            value: String(exercisesCount),
            label: exercisesCount === 1 ? 'ejercicio' : 'ejercicios',
          }}
          stats={[
            ...(sets > 0 ? [{ value: String(sets), label: sets === 1 ? 'serie' : 'series' }] : []),
            ...(copiesCount > 0
              ? [{ value: String(copiesCount), label: copiesCount === 1 ? 'copia' : 'copias' }]
              : []),
          ]}
          mark={{ value: 'Rutina', label: title }}
        />,
        ...(lines.length > 0
          ? [
              <ExercisePage
                key="ejercicios"
                tone={tone}
                title={title}
                exercises={lines.slice(0, PAGE_EXERCISES)}
                more={lines.length - PAGE_EXERCISES}
              />,
            ]
          : []),
      ]}
    />
  );
}

/** En su propia pantalla van todos, sin deslizar. */
function AllExercises({ workout }: { workout: WorkoutPost }) {
  const lines = workoutLines(workout);
  return lines.length > 0 ? <ExerciseLines exercises={lines} more={0} /> : null;
}

function StartRoutine({ routineId }: { routineId: string }) {
  const { starting, start } = useStartRoutine();
  return (
    <LightButton
      icon={Play}
      label="Empezar esta rutina"
      busy={starting === routineId}
      onPress={() => start(routineId)}
    />
  );
}

/** "80 kg × 8", "12 reps" o "1:00". */
function bestSet({ weightKg, reps, durationSec }: WorkoutPost['exercises'][number]): string {
  if (weightKg && reps) return `${formatKg(weightKg)} × ${reps}`;
  if (weightKg) return formatKg(weightKg);
  if (reps) return plural(reps, 'rep', 'reps');
  return durationSec ? formatClock(durationSec) : '';
}

/** El resultado de un duelo. El ganador va a la izquierda; si empataron, quien retó. */
function Duel({ duel }: { duel: NonNullable<Post['duel']> }) {
  const styles = useStyles();
  const { challenger, opponent, challengerReps, opponentReps, winner } = duel;
  const sides = [
    { user: challenger, score: challengerReps },
    { user: opponent, score: opponentReps },
  ].map(({ user, score }) => ({
    name: user.displayName,
    uri: user.avatarUrl,
    score,
    winner: user.id === winner?.id,
  }));
  const [left, right] = sides[1]?.winner ? sides.reverse() : sides;
  if (!left || !right) return null;
  return (
    <View style={styles.duel}>
      <Text variant="name">{duelTitle(duel)}</Text>
      <DuelCard title={duel.exerciseName} me={left} rival={right} />
    </View>
  );
}

const useStyles = makeStyles(() => ({
  duel: { gap: space.lg },
  addPhoto: { alignItems: 'flex-start' },
}));
