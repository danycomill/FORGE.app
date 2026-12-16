import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Logger } from 'nestjs-pino';
import { AppModule } from './app.module';
import type { Env } from './config/env';
import { setupApp } from './setup-app';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, { bufferLogs: true });
  app.useLogger(app.get(Logger));
  setupApp(app);

  const config = app.get<ConfigService<Env, true>>(ConfigService);
  // La app nativa no necesita CORS; solo la vista web de desarrollo (expo start --web).
  if (config.get('NODE_ENV', { infer: true }) === 'development') {
    app.enableCors({ origin: [/^http:\/\/localhost:\d+$/] });
  }
  await app.listen(config.get('PORT', { infer: true }));
}

void bootstrap();
