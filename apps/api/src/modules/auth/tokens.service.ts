import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { authTokenTtl, type AuthTokens } from '@forge/shared';
import { PrismaService } from '../../prisma/prisma.service';

/** SHA-256 alcanza: el refresh token es aleatorio de 256 bits, no hace falta un hash lento. */
export function hashRefreshToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

@Injectable()
export class TokensService {
  constructor(
    private readonly jwt: JwtService,
    private readonly prisma: PrismaService,
  ) {}

  /**
   * Firma un access token y guarda un refresh token nuevo. Sin `familyId` arranca una familia
   * (un login); con `familyId` es una rotación dentro de la misma sesión.
   */
  async issue(userId: string, familyId: string = randomUUID()): Promise<AuthTokens> {
    const now = Date.now();
    const accessTokenExpiresAt = new Date(now + authTokenTtl.access * 1000);
    const refreshTokenExpiresAt = new Date(now + authTokenTtl.refresh * 1000);

    const refreshToken = randomBytes(32).toString('base64url');
    const [accessToken] = await Promise.all([
      this.jwt.signAsync({ sub: userId }, { expiresIn: authTokenTtl.access }),
      this.prisma.refreshToken.create({
        data: {
          userId,
          familyId,
          tokenHash: hashRefreshToken(refreshToken),
          expiresAt: refreshTokenExpiresAt,
        },
      }),
    ]);

    return {
      accessToken,
      accessTokenExpiresAt: accessTokenExpiresAt.toISOString(),
      refreshToken,
      refreshTokenExpiresAt: refreshTokenExpiresAt.toISOString(),
    };
  }

  /** Revoca todos los tokens vigentes de una sesión. */
  async revokeFamily(familyId: string): Promise<void> {
    await this.prisma.refreshToken.updateMany({
      where: { familyId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }
}
