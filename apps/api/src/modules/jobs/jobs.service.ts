import {
  Injectable,
  Logger,
  type OnApplicationBootstrap,
  type OnModuleDestroy,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Env } from '../../config/env';
import { LeaderboardJobService } from '../leaderboards/leaderboard-job.service';
import { StreakReminderService } from '../notifications/streak-reminder.service';
import { StreakJobService } from '../stats/streak-job.service';

const everyMs = 60 * 60 * 1000;
const firstRunMs = 60 * 1000;

/**
 * Corre los trabajos de cada hora dentro de la API: Railway la tiene siempre prendida (docs/04 §5).
 * Todos son idempotentes, así que reiniciar o tener dos instancias no repite nada.
 */
@Injectable()
export class JobsService implements OnApplicationBootstrap, OnModuleDestroy {
  private readonly logger = new Logger(JobsService.name);
  private timer: NodeJS.Timeout | undefined;

  constructor(
    private readonly config: ConfigService<Env, true>,
    private readonly streaks: StreakJobService,
    private readonly leaderboards: LeaderboardJobService,
    private readonly reminders: StreakReminderService,
  ) {}

  onApplicationBootstrap(): void {
    if (this.config.get('NODE_ENV', { infer: true }) === 'production') this.schedule(firstRunMs);
  }

  onModuleDestroy(): void {
    clearTimeout(this.timer);
  }

  private schedule(delayMs: number): void {
    this.timer = setTimeout(() => {
      void this.runAll().finally(() => this.schedule(everyMs));
    }, delayMs);
  }

  /** De a uno: primero las rachas, que las usan los otros dos. Si uno falla, los demás siguen. */
  async runAll(): Promise<void> {
    const jobs = [
      ['streaks', () => this.streaks.run()],
      ['leaderboards', () => this.leaderboards.run()],
      ['streak-reminders', () => this.reminders.run()],
    ] as const;
    for (const [name, run] of jobs) {
      try {
        this.logger.log({ job: name, result: await run() }, 'Trabajo terminado');
      } catch (error) {
        this.logger.error({ job: name, err: error }, 'Falló un trabajo');
      }
    }
  }
}
