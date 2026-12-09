import { createParamDecorator, type ExecutionContext } from '@nestjs/common';
import type { Request } from 'express';

/** Request ya autenticada por `AccessTokenGuard`. */
export type AuthenticatedRequest = Request & { userId?: string };

/** Id del usuario del access token. Solo en rutas protegidas por `AccessTokenGuard`. */
export const CurrentUserId = createParamDecorator((_data: unknown, ctx: ExecutionContext) => {
  const { userId } = ctx.switchToHttp().getRequest<AuthenticatedRequest>();
  if (!userId) throw new Error('CurrentUserId en una ruta sin AccessTokenGuard');
  return userId;
});
