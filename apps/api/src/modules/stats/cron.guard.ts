import {
  type CanActivate,
  type ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Request } from 'express';
import { createHash, timingSafeEqual } from 'node:crypto';
import type { Env } from '../../config/env';

const sha256 = (value: string) => createHash('sha256').update(value).digest();

/** Endpoints internos: exigen `Authorization: Bearer <CRON_SECRET>`. Sin secreto, no entra nadie. */
@Injectable()
export class CronGuard implements CanActivate {
  constructor(private readonly config: ConfigService<Env, true>) {}

  canActivate(context: ExecutionContext): boolean {
    const secret = this.config.get('CRON_SECRET', { infer: true });
    const header = context.switchToHttp().getRequest<Request>().headers.authorization ?? '';
    if (!secret || !timingSafeEqual(sha256(header), sha256(`Bearer ${secret}`))) {
      throw new UnauthorizedException();
    }
    return true;
  }
}
