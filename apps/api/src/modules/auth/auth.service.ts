import { ConflictException, Injectable, UnauthorizedException } from '@nestjs/common';
import {
  authErrorCodes,
  type AuthResponse,
  type LoginRequest,
  type Me,
  type RegisterRequest,
  type UpdateMeRequest,
} from '@forge/shared';
import * as argon2 from 'argon2';
import { Prisma, type User } from '../../generated/prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { StorageService } from '../uploads/storage.service';
import { AuthRateLimitService, type RateLimitRule } from './auth-rate-limit.service';
import { hashRefreshToken, TokensService } from './tokens.service';

const MINUTE = 60_000;

/** Límites de auth (docs/12-tasks-semana-1.md, T-06). */
const limits = {
  /** Intentos de registro por IP. */
  registerPerIp: (ip: string): RateLimitRule => ({
    key: `register:ip:${ip}`,
    limit: 10,
    windowMs: 60 * MINUTE,
  }),
  /** Logins fallidos por email: frena a quien prueba contraseñas contra una cuenta. */
  loginFailuresPerEmail: (email: string): RateLimitRule => ({
    key: `login:email:${email}`,
    limit: 5,
    windowMs: 15 * MINUTE,
  }),
  /** Logins fallidos por IP: frena a quien prueba muchas cuentas desde un mismo lugar. */
  loginFailuresPerIp: (ip: string): RateLimitRule => ({
    key: `login:ip:${ip}`,
    limit: 20,
    windowMs: 15 * MINUTE,
  }),
};

/** argon2id con los parámetros mínimos de OWASP: livianos para una función serverless. */
const hashOptions: argon2.Options = {
  type: argon2.argon2id,
  memoryCost: 19_456,
  timeCost: 2,
  parallelism: 1,
};

const invalidCredentials = () =>
  new UnauthorizedException({
    error: {
      code: authErrorCodes.invalidCredentials,
      message: 'El email o la contraseña no son correctos.',
    },
  });

const invalidRefreshToken = () =>
  new UnauthorizedException({
    error: {
      code: authErrorCodes.invalidRefreshToken,
      message: 'Tu sesión venció. Inicia sesión de nuevo.',
    },
  });

export function toMe(user: User): Me {
  return {
    id: user.id,
    email: user.email,
    username: user.username,
    displayName: user.displayName,
    avatarUrl: user.avatarUrl,
    bio: user.bio,
    gymId: user.gymId,
    city: user.city,
    country: user.country,
    timezone: user.timezone,
    weeklyGoal: user.weeklyGoal,
    bodyweightKg: user.bodyweightKg === null ? null : user.bodyweightKg.toNumber(),
    createdAt: user.createdAt.toISOString(),
  };
}

@Injectable()
export class AuthService {
  /**
   * Hash de una contraseña que no es de nadie. Si el email no existe se verifica contra este, así
   * la respuesta tarda lo mismo y no delata qué emails tienen cuenta.
   */
  private readonly dummyHash = argon2.hash('forge-dummy-password', hashOptions);

  constructor(
    private readonly prisma: PrismaService,
    private readonly tokens: TokensService,
    private readonly rateLimit: AuthRateLimitService,
    private readonly storage: StorageService,
  ) {}

