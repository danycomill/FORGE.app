import { Module } from '@nestjs/common';
import { CronGuard } from '../stats/cron.guard';
import { StatsModule } from '../stats/stats.module';
import { NotificationsController, StreakReminderController } from './notifications.controller';
import { NotificationsService } from './notifications.service';
import { PushSender } from './push-sender.service';
import { StreakReminderService } from './streak-reminder.service';

@Module({
  imports: [StatsModule],
  controllers: [NotificationsController, StreakReminderController],
  providers: [NotificationsService, PushSender, StreakReminderService, CronGuard],
  exports: [NotificationsService, StreakReminderService],
})
export class NotificationsModule {}
