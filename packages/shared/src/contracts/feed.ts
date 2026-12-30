import { z } from 'zod';
import {
  dateTimeSchema,
  idSchema,
  paginated,
  paginationQuerySchema,
  userSummarySchema,
} from './common';
import { equipmentSchema, muscleGroupSchema } from './exercises';
import { recordTypeSchema } from './workouts';

export const postTypes = ['workout', 'routine', 'record', 'duel', 'photo'] as const;
export const postTypeSchema = z.enum(postTypes);

/** Un ejercicio de un entreno publicado, con su mejor serie. */
export const postExerciseSchema = z.object({
  name: z.string(),
  slug: z.string(),
  muscleGroup: muscleGroupSchema,
  equipment: equipmentSchema,
  sets: z.number().int(),
  /** De la serie más pesada; sin peso, de la más larga. */
  weightKg: z.number().nullable(),
  reps: z.number().int().nullable(),
  durationSec: z.number().int().nullable(),
});

/** Lo que muestra cada tipo de card del feed (T-19). Solo viene el bloque del tipo del post. */
const workoutPostSchema = z.object({
  workoutId: idSchema,
  title: z.string(),
  durationSec: z.number().int().nullable(),
  volumeKg: z.number(),
  setsCount: z.number().int(),
  prCount: z.number().int(),
  verified: z.boolean(),
  gymName: z.string().nullable(),
  /** Los récords del entreno, para destacarlos en la card. */
  highlights: z.array(
    z.object({ exerciseName: z.string(), type: recordTypeSchema, value: z.number() }),
  ),
  /** En el orden en que se hicieron. */
  exercises: z.array(postExerciseSchema).default([]),
});

const routinePostSchema = z.object({
  routineId: idSchema,
  title: z.string(),
  exercisesCount: z.number().int(),
  copiesCount: z.number().int(),
});

const recordPostSchema = z.object({
  recordId: idSchema,
  exerciseName: z.string(),
  type: recordTypeSchema,
  value: z.number(),
  verified: z.boolean(),
});

const duelPostSchema = z.object({
  duelId: idSchema,
  exerciseName: z.string(),
  challenger: userSummarySchema,
  opponent: userSummarySchema,
  challengerReps: z.number().int(),
  opponentReps: z.number().int(),
  /** `null` si empataron. */
  winner: userSummarySchema.nullable(),
});

export const postSchema = z.object({
  id: idSchema,
  author: userSummarySchema,
  type: postTypeSchema,
  text: z.string().nullable(),
  imageUrl: z.url().nullable(),
  likesCount: z.number().int(),
  commentsCount: z.number().int(),
  likedByMe: z.boolean(),
  createdAt: dateTimeSchema,
  workout: workoutPostSchema.nullable(),
  routine: routinePostSchema.nullable(),
  record: recordPostSchema.nullable(),
  duel: duelPostSchema.nullable(),
});

/** `following`: seguidos y propios. `gym`: la gente de mi gym, la siga o no. */
export const feedScopeSchema = z.enum(['following', 'gym']);
export const feedQuerySchema = paginationQuerySchema.extend({
  scope: feedScopeSchema.default('following'),
});

/** `GET /feed`: del más nuevo al más viejo (T-17). */
export const feedSchema = paginated(postSchema);

export const commentSchema = z.object({
  id: idSchema,
  postId: idSchema,
  author: userSummarySchema,
  /** Vacío si es solo una foto. */
  text: z.string(),
  imageUrl: z.url().nullable(),
  createdAt: dateTimeSchema,
});

/** `GET /posts/:id/comments`: del más viejo al más nuevo. */
export const commentListSchema = paginated(commentSchema);

/** Letras que entran en un comentario. */
export const commentMaxLength = 500;

/** `POST /posts/:id/comments`: texto, una foto o las dos cosas. */
export const createCommentRequestSchema = z
  .object({
    text: z.string().trim().max(commentMaxLength).default(''),
    imageUrl: z.url().nullable().default(null),
  })
  .refine(({ text, imageUrl }) => text !== '' || imageUrl !== null, {
    path: ['text'],
    message: 'Escribe algo o suma una foto.',
  });

/** Letras que entran junto a una foto. */
export const postTextMaxLength = 500;

/** `POST /posts`: publicar una foto (T-18). Los demás tipos se publican solos. */
export const createPostRequestSchema = z.object({
  imageUrl: z.url(),
  text: z.string().trim().max(postTextMaxLength).default(''),
});

/** `PATCH /posts/:id`: la foto y el texto de una publicación propia. Lo que falta no cambia. */
export const updatePostRequestSchema = z.object({
  imageUrl: z.url().nullable().optional(),
  text: z.string().trim().max(postTextMaxLength).optional(),
});

/** Respuesta de `POST/DELETE /posts/:id/like` (idempotentes). */
export const likeResponseSchema = z.object({
  liked: z.boolean(),
  likesCount: z.number().int(),
});

export type FeedScope = z.infer<typeof feedScopeSchema>;
export type FeedQuery = z.infer<typeof feedQuerySchema>;
export type PostExercise = z.infer<typeof postExerciseSchema>;
export type UpdatePostRequest = z.infer<typeof updatePostRequestSchema>;
export type PostType = z.infer<typeof postTypeSchema>;
export type Post = z.infer<typeof postSchema>;
export type Feed = z.infer<typeof feedSchema>;
export type Comment = z.infer<typeof commentSchema>;
export type CommentList = z.infer<typeof commentListSchema>;
export type CreatePostRequest = z.infer<typeof createPostRequestSchema>;
export type CreateCommentRequest = z.infer<typeof createCommentRequestSchema>;
export type LikeResponse = z.infer<typeof likeResponseSchema>;
