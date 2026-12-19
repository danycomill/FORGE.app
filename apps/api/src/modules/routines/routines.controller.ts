import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  paginationQuerySchema,
  publishRoutineRequestSchema,
  publishRoutineResponseSchema,
  routineListSchema,
  routineSchema,
  saveRoutineRequestSchema,
  type PublishRoutineResponse,
  type Routine,
  type RoutineList,
} from '@forge/shared';
import { createZodDto, ZodResponse } from 'nestjs-zod';
import { IdParamsDto } from '../../common/params';
import { CurrentUserId } from '../auth/current-user.decorator';
import { RoutinesService } from './routines.service';

class SaveRoutineRequestDto extends createZodDto(saveRoutineRequestSchema) {}
class PublishRoutineRequestDto extends createZodDto(publishRoutineRequestSchema) {}
class RoutinesQueryDto extends createZodDto(paginationQuerySchema) {}
class RoutineDto extends createZodDto(routineSchema) {}
class RoutineListDto extends createZodDto(routineListSchema) {}
class PublishRoutineResponseDto extends createZodDto(publishRoutineResponseSchema) {}

@ApiTags('routines')
@ApiBearerAuth()
@Controller('routines')
export class RoutinesController {
  constructor(private readonly routines: RoutinesService) {}

  @Post()
  @ApiOperation({ summary: 'Crear una rutina (nace privada)' })
  @ZodResponse({ status: 201, type: RoutineDto })
  create(@CurrentUserId() userId: string, @Body() body: SaveRoutineRequestDto): Promise<Routine> {
    return this.routines.create(userId, body);
  }

  @Get()
  @ApiOperation({ summary: 'Mis rutinas, públicas y privadas, paginadas por cursor' })
  @ZodResponse({ status: 200, type: RoutineListDto })
  mine(@CurrentUserId() userId: string, @Query() query: RoutinesQueryDto): Promise<RoutineList> {
    return this.routines.list(userId, userId, query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Una rutina con sus ejercicios (propia o pública)' })
  @ZodResponse({ status: 200, type: RoutineDto })
  get(@CurrentUserId() userId: string, @Param() params: IdParamsDto): Promise<Routine> {
    return this.routines.get(userId, params.id);
  }

  @Put(':id')
  @ApiOperation({ summary: 'Editar mi rutina: reemplaza todos sus datos y ejercicios' })
  @ZodResponse({ status: 200, type: RoutineDto })
  update(
    @CurrentUserId() userId: string,
    @Param() params: IdParamsDto,
    @Body() body: SaveRoutineRequestDto,
  ): Promise<Routine> {
    return this.routines.update(userId, params.id, body);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Borrar mi rutina y sus posts' })
  async remove(@CurrentUserId() userId: string, @Param() params: IdParamsDto): Promise<void> {
    await this.routines.remove(userId, params.id);
  }

  @Post(':id/publish')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Hacer pública mi rutina y crear su post (idempotente)' })
  @ZodResponse({ status: 200, type: PublishRoutineResponseDto })
  publish(
    @CurrentUserId() userId: string,
    @Param() params: IdParamsDto,
    @Body() body: PublishRoutineRequestDto,
  ): Promise<PublishRoutineResponse> {
    return this.routines.publish(userId, params.id, body);
  }

  @Post(':id/copy')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Guardar una rutina ajena en mis rutinas (idempotente)' })
  @ZodResponse({ status: 200, type: RoutineDto })
  copy(@CurrentUserId() userId: string, @Param() params: IdParamsDto): Promise<Routine> {
    return this.routines.copy(userId, params.id);
  }
}

@ApiTags('routines')
@ApiBearerAuth()
@Controller('users')
export class UserRoutinesController {
  constructor(private readonly routines: RoutinesService) {}

  @Get(':id/routines')
  @ApiOperation({ summary: 'Rutinas de un usuario: solo las públicas si no soy yo' })
  @ZodResponse({ status: 200, type: RoutineListDto })
  list(
    @CurrentUserId() userId: string,
    @Param() params: IdParamsDto,
    @Query() query: RoutinesQueryDto,
  ): Promise<RoutineList> {
    return this.routines.list(userId, params.id, query);
  }
}
