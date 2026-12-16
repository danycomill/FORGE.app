import { Controller, Get, Param, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  exerciseHistorySchema,
  exercisesQuerySchema,
  exercisesResponseSchema,
  type ExerciseHistory,
  type ExercisesResponse,
} from '@forge/shared';
import { createZodDto, ZodResponse } from 'nestjs-zod';
import { IdParamsDto } from '../../common/params';
import { CurrentUserId } from '../auth/current-user.decorator';
import { ExercisesService } from './exercises.service';

class ExercisesQueryDto extends createZodDto(exercisesQuerySchema) {}
class ExercisesResponseDto extends createZodDto(exercisesResponseSchema) {}
class ExerciseHistoryDto extends createZodDto(exerciseHistorySchema) {}

@ApiTags('exercises')
@ApiBearerAuth()
@Controller('exercises')
export class ExercisesController {
  constructor(private readonly exercises: ExercisesService) {}

  @Get()
  @ApiOperation({ summary: 'Catálogo de ejercicios, con búsqueda y filtros' })
  @ZodResponse({ status: 200, type: ExercisesResponseDto })
  list(@Query() query: ExercisesQueryDto): Promise<ExercisesResponse> {
    return this.exercises.list(query);
  }

  @Get(':id/history')
  @ApiOperation({ summary: 'Última sesión y mejores marcas del usuario en un ejercicio' })
  @ZodResponse({ status: 200, type: ExerciseHistoryDto })
  history(@CurrentUserId() userId: string, @Param() params: IdParamsDto): Promise<ExerciseHistory> {
    return this.exercises.history(userId, params.id);
  }
}
