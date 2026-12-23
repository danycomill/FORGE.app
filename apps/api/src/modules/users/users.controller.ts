import { Controller, Delete, Get, HttpCode, HttpStatus, Param, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  followResponseSchema,
  paginationQuerySchema,
  userListSchema,
  userProfileSchema,
  userSearchQuerySchema,
  type FollowResponse,
  type UserList,
  type UserProfile,
} from '@forge/shared';
import { createZodDto, ZodResponse } from 'nestjs-zod';
import { IdParamsDto } from '../../common/params';
import { CurrentUserId } from '../auth/current-user.decorator';
import { UsersService } from './users.service';

class FollowsQueryDto extends createZodDto(paginationQuerySchema) {}
class UserSearchQueryDto extends createZodDto(userSearchQuerySchema) {}
class UserProfileDto extends createZodDto(userProfileSchema) {}
class UserListDto extends createZodDto(userListSchema) {}
class FollowResponseDto extends createZodDto(followResponseSchema) {}

@ApiTags('users')
@ApiBearerAuth()
@Controller('users')
export class UsersController {
  constructor(private readonly users: UsersService) {}

  // Antes de `:id`: si no, "search" y "suggestions" se toman como un id.
  @Get('search')
  @ApiOperation({ summary: 'Buscar personas por usuario, nombre o gym' })
  @ZodResponse({ status: 200, type: UserListDto })
  search(@CurrentUserId() userId: string, @Query() query: UserSearchQueryDto): Promise<UserList> {
    return this.users.search(userId, query);
  }

  @Get('suggestions')
  @ApiOperation({ summary: 'Gente de mi gym que todavía no sigo' })
  @ZodResponse({ status: 200, type: UserListDto })
  suggestions(@CurrentUserId() userId: string): Promise<UserList> {
    return this.users.suggestions(userId);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Perfil público con contadores' })
  @ZodResponse({ status: 200, type: UserProfileDto })
  profile(@CurrentUserId() userId: string, @Param() params: IdParamsDto): Promise<UserProfile> {
    return this.users.profile(userId, params.id);
  }

  @Post(':id/follow')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Seguir (idempotente)' })
  @ZodResponse({ status: 200, type: FollowResponseDto })
  follow(@CurrentUserId() userId: string, @Param() params: IdParamsDto): Promise<FollowResponse> {
    return this.users.follow(userId, params.id);
  }

  @Delete(':id/follow')
  @ApiOperation({ summary: 'Dejar de seguir (idempotente)' })
  @ZodResponse({ status: 200, type: FollowResponseDto })
  unfollow(@CurrentUserId() userId: string, @Param() params: IdParamsDto): Promise<FollowResponse> {
    return this.users.unfollow(userId, params.id);
  }

  @Get(':id/followers')
  @ApiOperation({ summary: 'Seguidores, paginados por cursor' })
  @ZodResponse({ status: 200, type: UserListDto })
  followers(
    @CurrentUserId() userId: string,
    @Param() params: IdParamsDto,
    @Query() query: FollowsQueryDto,
  ): Promise<UserList> {
    return this.users.followers(userId, params.id, query);
  }

  @Get(':id/following')
  @ApiOperation({ summary: 'Seguidos, paginados por cursor' })
  @ZodResponse({ status: 200, type: UserListDto })
  following(
    @CurrentUserId() userId: string,
    @Param() params: IdParamsDto,
    @Query() query: FollowsQueryDto,
  ): Promise<UserList> {
    return this.users.following(userId, params.id, query);
  }
}
