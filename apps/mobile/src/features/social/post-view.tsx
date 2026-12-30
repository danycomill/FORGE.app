import { bodyMuscles, formatKg, mainRecords, type MuscleSets, type Post } from '@forge/shared';
import { router } from 'expo-router';
import { Play } from 'lucide-react-native';
import { memo, useState, type ReactNode } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { duelTitle, postDetail, useFeedPost, useLike, workoutStats } from '@/lib/feed';
import { formatClock, muscleGroupLabels, plural, recordLabels, recordValue } from '@/lib/labels';
import { errorMessage } from '@/lib/query';
import { copiesLabel, exercisesLabel, useRoutine } from '@/lib/routines';
import { useSession } from '@/lib/session';
import { useStartRoutine } from '@/lib/start-workout';
import { useExerciseNamed } from '@/lib/workout';
import { DuelCard } from '@/ui/duel-card';
import { Photo } from '@/ui/photo';
import { PostCard } from '@/ui/post';
import {
  Cover,
  ExercisePage,
  MediaCaption,
  MediaPager,
  MusclePage,
  stageOf,
} from '@/ui/post-media';
import { Text } from '@/ui/text';
import { iconSize, radius, size, space } from '@/ui/theme';
import { makeStyles, useTheme } from '@/ui/theme-provider';
import { Touch } from '@/ui/touch';

import { PostMenu } from './post-menu';
import { useOnScreen } from './on-screen';

type WorkoutPost = NonNullable<Post['workout']>;

/** Los ejercicios que entran en la segunda página. */
const PAGE_EXERCISES = 5;

type FeedPostProps = {
  postId: string;
  now: number;
  /** Mensaje para mostrar si no se pudo guardar la chispa. */
  onError: (message: string) => void;
};

