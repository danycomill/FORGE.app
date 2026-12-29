import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Put,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiExcludeController, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  allNotificationSettingsSchema,
  notificationListSchema,
  notificationSettingsSchema,
  paginationQuerySchema,
  registerPushTokenRequestSchema,
  removePushTokenRequestSchema,
  unreadNotificationsSchema,
  type AllNotificationSettings,
  type NotificationList,
  type UnreadNotifications,
} from '@forge/shared';
import { createZodDto, ZodResponse } from 'nestjs-zod';
import { CurrentUserId } from '../auth/current-user.decorator';
import { Public } from '../auth/public.decorator';
import { CronGuard } from '../stats/cron.guard';
import { NotificationsService } from './notifications.service';
import { StreakReminderService, type StreakReminderResult } from './streak-reminder.service';

class NotificationsQueryDto extends createZodDto(paginationQuerySchema) {}
class NotificationListDto extends createZodDto(notificationListSchema) {}
class UnreadNotificationsDto extends createZodDto(unreadNotificationsSchema) {}
class NotificationSettingsDto extends createZodDto(notificationSettingsSchema) {}
class AllNotificationSettingsDto extends createZodDto(allNotificationSettingsSchema) {}
class RegisterPushTokenDto extends createZodDto(registerPushTokenRequestSchema) {}
class RemovePushTokenDto extends createZodDto(removePushTokenRequestSchema) {}

@ApiTags('notifications')
@ApiBearerAuth()
@Controller('me')
export class NotificationsController {
  constructor(private readonly notifications: NotificationsService) {}

  @Get('notifications')
  @ApiOperation({ summary: 'Avisos de la campana, paginados por cursor' })
  @ZodResponse({ status: 200, type: NotificationListDto })
  list(
    @CurrentUserId() userId: string,
    @Query() query: NotificationsQueryDto,
  ): Promise<NotificationList> {
    return this.notifications.list(userId, query);
  }

  @Get('notifications/unread')
  @ApiOperation({ summary: 'Cuántos avisos hay sin leer' })
  @ZodResponse({ status: 200, type: UnreadNotificationsDto })
  unread(@CurrentUserId() userId: string): Promise<UnreadNotifications> {
    return this.notifications.unread(userId);
  }

  @Post('notifications/read')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Marcar todos como leídos' })
  async markRead(@CurrentUserId() userId: string): Promise<void> {
    await this.notifications.markRead(userId);
  }

  @Get('notification-settings')
  @ApiOperation({ summary: 'Qué avisos llegan al teléfono' })
  @ZodResponse({ status: 200, type: AllNotificationSettingsDto })
  settings(@CurrentUserId() userId: string): Promise<AllNotificationSettings> {
    return this.notifications.settings(userId);
  }

  @Put('notification-settings')
  @ApiOperation({ summary: 'Prender o apagar tipos de aviso. Lo que falta no cambia' })
  @ZodResponse({ status: 200, type: AllNotificationSettingsDto })
  updateSettings(
    @CurrentUserId() userId: string,
    @Body() body: NotificationSettingsDto,
  ): Promise<AllNotificationSettings> {
    return this.notifications.updateSettings(userId, body);
  }

  @Post('push-tokens')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Registrar este teléfono (idempotente)' })
  async registerToken(
    @CurrentUserId() userId: string,
    @Body() body: RegisterPushTokenDto,
  ): Promise<void> {
    await this.notifications.registerToken(userId, body);
  }

  @Delete('push-tokens')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Sacar este teléfono al cerrar sesión (idempotente)' })
  async removeToken(
    @CurrentUserId() userId: string,
    @Body() body: RemovePushTokenDto,
  ): Promise<void> {
    await this.notifications.removeToken(userId, body.token);
  }
}

/** Trabajo interno, no lo llama la app (docs/04-arquitectura.md §5). */
@ApiExcludeController()
@Public()
@UseGuards(CronGuard)
@Controller('internal/jobs')
export class StreakReminderController {
  constructor(private readonly job: StreakReminderService) {}

  @Post('streak-reminders')
  @HttpCode(HttpStatus.OK)
  run(): Promise<StreakReminderResult> {
    return this.job.run();
  }
}
