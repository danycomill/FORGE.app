import { ConfigService } from '@nestjs/config';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import helmet from 'helmet';
import { cleanupOpenApiDoc } from 'nestjs-zod';
import { dirname } from 'node:path';
import type { Env } from './config/env';

// Vercel solo sube los archivos que detecta en el código: hay que nombrar los de Swagger uno por uno.
const swaggerAssets = [
  require.resolve('swagger-ui-dist/swagger-ui.css'),
  require.resolve('swagger-ui-dist/swagger-ui-bundle.js'),
  require.resolve('swagger-ui-dist/swagger-ui-standalone-preset.js'),
  require.resolve('swagger-ui-dist/favicon-16x16.png'),
  require.resolve('swagger-ui-dist/favicon-32x32.png'),
] as const;

/** Configuración HTTP compartida entre `main.ts` y los tests e2e. */
export function setupApp(app: NestExpressApplication): void {
  const config = app.get<ConfigService<Env, true>>(ConfigService);

  // Vercel pone un proxy adelante: sin esto, el rate limit vería una sola IP para todos.
  app.set('trust proxy', 1);
  app.use(helmet());
  // Una carrera larga manda miles de celdas (T-30) y el tope de Express es de 100 kB.
  app.useBodyParser('json', { limit: '1mb' });
  // La app nativa no necesita CORS. En desarrollo se suma la vista web (expo start --web).
  const isDev = config.get('NODE_ENV', { infer: true }) === 'development';
  app.enableCors({
    origin: [
      ...config.get('CORS_ORIGINS', { infer: true }),
      ...(isDev ? [/^http:\/\/localhost:\d+$/] : []),
    ],
  });
  app.enableShutdownHooks();

  const document = SwaggerModule.createDocument(
    app,
    new DocumentBuilder().setTitle('FORGE API').setVersion('0.1').addBearerAuth().build(),
  );
  SwaggerModule.setup('docs', app, cleanupOpenApiDoc(document), {
    customSwaggerUiPath: dirname(swaggerAssets[0]),
  });
}
