import { Module } from '@nestjs/common';
import { CronGuard } from '../stats/cron.guard';
import { StatsModule } from '../stats/stats.module';
import { LeaderboardJobService } from './leaderboard-job.service';
import { LeaderboardJobController, LeaderboardsController } from './leaderboards.controller';
import { LeaderboardsService } from './leaderboards.service';

@Module({
  imports: [StatsModule],
  controllers: [LeaderboardsController, LeaderboardJobController],
  providers: [LeaderboardsService, LeaderboardJobService, CronGuard],
  exports: [LeaderboardJobService],
})
export class LeaderboardsModule {}
