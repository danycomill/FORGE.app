import { mainRecords, type Post } from '@forge/shared';
import { router } from 'expo-router';
import { memo } from 'react';
import { View } from 'react-native';

import { duelTitle, postDetail, useFeedPost, useLike, workoutStats } from '@/lib/feed';
import { recordLabels, recordValue } from '@/lib/labels';
import { errorMessage } from '@/lib/query';
import { copiesLabel, exercisesLabel } from '@/lib/routines';
import { useSession } from '@/lib/session';
import { useStartRoutine } from '@/lib/start-workout';
import { Photo } from '@/ui/photo';
import { DuelCard } from '@/ui/duel-card';
import { PostCard, PostRecord, PostRecords, PostStats } from '@/ui/post';
import { RoutineCard } from '@/ui/routine';
import { Text } from '@/ui/text';
import { space } from '@/ui/theme';
import { makeStyles } from '@/ui/theme-provider';

/** Récords que entran en una card del feed. El resto se ve al abrir la publicación. */
const FEED_RECORDS = 3;

type FeedPostProps = {
  postId: string;
  now: number;
  /** Mensaje para mostrar si no se pudo guardar el "me gusta". */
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
  /** En su propia pantalla: con todos los récords. */
  full?: boolean;
  onOpen?: () => void;
  onComments: () => void;
  onError: (message: string) => void;
};

/** Una publicación con sus datos: el "me gusta" se guarda solo y cada tipo muestra lo suyo. */
export function PostView({ post, now, full = false, onOpen, onComments, onError }: PostViewProps) {
  const like = useLike(post.id);
  const isMine = useSession((s) => s.user?.id === post.author.id);
  const { author, workout, routine, record, duel } = post;

  return (
    <PostCard
      author={{ name: author.displayName, uri: author.avatarUrl }}
      detail={postDetail(post, now)}
      verified={workout?.verified ?? record?.verified}
      liked={post.likedByMe}
      likesCount={post.likesCount}
      commentsCount={post.commentsCount}
      onAuthor={() => router.push(`/perfil/${author.id}`)}
      onLike={(liked) => like.mutate(liked, { onError: (error) => onError(errorMessage(error)) })}
      onOpen={onOpen}
      onComments={onComments}
      onShare={isMine && workout ? () => router.push(`/compartir/${workout.workoutId}`) : undefined}
    >
      {post.text ? <Text>{post.text}</Text> : null}
      {post.imageUrl ? (
        <Photo uri={post.imageUrl} label={`Foto de ${author.displayName}`} zoom={full} />
      ) : null}
      {workout ? <Workout workout={workout} full={full} /> : null}
      {routine ? <Routine routine={routine} full={full} /> : null}
      {record ? (
        <PostRecord
          exercise={record.exerciseName}
          label={recordLabels[record.type]}
          value={recordValue(record.type, record.value)}
        />
      ) : null}
      {duel ? <Duel duel={duel} /> : null}
    </PostCard>
  );
}

function Workout({ workout, full }: { workout: NonNullable<Post['workout']>; full: boolean }) {
  const styles = useStyles();
  const records = mainRecords(workout.highlights);
  const shown = full ? records : records.slice(0, FEED_RECORDS);
  return (
    <View style={styles.content}>
      <Text variant="cardTitle">{workout.title}</Text>
      <PostStats stats={workoutStats(workout)} />
      {records.length > 0 ? (
        <PostRecords
          records={shown.map(({ exerciseName, type, value }) => ({
            name: exerciseName,
            value: recordValue(type, value),
          }))}
          more={records.length - shown.length}
        />
      ) : null}
    </View>
  );
}

function Routine({ routine, full }: { routine: NonNullable<Post['routine']>; full: boolean }) {
  const { starting, start } = useStartRoutine();
  const { routineId, title, exercisesCount, copiesCount } = routine;
  const subtitle = [
    exercisesLabel(exercisesCount),
    copiesCount > 0 ? copiesLabel(copiesCount) : null,
  ];
  return (
    <RoutineCard
      plain
      title={title}
      subtitle={subtitle.filter(Boolean).join(' · ')}
      starting={starting === routineId}
      onStart={() => start(routineId)}
      // En el feed el toque es de la card, que también entiende el doble toque.
      onPress={full ? () => router.push(`/rutinas/${routineId}`) : undefined}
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
    <View style={styles.content}>
      <Text variant="cardTitle">{duelTitle(duel)}</Text>
      <DuelCard title={duel.exerciseName} me={left} rival={right} />
    </View>
  );
}

const useStyles = makeStyles(() => ({ content: { gap: space.md } }));
