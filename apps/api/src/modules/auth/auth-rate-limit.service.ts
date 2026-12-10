import { HttpException, HttpStatus, Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';

export type RateLimitRule = { key: string; limit: number; windowMs: number };

/**
 * Rate limit de auth guardado en Postgres (docs/04-arquitectura.md §5): en Vercel cada instancia
 * tiene su propia memoria, así que un contador en memoria se podría esquivar.
 */
@Injectable()
export class AuthRateLimitService {
  constructor(private readonly prisma: PrismaService) {}

  /** Responde 429 si alguna de las reglas ya llegó a su límite dentro de su ventana. */
  async assertAllowed(...rules: RateLimitRule[]): Promise<void> {
    const now = Date.now();
    const counts = await Promise.all(
      rules.map((rule) =>
        this.prisma.authAttempt.count({
          where: { key: rule.key, createdAt: { gte: new Date(now - rule.windowMs) } },
        }),
      ),
    );
    if (rules.some((rule, i) => (counts[i] ?? 0) >= rule.limit)) {
      throw new HttpException('Too Many Requests', HttpStatus.TOO_MANY_REQUESTS);
    }
  }

  /** Anota un intento y borra los de esa clave que ya quedaron fuera de la ventana. */
  async record(...rules: RateLimitRule[]): Promise<void> {
    const now = Date.now();
    await this.prisma.$transaction([
      this.prisma.authAttempt.createMany({ data: rules.map((rule) => ({ key: rule.key })) }),
      ...rules.map((rule) =>
        this.prisma.authAttempt.deleteMany({
          where: { key: rule.key, createdAt: { lt: new Date(now - rule.windowMs) } },
        }),
      ),
    ]);
  }

  /** Olvida los intentos de una clave, por ejemplo los fallidos de un email que ya entró bien. */
  async reset(key: string): Promise<void> {
    await this.prisma.authAttempt.deleteMany({ where: { key } });
  }
}
