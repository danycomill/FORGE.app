import { Injectable, type OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaPg } from '@prisma/adapter-pg';
import type { Env } from '../config/env';
import { PrismaClient } from '../generated/prisma/client';

/** Se conecta en la primera consulta, así la API arranca y `/health` informa si la base está caída. */
@Injectable()
export class PrismaService extends PrismaClient implements OnModuleDestroy {
  constructor(config: ConfigService<Env, true>) {
    super({
      // Prisma corta una transacción a los 5 segundos. Con la base en São Paulo cada consulta tarda
      // unos 130 ms y adentro van de a una (docs/04-arquitectura.md §5).
      transactionOptions: { maxWait: 5_000, timeout: 15_000 },
      adapter: new PrismaPg({
        connectionString: config.get('DATABASE_URL', { infer: true }),
        connectionTimeoutMillis: 5_000,
        // El pooler da pocas conexiones, y durante un deploy conviven dos instancias.
        max: 5,
        // Abrir una conexión con São Paulo tarda casi un segundo. `pg` las cierra a los 10 segundos sin
        // uso, y entre serie y serie pasa más que eso: casi todos los pedidos pagaban esa espera.
        idleTimeoutMillis: 10 * 60_000,
        keepAlive: true,
      }),
    });
  }

  async onModuleDestroy(): Promise<void> {
    await this.$disconnect();
  }
}
