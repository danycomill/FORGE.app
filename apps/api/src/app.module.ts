import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { APP_FILTER, APP_GUARD, APP_INTERCEPTOR, APP_PIPE } from '@nestjs/core';
import { seconds, ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { LoggerModule } from 'nestjs-pino';
import { ZodSerializerInterceptor, ZodValidationPipe } from 'nestjs-zod';
import { ApiExceptionFilter } from './common/api-exception.filter';
import { type Env, validateEnv } from './config/env';
import { AuthModule } from './modules/auth/auth.module';
import { ExercisesModule } from './modules/exercises/exercises.module';
import { FeedModule } from './modules/feed/feed.module';
import { GymsModule } from './modules/gyms/gyms.module';
import { HealthModule } from './modules/health/health.module';
import { JobsModule } from './modules/jobs/jobs.module';
import { LeaderboardsModule } from './modules/leaderboards/leaderboards.module';
import { LegalModule } from './modules/legal/privacy.controller';
import { NotificationsModule } from './modules/notifications/notifications.module';
import { RoutinesModule } from './modules/routines/routines.module';
import { StatsModule } from './modules/stats/stats.module';
import { TerritoryModule } from './modules/territory/territory.module';
import { UploadsModule } from './modules/uploads/uploads.module';
import { UsersModule } from './modules/users/users.module';
import { WorkoutsModule } from './modules/workouts/workouts.module';
import { PrismaModule } from './prisma/prisma.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      cache: true,
      validate: validateEnv,
      // Los tests ponen sus propias variables: nunca usan las claves reales de `.env`.
      ignoreEnvFile: process.env.NODE_ENV === 'test',
    }),
    LoggerModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService<Env, true>) => ({
        pinoHttp: {
          level: config.get('LOG_LEVEL', { infer: true }),
          redact: ['req.headers.authorization', 'req.headers.cookie', 'res.headers["set-cookie"]'],
          // La ubicación de `GET /gyms?near=` no queda en los registros (docs/05-reglas.md §4).
          serializers: {
            req: (req: { url: string }) => ({
              ...req,
              url: req.url.replace(/([?&]near=)[^&]*/i, '$1…'),
              query: undefined,
            }),
          },
          transport:
            config.get('NODE_ENV', { infer: true }) === 'development'
              ? { target: 'pino-pretty', options: { singleLine: true } }
              : undefined,
        },
      }),
    }),
    // Límite general por IP y por instancia; auth suma el suyo en Postgres (AuthRateLimitService).
    ThrottlerModule.forRoot([{ ttl: seconds(60), limit: 120 }]),
    PrismaModule,
    HealthModule,
    AuthModule,
    ExercisesModule,
    WorkoutsModule,
    RoutinesModule,
    StatsModule,
    UsersModule,
    FeedModule,
    GymsModule,
    LeaderboardsModule,
    UploadsModule,
    NotificationsModule,
    TerritoryModule,
    LegalModule,
    JobsModule,
  ],
  providers: [
    { provide: APP_FILTER, useClass: ApiExceptionFilter },
    { provide: APP_GUARD, useClass: ThrottlerGuard },
    { provide: APP_PIPE, useClass: ZodValidationPipe },
    { provide: APP_INTERCEPTOR, useClass: ZodSerializerInterceptor },
  ],
})
export class AppModule {}
