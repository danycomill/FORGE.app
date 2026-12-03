import { ConfigService } from '@nestjs/config';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import helmet from 'helmet';
import { cleanupOpenApiDoc } from 'nestjs-zod';
import type { Env } from './config/env';

/** Configuración HTTP compartida entre `main.ts` y los tests e2e. */
export function setupApp(app: NestExpressApplication): void {
  const config = app.get<ConfigService<Env, true>>(ConfigService);

  // Railway pone un proxy adelante: sin esto, el rate limit vería una sola IP para todos.
  app.set('trust proxy', 1);
  app.use(helmet());
  app.enableCors({ origin: config.get('CORS_ORIGINS', { infer: true }) });
  app.enableShutdownHooks();

  const document = SwaggerModule.createDocument(
    app,
    new DocumentBuilder().setTitle('FORGE API').setVersion('0.1').addBearerAuth().build(),
  );
  SwaggerModule.setup('docs', app, cleanupOpenApiDoc(document));
}