/** Una publicación en el feed. Tocarla la abre; si comparte una rutina, abre la rutina. */
export const FeedPost = memo(function FeedPost({ postId, now, onError }: FeedPostProps) {
  const { data: post } = useFeedPost(postId);
  const onScreen = useOnScreen((s) => s.ids.includes(postId));
  if (!post) return null;
  const openPost = () => router.push(`/publicacion/${postId}`);
  const { routine } = post;
  return (
    <PostView
      post={post}
      now={now}
      moving={onScreen}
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
  /** La figura se mueve: solo la que se está mirando. */
  moving?: boolean;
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
  moving = true,
  onOpen,
  onComments,
  onError,
  onDeleted,
}: PostViewProps) {
  const like = useLike(post.id);
  const isMine = useSession((s) => s.user?.id === post.author.id);
  const [menu, setMenu] = useState(false);
  const { author, workout, record, duel } = post;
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
        media={hasMedia(post) ? <PostMedia post={post} moving={moving} zoom={full} /> : null}
      >
        {duel ? <Duel duel={duel} /> : null}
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

const hasMedia = ({ workout, routine, record, imageUrl }: Post) =>
  Boolean(workout ?? routine ?? record ?? imageUrl);

/** Lo que se ve de borde a borde: la foto, o la portada de lo que se hizo. */
export function PostMedia({
  post: { author, workout, routine, record, imageUrl },
  moving,
  zoom = false,
}: {
  post: Post;
  moving: boolean;
  zoom?: boolean;
}) {
  const photo = imageUrl ? (
    <Photo fill uri={imageUrl} label={`Foto de ${author.displayName}`} zoom={zoom} />
  ) : null;
  if (workout) return <Workout workout={workout} photo={photo} moving={moving} />;
  if (routine) return <Routine routine={routine} moving={moving} />;
  if (record) return <Record record={record} moving={moving} />;
  return photo ? <MediaPager pages={[photo]} /> : null;
}

/** El entreno: su foto o una portada, y al deslizar, los ejercicios y los músculos. */
function Workout({
  workout,
  photo,
  moving,
}: {
  workout: WorkoutPost;
  photo: ReactNode;
  moving: boolean;
}) {
  const { exercises, highlights } = workout;
  const records = mainRecords(highlights);
  const isRecord = (name: string) => records.some(({ exerciseName }) => exerciseName === name);
  // El del récord manda; si no hubo, el que más series llevó. El cardio, solo si no hay otro.
  const weight = (e: WorkoutPost['exercises'][number]) =>
    (isRecord(e.name) ? 100 : 0) + e.sets - (e.muscleGroup === 'cardio' ? 50 : 0);
  const main = [...exercises].sort((a, b) => weight(b) - weight(a))[0];
  const caption = (
    <MediaCaption
      badge={records.length > 0 ? plural(records.length, 'récord', 'récords') : undefined}
      title={workout.title}
      stats={workoutStats(workout)}
    />
  );
  const sets = musclesOf(exercises);
  const muscles = bodyMuscles
    .filter((muscle) => sets[muscle])
    .sort((a, b) => (sets[b] ?? 0) - (sets[a] ?? 0));

  return (
    <MediaPager
      pages={[
        photo ? (
          <View key="foto" style={StyleSheet.absoluteFill}>
            {photo}
            {caption}
          </View>
        ) : (
          <Cover key="portada" stage={stageOf(main?.muscleGroup)} exercise={main} moving={moving}>
            {caption}
          </Cover>
        ),
        ...(exercises.length > 0
          ? [
              <ExercisePage
                key="ejercicios"
                exercises={exercises.slice(0, PAGE_EXERCISES).map((exercise) => ({
                  ...exercise,
                  sets: plural(exercise.sets, 'serie', 'series'),
                  best: bestSet(exercise),
                  record: isRecord(exercise.name),
                }))}
                more={exercises.length - PAGE_EXERCISES}
              />,
            ]
          : []),
        ...(muscles.length > 0
          ? [
              <MusclePage
                key="musculos"
                sets={sets}
                names={muscles
                  .slice(0, 4)
                  .map((muscle) => muscleGroupLabels[muscle])
                  .join(' · ')}
              />,
            ]
          : []),
      ]}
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

function musclesOf(exercises: WorkoutPost['exercises']): MuscleSets {
  const total: MuscleSets = {};
  for (const { muscleGroup, sets } of exercises) {
    for (const muscle of bodyMuscles) {
      if (muscle !== muscleGroup && muscleGroup !== 'full_body') continue;
      total[muscle] = (total[muscle] ?? 0) + sets;
    }
  }
  return total;
}

function Record({ record, moving }: { record: NonNullable<Post['record']>; moving: boolean }) {
  const exercise = useExerciseNamed()(record.exerciseName);
  return (
    <MediaPager
      pages={[
        <Cover
          key="portada"
          stage={stageOf(exercise?.muscleGroup)}
          exercise={exercise}
          moving={moving}
        >
          <MediaCaption
            figure
            badge="Récord"
            kicker={recordLabels[record.type]}
            title={recordValue(record.type, record.value)}
            stats={[{ value: record.exerciseName, label: '' }]}
          />
        </Cover>,
      ]}
    />
  );
}

function Routine({ routine, moving }: { routine: NonNullable<Post['routine']>; moving: boolean }) {
  const { colors } = useTheme();
  const styles = useStyles();
  const { starting, start } = useStartRoutine();
  const { routineId, title, exercisesCount, copiesCount } = routine;
  const detail = useRoutine(routineId).data;
  const first = detail && [...detail.items].sort((a, b) => a.order - b.order)[0];
  const exercise = detail?.exercises.find(({ id }) => id === first?.exerciseId);
  const isStarting = starting === routineId;
  return (
    <MediaPager
      pages={[
        <Cover
          key="portada"
          stage={stageOf(exercise?.muscleGroup)}
          exercise={exercise}
          moving={moving}
        >
          <MediaCaption
            kicker="Rutina para guardar"
            title={title}
            stats={[
              { value: exercisesLabel(exercisesCount), label: '' },
              ...(copiesCount > 0 ? [{ value: copiesLabel(copiesCount), label: '' }] : []),
            ]}
            action={
              <Touch
                accessibilityRole="button"
                accessibilityLabel={`Empezar ${title}`}
                disabled={isStarting}
                onPress={() => start(routineId)}
                style={styles.play}
              >
                {isStarting ? (
                  <ActivityIndicator color={colors.onHeat} />
                ) : (
                  <Play color={colors.onHeat} fill={colors.onHeat} size={iconSize.button} />
                )}
              </Touch>
            }
          />
        </Cover>,
      ]}
    />
  );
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

const useStyles = makeStyles(({ colors }) => ({
  duel: { gap: space.lg },
  play: {
    width: size.cta,
    height: size.cta,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.pill,
    backgroundColor: colors.heat,
  },
}));
