import { Module } from '@nestjs/common';
import { CronGuard } from './cron.guard';
import { MyStatsController, StreakJobController, UserStatsController } from './stats.controller';
import { StatsService } from './stats.service';
import { StreakJobService } from './streak-job.service';
import { StreakService } from './streak.service';

@Module({
  controllers: [MyStatsController, UserStatsController, StreakJobController],
  providers: [StatsService, StreakService, StreakJobService, CronGuard],
  exports: [StreakService, StreakJobService],
})
export class StatsModule {}
