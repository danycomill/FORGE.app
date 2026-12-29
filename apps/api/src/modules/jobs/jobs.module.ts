import { Module } from '@nestjs/common';
import { LeaderboardsModule } from '../leaderboards/leaderboards.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { StatsModule } from '../stats/stats.module';
import { JobsService } from './jobs.service';

@Module({
  imports: [StatsModule, LeaderboardsModule, NotificationsModule],
  providers: [JobsService],
})
export class JobsModule {}
