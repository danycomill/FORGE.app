import { Controller, Get, HttpCode, HttpStatus, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiExcludeController, ApiOperation, ApiTags } from '@nestjs/swagger';
import { leaderboardQuerySchema, leaderboardSchema, type Leaderboard } from '@forge/shared';
import { createZodDto, ZodResponse } from 'nestjs-zod';
import { CurrentUserId } from '../auth/current-user.decorator';
import { Public } from '../auth/public.decorator';
import { CronGuard } from '../stats/cron.guard';
import { LeaderboardJobService, type LeaderboardJobResult } from './leaderboard-job.service';
import { LeaderboardsService } from './leaderboards.service';

class LeaderboardQueryDto extends createZodDto(leaderboardQuerySchema) {}
class LeaderboardDto extends createZodDto(leaderboardSchema) {}

@ApiTags('leaderboards')
@ApiBearerAuth()
@Controller('leaderboards')
export class LeaderboardsController {
  constructor(private readonly leaderboards: LeaderboardsService) {}

  @Get()
  @ApiOperation({ summary: 'Ligas: podio, filas y tu posición por métrica y alcance' })
  @ZodResponse({ status: 200, type: LeaderboardDto })
  leaderboard(
    @CurrentUserId() userId: string,
    @Query() query: LeaderboardQueryDto,
  ): Promise<Leaderboard> {
    return this.leaderboards.leaderboard(userId, query);
  }
}

/** Lo llama Supabase Cron, no la app (docs/04-arquitectura.md §5). */
@ApiExcludeController()
@Public()
@UseGuards(CronGuard)
@Controller('internal/jobs')
export class LeaderboardJobController {
  constructor(private readonly job: LeaderboardJobService) {}

  @Post('leaderboards')
  @HttpCode(HttpStatus.OK)
  run(): Promise<LeaderboardJobResult> {
    return this.job.run();
  }
}