  async register(input: RegisterRequest, ip: string): Promise<AuthResponse> {
    const rule = limits.registerPerIp(ip);
    await this.rateLimit.assertAllowed(rule);
    await this.rateLimit.record(rule);

    const passwordHash = await argon2.hash(input.password, hashOptions);
    let user: User;
    try {
      user = await this.prisma.user.create({
        data: {
          email: input.email,
          username: input.username,
          displayName: input.displayName,
          passwordHash,
        },
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw await this.registrationConflict(input.username);
      }
      throw error;
    }

    return { user: toMe(user), tokens: await this.tokens.issue(user.id) };
  }

  async login(input: LoginRequest, ip: string): Promise<AuthResponse> {
    const emailRule = limits.loginFailuresPerEmail(input.email);
    const ipRule = limits.loginFailuresPerIp(ip);
    await this.rateLimit.assertAllowed(emailRule, ipRule);

    const user = await this.prisma.user.findUnique({ where: { email: input.email } });
    const valid = await argon2.verify(user?.passwordHash ?? (await this.dummyHash), input.password);
    if (!user || !valid) {
      await this.rateLimit.record(emailRule, ipRule);
      throw invalidCredentials();
    }

    await this.rateLimit.reset(emailRule.key);
    return { user: toMe(user), tokens: await this.tokens.issue(user.id) };
  }

  /**
   * Cambia un refresh token por uno nuevo de la misma sesión. Un token ya usado no vuelve a
   * servir; si alguien lo reusa, se asume que se filtró y se cierra toda la sesión.
   */
  async refresh(refreshToken: string): Promise<AuthResponse> {
    const stored = await this.prisma.refreshToken.findUnique({
      where: { tokenHash: hashRefreshToken(refreshToken) },
      include: { user: true },
    });
    if (!stored) throw invalidRefreshToken();

    if (stored.revokedAt) {
      await this.tokens.revokeFamily(stored.familyId);
      throw invalidRefreshToken();
    }
    if (stored.expiresAt.getTime() <= Date.now()) throw invalidRefreshToken();

    // Solo un pedido puede rotar el token: si dos llegan juntos, el segundo cuenta como reuso.
    const { count } = await this.prisma.refreshToken.updateMany({
      where: { id: stored.id, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    if (count === 0) {
      await this.tokens.revokeFamily(stored.familyId);
      throw invalidRefreshToken();
    }

    return {
      user: toMe(stored.user),
      tokens: await this.tokens.issue(stored.userId, stored.familyId),
    };
  }

  /** Cierra la sesión del token. Responde igual aunque el token no exista o ya esté revocado. */
  async logout(refreshToken: string): Promise<void> {
    const stored = await this.prisma.refreshToken.findUnique({
      where: { tokenHash: hashRefreshToken(refreshToken) },
      select: { familyId: true },
    });
    if (stored) await this.tokens.revokeFamily(stored.familyId);
  }

  async me(userId: string): Promise<Me> {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new UnauthorizedException();
    return toMe(user);
  }

  /** `PATCH /me`: onboarding y Ajustes. Solo cambia los campos que vienen en el pedido. */
  async updateMe(userId: string, input: UpdateMeRequest): Promise<Me> {
    const { avatarUrl } = input;
    const before =
      avatarUrl === undefined
        ? null
        : await this.prisma.user.findUnique({
            where: { id: userId },
            select: { avatarUrl: true },
          });
    const changed = before !== null && before.avatarUrl !== avatarUrl;
    if (changed && avatarUrl) this.storage.assertOwn(avatarUrl, 'avatar', userId);
    try {
      const user = await this.prisma.user.update({ where: { id: userId }, data: input });
      // La foto anterior ya no la usa nadie.
      if (changed) await this.storage.remove([before.avatarUrl]);
      return toMe(user);
    } catch (error) {
      // La cuenta se borró después de emitir el access token.
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025') {
        throw new UnauthorizedException();
      }
      throw error;
    }
  }

  /**
   * El usuario es público, así que se puede decir que está tomado. El email no: se responde con
   * un mensaje que sirve tanto si ya tiene cuenta como si no.
   */
  private async registrationConflict(username: string): Promise<ConflictException> {
    const usernameTaken = await this.prisma.user.findUnique({
      where: { username },
      select: { id: true },
    });
    return new ConflictException({
      error: usernameTaken
        ? { code: authErrorCodes.usernameTaken, message: 'Ese nombre de usuario ya está en uso.' }
        : {
            code: authErrorCodes.accountUnavailable,
            message: 'No pudimos crear la cuenta con ese email. Si ya tienes una, inicia sesión.',
          },
    });
  }
}
