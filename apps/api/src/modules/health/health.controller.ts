import { Controller, Get, Logger, ServiceUnavailableException } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { SkipThrottle } from '@nestjs/throttler';
import { healthResponseSchema, type HealthResponse } from '@forge/shared';
import { createZodDto, ZodResponse } from 'nestjs-zod';
import { PrismaService } from '../../prisma/prisma.service';
import { Public } from '../auth/public.decorator';

class HealthResponseDto extends createZodDto(healthResponseSchema) {}

@ApiTags('health')
@Public()
@SkipThrottle()
@Controller('health')
export class HealthController {
  private readonly logger = new Logger(HealthController.name);

  constructor(private readonly prisma: PrismaService) {}

  @Get()
  @ApiOperation({ summary: 'Estado de la API y de la base de datos' })
  @ZodResponse({ status: 200, type: HealthResponseDto })
  async check(): Promise<HealthResponse> {
    try {
      await this.prisma.$queryRaw`SELECT 1`;
    } catch (error) {
      this.logger.error(error);
      throw new ServiceUnavailableException();
    }
    return { status: 'ok' };
  }
}
