import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  presignUploadRequestSchema,
  presignUploadResponseSchema,
  type PresignUploadResponse,
} from '@forge/shared';
import { seconds, Throttle } from '@nestjs/throttler';
import { createZodDto, ZodResponse } from 'nestjs-zod';
import { CurrentUserId } from '../auth/current-user.decorator';
import { StorageService } from './storage.service';

class PresignUploadRequestDto extends createZodDto(presignUploadRequestSchema) {}
class PresignUploadResponseDto extends createZodDto(presignUploadResponseSchema) {}

@ApiTags('uploads')
@ApiBearerAuth()
@Controller('uploads')
export class UploadsController {
  constructor(private readonly storage: StorageService) {}

  @Post('presign')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { ttl: seconds(60), limit: 30 } })
  @ApiOperation({
    summary: 'Permiso para subir una foto directo al storage (JPG, PNG o WebP, 5 MB)',
  })
  @ZodResponse({ status: 200, type: PresignUploadResponseDto })
  presign(
    @CurrentUserId() userId: string,
    @Body() body: PresignUploadRequestDto,
  ): Promise<PresignUploadResponse> {
    return this.storage.presign(userId, body);
  }
}
