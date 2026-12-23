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
  finishWorkoutRequestSchema,
  finishWorkoutResponseSchema,
  myRecordsResponseSchema,
  paginationQuerySchema,
  startWorkoutRequestSchema,
  upsertSetRequestSchema,
  workoutListSchema,
  workoutSchema,
  workoutSetSchema,
  workoutShareSchema,
  type FinishWorkoutResponse,
  type MyRecordsResponse,
  type Workout,
  type WorkoutList,
  type WorkoutSet,
  type WorkoutShare,
} from '@forge/shared';
import { createZodDto, ZodResponse } from 'nestjs-zod';
import { IdParamsDto, SetParamsDto } from '../../common/params';
import { CurrentUserId } from '../auth/current-user.decorator';
import { RecordsService } from './records.service';
import { WorkoutsService } from './workouts.service';

class StartWorkoutRequestDto extends createZodDto(startWorkoutRequestSchema) {}
class UpsertSetRequestDto extends createZodDto(upsertSetRequestSchema) {}
class FinishWorkoutRequestDto extends createZodDto(finishWorkoutRequestSchema) {}
class PaginationQueryDto extends createZodDto(paginationQuerySchema) {}
class WorkoutDto extends createZodDto(workoutSchema) {}
class WorkoutSetDto extends createZodDto(workoutSetSchema) {}
class FinishWorkoutResponseDto extends createZodDto(finishWorkoutResponseSchema) {}
class WorkoutShareDto extends createZodDto(workoutShareSchema) {}
class WorkoutListDto extends createZodDto(workoutListSchema) {}
class MyRecordsResponseDto extends createZodDto(myRecordsResponseSchema) {}

@ApiTags('workouts')
@ApiBearerAuth()
@Controller('workouts')
export class WorkoutsController {
  constructor(private readonly workouts: WorkoutsService) {}

  @Post()
  @ApiOperation({ summary: 'Empezar un entreno, vacío o desde una rutina' })
  @ZodResponse({ status: 201, type: WorkoutDto })
  start(@CurrentUserId() userId: string, @Body() body: StartWorkoutRequestDto): Promise<Workout> {
    return this.workouts.start(userId, body);
  }

  // Antes de `:id`, para que "active" no se lea como un id.
  @Get('active')
  @ApiOperation({ summary: 'El entreno en curso (404 NO_ACTIVE_WORKOUT si no hay)' })
  @ZodResponse({ status: 200, type: WorkoutDto })
  active(@CurrentUserId() userId: string): Promise<Workout> {
    return this.workouts.active(userId);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Un entreno con sus series' })
  @ZodResponse({ status: 200, type: WorkoutDto })
  get(@CurrentUserId() userId: string, @Param() params: IdParamsDto): Promise<Workout> {
    return this.workouts.get(userId, params.id);
  }

  @Get(':id/share')
  @ApiOperation({ summary: 'Un entreno mío terminado, para la tarjeta de historias' })
  @ZodResponse({ status: 200, type: WorkoutShareDto })
  share(@CurrentUserId() userId: string, @Param() params: IdParamsDto): Promise<WorkoutShare> {
    return this.workouts.share(userId, params.id);
  }

  @Put(':id/sets/:clientId')
  @ApiOperation({ summary: 'Crear o editar una serie (idempotente por clientId)' })
  @ZodResponse({ status: 200, type: WorkoutSetDto })
  upsertSet(
    @CurrentUserId() userId: string,
    @Param() params: SetParamsDto,
    @Body() body: UpsertSetRequestDto,
  ): Promise<WorkoutSet> {
    return this.workouts.upsertSet(userId, params.id, params.clientId, body);
  }

  @Delete(':id/sets/:clientId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Borrar una serie' })
  async deleteSet(@CurrentUserId() userId: string, @Param() params: SetParamsDto): Promise<void> {
    await this.workouts.deleteSet(userId, params.id, params.clientId);
  }

  @Post(':id/finish')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Terminar: récords, actividad del día y post, en una transacción' })
  @ZodResponse({ status: 200, type: FinishWorkoutResponseDto })
  finish(
    @CurrentUserId() userId: string,
    @Param() params: IdParamsDto,
    @Body() body: FinishWorkoutRequestDto,
  ): Promise<FinishWorkoutResponse> {
    return this.workouts.finish(userId, params.id, body);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Descartar el entreno en curso' })
  async discard(@CurrentUserId() userId: string, @Param() params: IdParamsDto): Promise<void> {
    await this.workouts.discard(userId, params.id);
  }
}

@ApiTags('workouts')
@ApiBearerAuth()
@Controller('users')
export class UserWorkoutsController {
  constructor(private readonly workouts: WorkoutsService) {}

  @Get(':id/workouts')
  @ApiOperation({ summary: 'Entrenos terminados de un usuario, paginados por cursor' })
  @ZodResponse({ status: 200, type: WorkoutListDto })
  list(@Param() params: IdParamsDto, @Query() query: PaginationQueryDto): Promise<WorkoutList> {
    return this.workouts.listForUser(params.id, query);
  }
}

@ApiTags('me')
@ApiBearerAuth()
@Controller('me')
export class MyRecordsController {
  constructor(private readonly records: RecordsService) {}

  @Get('records')
  @ApiOperation({ summary: 'Mis récords vigentes por ejercicio' })
  @ZodResponse({ status: 200, type: MyRecordsResponseDto })
  myRecords(@CurrentUserId() userId: string): Promise<MyRecordsResponse> {
    return this.records.myRecords(userId);
  }
}
