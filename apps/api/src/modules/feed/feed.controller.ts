import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post as HttpPost,
  Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  commentListSchema,
  commentSchema,
  createCommentRequestSchema,
  createPostRequestSchema,
  feedQuerySchema,
  feedSchema,
  likeResponseSchema,
  paginationQuerySchema,
  postSchema,
  updatePostRequestSchema,
  type Comment,
  type CommentList,
  type Feed,
  type LikeResponse,
  type Post,
} from '@forge/shared';
import { createZodDto, ZodResponse } from 'nestjs-zod';
import { IdParamsDto } from '../../common/params';
import { CurrentUserId } from '../auth/current-user.decorator';
import { FeedService } from './feed.service';

class FeedQueryDto extends createZodDto(feedQuerySchema) {}
class CommentsQueryDto extends createZodDto(paginationQuerySchema) {}
class UpdatePostRequestDto extends createZodDto(updatePostRequestSchema) {}
class CreateCommentRequestDto extends createZodDto(createCommentRequestSchema) {}
class CreatePostRequestDto extends createZodDto(createPostRequestSchema) {}
class FeedDto extends createZodDto(feedSchema) {}
class PostDto extends createZodDto(postSchema) {}
class LikeResponseDto extends createZodDto(likeResponseSchema) {}
class CommentDto extends createZodDto(commentSchema) {}
class CommentListDto extends createZodDto(commentListSchema) {}

@ApiTags('feed')
@ApiBearerAuth()
@Controller()
export class FeedController {
  constructor(private readonly feed: FeedService) {}

  @Get('feed')
  @ApiOperation({ summary: 'Posts propios y de quienes sigo, o de la gente de mi gym' })
  @ZodResponse({ status: 200, type: FeedDto })
  list(@CurrentUserId() userId: string, @Query() query: FeedQueryDto): Promise<Feed> {
    return this.feed.feed(userId, query);
  }

  @HttpPost('posts')
  @ApiOperation({ summary: 'Publicar una foto propia, con o sin texto' })
  @ZodResponse({ status: 201, type: PostDto })
  createPost(@CurrentUserId() userId: string, @Body() body: CreatePostRequestDto): Promise<Post> {
    return this.feed.createPost(userId, body);
  }

  @Patch('posts/:id')
  @ApiOperation({ summary: 'Cambiar la foto o el texto de una publicación mía' })
  @ZodResponse({ status: 200, type: PostDto })
  updatePost(
    @CurrentUserId() userId: string,
    @Param() params: IdParamsDto,
    @Body() body: UpdatePostRequestDto,
  ): Promise<Post> {
    return this.feed.updatePost(userId, params.id, body);
  }

  @Delete('posts/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Borrar una foto que publiqué' })
  async deletePost(@CurrentUserId() userId: string, @Param() params: IdParamsDto): Promise<void> {
    await this.feed.deletePost(userId, params.id);
  }

  @Get('posts/:id')
  @ApiOperation({ summary: 'Un post' })
  @ZodResponse({ status: 200, type: PostDto })
  post(@CurrentUserId() userId: string, @Param() params: IdParamsDto): Promise<Post> {
    return this.feed.post(userId, params.id);
  }

  @HttpPost('posts/:id/like')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Dar like (idempotente)' })
  @ZodResponse({ status: 200, type: LikeResponseDto })
  like(@CurrentUserId() userId: string, @Param() params: IdParamsDto): Promise<LikeResponse> {
    return this.feed.like(userId, params.id);
  }

  @Delete('posts/:id/like')
  @ApiOperation({ summary: 'Sacar el like (idempotente)' })
  @ZodResponse({ status: 200, type: LikeResponseDto })
  unlike(@CurrentUserId() userId: string, @Param() params: IdParamsDto): Promise<LikeResponse> {
    return this.feed.unlike(userId, params.id);
  }

  @Get('posts/:id/comments')
  @ApiOperation({ summary: 'Comentarios, del más viejo al más nuevo' })
  @ZodResponse({ status: 200, type: CommentListDto })
  comments(@Param() params: IdParamsDto, @Query() query: CommentsQueryDto): Promise<CommentList> {
    return this.feed.comments(params.id, query);
  }

  @HttpPost('posts/:id/comments')
  @ApiOperation({ summary: 'Comentar' })
  @ZodResponse({ status: 201, type: CommentDto })
  createComment(
    @CurrentUserId() userId: string,
    @Param() params: IdParamsDto,
    @Body() body: CreateCommentRequestDto,
  ): Promise<Comment> {
    return this.feed.createComment(userId, params.id, body);
  }

  @Delete('comments/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Borrar un comentario mío o de mi post' })
  async deleteComment(
    @CurrentUserId() userId: string,
    @Param() params: IdParamsDto,
  ): Promise<void> {
    await this.feed.deleteComment(userId, params.id);
  }
}
