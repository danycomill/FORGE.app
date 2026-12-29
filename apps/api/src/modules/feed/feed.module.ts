import { Module } from '@nestjs/common';
import { NotificationsModule } from '../notifications/notifications.module';
import { UploadsModule } from '../uploads/uploads.module';
import { FeedController } from './feed.controller';
import { FeedService } from './feed.service';
import { PostLinkController } from './post-link.controller';

@Module({
  imports: [UploadsModule, NotificationsModule],
  controllers: [FeedController, PostLinkController],
  providers: [FeedService],
})
export class FeedModule {}
