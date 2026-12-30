import { BadRequestException, ForbiddenException, Injectable } from '@nestjs/common';
import {
  errorCodes,
  type Comment,
  type CommentList,
  type CreateCommentRequest,
  type CreatePostRequest,
  type Feed,
  type FeedQuery,
  type LikeResponse,
  type PaginationQuery,
  type Post,
  type UpdatePostRequest,
} from '@forge/shared';
import { notFound } from '../../common/errors';
import { parseCursor, toPage } from '../../common/page';
import type { Prisma } from '../../generated/prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { NotificationsService } from '../notifications/notifications.service';
import { StorageService } from '../uploads/storage.service';
import { commentInclude, postInclude, toComment, toPost } from './post.mapper';

const postNotFound = () => notFound('No encontramos esa publicación.');
const commentNotFound = () => notFound('No encontramos ese comentario.');

@Injectable()
export class FeedService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: StorageService,
    private readonly notifications: NotificationsService,
  ) {}

  /** Posts propios y de quienes sigo, o de la gente de mi gym, del más nuevo al más viejo. */
  async feed(userId: string, query: FeedQuery): Promise<Feed> {
    const cursor = parseCursor(query.cursor);
    const where =
      query.scope === 'gym'
        ? await this.fromMyGym(userId)
        : {
            OR: [{ authorId: userId }, { author: { followers: { some: { followerId: userId } } } }],
          };
    if (!where) return { items: [], nextCursor: null };
    const rows = await this.prisma.post.findMany({
      where: {
        AND: [
          where,
          cursor
            ? {
                OR: [
                  { createdAt: { lt: cursor.at } },
                  { createdAt: cursor.at, id: { lt: cursor.id } },
                ],
              }
            : {},
        ],
      },
      include: postInclude(userId),
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      take: query.limit + 1,
    });
    return toPage(rows, query.limit, toPost, (row) => ({ at: row.createdAt, id: row.id }));
  }

  /** Las fotos sueltas no: al publicarlas se avisa que las ven los seguidores. Sin gym, nadie. */
  private async fromMyGym(userId: string): Promise<Prisma.PostWhereInput | null> {
    const me = await this.prisma.user.findUniqueOrThrow({
      where: { id: userId },
      select: { gymId: true },
    });
    if (!me.gymId) return null;
    return { type: { not: 'photo' }, authorId: { not: userId }, author: { gymId: me.gymId } };
  }

  async post(userId: string, postId: string): Promise<Post> {
    const row = await this.prisma.post.findUnique({
      where: { id: postId },
      include: postInclude(userId),
    });
    if (!row) throw postNotFound();
    return toPost(row);
  }

  async createPost(userId: string, { imageUrl, text }: CreatePostRequest): Promise<Post> {
    this.storage.assertOwn(imageUrl, 'post_image', userId);
    const row = await this.prisma.post.create({
      data: { authorId: userId, type: 'photo', imageUrl, text: text || null },
      include: postInclude(userId),
    });
    return toPost(row);
  }

  /** La foto y el texto de un entreno, o el texto de una foto. La imagen anterior se borra. */
  async updatePost(
    userId: string,
    postId: string,
    { imageUrl, text }: UpdatePostRequest,
  ): Promise<Post> {
    if (imageUrl) this.storage.assertOwn(imageUrl, 'post_image', userId);
    const { row, previous } = await this.prisma.$transaction(async (tx) => {
      await this.lockPost(tx, postId);
      const post = await tx.post.findUniqueOrThrow({
        where: { id: postId },
        select: { authorId: true, type: true, imageUrl: true },
      });
      if (post.authorId !== userId || (post.type !== 'workout' && post.type !== 'photo')) {
        throw new ForbiddenException({
          error: { code: errorCodes.forbidden, message: 'No puedes cambiar esta publicación.' },
        });
      }
      if (post.type === 'photo' && imageUrl === null) {
        throw new BadRequestException({
          error: { code: errorCodes.validation, message: 'Esta publicación necesita su foto.' },
        });
      }
      const row = await tx.post.update({
        where: { id: postId },
        data: { imageUrl, ...(text !== undefined && { text: text || null }) },
        include: postInclude(userId),
      });
      return { row, previous: post.imageUrl };
    });
    if (previous && previous !== row.imageUrl) await this.storage.remove([previous]);
    return toPost(row);
  }

  /** Solo las fotos: los demás posts cuentan algo que sigue en el historial. */
  async deletePost(userId: string, postId: string): Promise<void> {
    const images = await this.prisma.$transaction(async (tx) => {
      await this.lockPost(tx, postId);
      const post = await tx.post.findUniqueOrThrow({
        where: { id: postId },
        select: {
          authorId: true,
          type: true,
          imageUrl: true,
          comments: { where: { imageUrl: { not: null } }, select: { imageUrl: true } },
        },
      });
      if (post.authorId !== userId || post.type !== 'photo') {
        throw new ForbiddenException({
          error: { code: errorCodes.forbidden, message: 'No puedes borrar esta publicación.' },
        });
      }
      await tx.post.delete({ where: { id: postId } });
      return [post.imageUrl, ...post.comments.map(({ imageUrl }) => imageUrl)];
    });
    await this.storage.remove(images);
  }

  async like(userId: string, postId: string): Promise<LikeResponse> {
    const { count, likesCount } = await this.prisma.$transaction(async (tx) => {
      await this.lockPost(tx, postId);
      const { count } = await tx.like.createMany({
        data: { postId, userId },
        skipDuplicates: true,
      });
      const likesCount = await this.addTo(tx, postId, 'likesCount', count);
      return { count, likesCount };
    });
    if (count > 0) this.notifications.postActivity('likes', postId);
    return { liked: true, likesCount };
  }

  async unlike(userId: string, postId: string): Promise<LikeResponse> {
    const { count, likesCount } = await this.prisma.$transaction(async (tx) => {
      await this.lockPost(tx, postId);
      const { count } = await tx.like.deleteMany({ where: { postId, userId } });
      const likesCount = await this.addTo(tx, postId, 'likesCount', -count);
      return { count, likesCount };
    });
    if (count > 0) this.notifications.postActivityRemoved('likes', postId);
    return { liked: false, likesCount };
  }

  /** Del más viejo al más nuevo, como se lee una conversación. */
  async comments(postId: string, query: PaginationQuery): Promise<CommentList> {
    const post = await this.prisma.post.findUnique({ where: { id: postId }, select: { id: true } });
    if (!post) throw postNotFound();
    const cursor = parseCursor(query.cursor);
    const rows = await this.prisma.comment.findMany({
      where: {
        postId,
        ...(cursor
          ? {
              OR: [
                { createdAt: { gt: cursor.at } },
                { createdAt: cursor.at, id: { gt: cursor.id } },
              ],
            }
          : {}),
      },
      include: commentInclude,
      orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
      take: query.limit + 1,
    });
    return toPage(rows, query.limit, toComment, (row) => ({ at: row.createdAt, id: row.id }));
  }

  async createComment(
    userId: string,
    postId: string,
    { text, imageUrl }: CreateCommentRequest,
  ): Promise<Comment> {
    if (imageUrl) this.storage.assertOwn(imageUrl, 'comment_image', userId);
    const comment = await this.prisma.$transaction(async (tx) => {
      await this.lockPost(tx, postId);
      const row = await tx.comment.create({
        data: { postId, authorId: userId, text, imageUrl },
        include: commentInclude,
      });
      await this.addTo(tx, postId, 'commentsCount', 1);
      return toComment(row);
    });
    this.notifications.postActivity('comments', postId);
    return comment;
  }

  /** Lo borra quien lo escribió o el dueño del post. */
  async deleteComment(userId: string, commentId: string): Promise<void> {
    const { imageUrl, postId } = await this.prisma.$transaction(async (tx) => {
      const comment = await tx.comment.findUnique({
        where: { id: commentId },
        select: {
          postId: true,
          authorId: true,
          imageUrl: true,
          post: { select: { authorId: true } },
        },
      });
      if (!comment) throw commentNotFound();
      if (comment.authorId !== userId && comment.post.authorId !== userId) {
        throw new ForbiddenException({
          error: { code: errorCodes.forbidden, message: 'No puedes borrar este comentario.' },
        });
      }
      await this.lockPost(tx, comment.postId);
      const { count } = await tx.comment.deleteMany({ where: { id: commentId } });
      if (count === 0) throw commentNotFound();
      await this.addTo(tx, comment.postId, 'commentsCount', -count);
      return comment;
    });
    this.notifications.postActivityRemoved('comments', postId);
    await this.storage.remove([imageUrl]);
  }

  /**
   * Bloquea el post antes de tocar likes o comentarios: los contadores quedan exactos con pedidos a
   * la vez, y todos toman el lock en el mismo orden, así no se traban entre sí.
   */
  private async lockPost(tx: Prisma.TransactionClient, postId: string): Promise<void> {
    const rows = await tx.$queryRaw<unknown[]>`
      SELECT 1 FROM "Post" WHERE id = ${postId}::uuid FOR UPDATE
    `;
    if (rows.length === 0) throw postNotFound();
  }

  private async addTo(
    tx: Prisma.TransactionClient,
    postId: string,
    counter: 'likesCount' | 'commentsCount',
    amount: number,
  ): Promise<number> {
    const post = await tx.post.update({
      where: { id: postId },
      data: { [counter]: { increment: amount } },
      select: { likesCount: true, commentsCount: true },
    });
    return post[counter];
  }
}
