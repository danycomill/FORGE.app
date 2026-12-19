import { Controller, Get, HttpCode, HttpStatus, Param, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiExcludeController, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  forgeSchema,
  friendsTrainingResponseSchema,
  userStatsSchema,
  type Forge,
  type FriendsTrainingResponse,
  type UserStats,
} from '@forge/shared';
import { createZodDto, ZodResponse } from 'nestjs-zod';
import { IdParamsDto } from '../../common/params';
import { CurrentUserId } from '../auth/current-user.decorator';
import { Public } from '../auth/public.decorator';
import { CronGuard } from './cron.guard';
import { StatsService } from './stats.service';
import { StreakJobService, type StreakJobResult } from './streak-job.service';

class ForgeDto extends createZodDto(forgeSchema) {}
class UserStatsDto extends createZodDto(userStatsSchema) {}
class FriendsTrainingResponseDto extends createZodDto(friendsTrainingResponseSchema) {}

@ApiTags('stats')
@ApiBearerAuth()
@Controller('me')
export class MyStatsController {
  constructor(private readonly stats: StatsService) {}

  @Get('forge')
  @ApiOperation({ summary: 'Forja: racha, escudos, temperatura, nivel y semana' })
  @ZodResponse({ status: 200, type: ForgeDto })
  forge(@CurrentUserId() userId: string): Promise<Forge> {
    return this.stats.forge(userId);
  }

  @Get('friends-training')
  @ApiOperation({ summary: 'A quienes sigo y están entrenando ahora, con su última serie' })
  @ZodResponse({ status: 200, type: FriendsTrainingResponseDto })
  friendsTraining(@CurrentUserId() userId: string): Promise<FriendsTrainingResponse> {
    return this.stats.friendsTraining(userId);
  }
}

@ApiTags('stats')
@ApiBearerAuth()
@Controller('users')
export class UserStatsController {
  constructor(private readonly stats: StatsService) {}

  @Get(':id/stats')
  @ApiOperation({ summary: 'Calendario anual, totales y muro de récords de un usuario' })
  @ZodResponse({ status: 200, type: UserStatsDto })
  userStats(@Param() params: IdParamsDto): Promise<UserStats> {
    return this.stats.userStats(params.id);
  }
}

/** Lo llama Supabase Cron, no la app (docs/04-arquitectura.md §5). */
@ApiExcludeController()
@Public()
@UseGuards(CronGuard)
@Controller('internal/jobs')
export class StreakJobController {
  constructor(private readonly job: StreakJobService) {}

  @Post('streaks')
  @HttpCode(HttpStatus.OK)
  run(): Promise<StreakJobResult> {
    return this.job.run();
  }
}
