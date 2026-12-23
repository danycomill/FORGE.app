import { Module } from '@nestjs/common';
import { FeedController } from './feed.controller';
import { FeedService } from './feed.service';
import { PostLinkController } from './post-link.controller';

@Module({ controllers: [FeedController, PostLinkController], providers: [FeedService] })
export class FeedModule {}
