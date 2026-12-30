import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  createRunRequestSchema,
  createRunResponseSchema,
  gymWarSchema,
  myTerritorySchema,
  paginationQuerySchema,
  runLeagueBoardSchema,
  runListSchema,
  territoryMapQuerySchema,
  territoryMapSchema,
  territoryWorldQuerySchema,
  territoryWorldSchema,
  type CreateRunResponse,
  type GymWar,
  type MyTerritory,
  type RunLeagueBoard,
  type RunList,
  type TerritoryMap,
  type TerritoryWorld,
} from '@forge/shared';
import { createZodDto, ZodResponse } from 'nestjs-zod';
import { CurrentUserId } from '../auth/current-user.decorator';
import { TerritoryService } from './territory.service';

class CreateRunDto extends createZodDto(createRunRequestSchema) {}
class CreateRunResponseDto extends createZodDto(createRunResponseSchema) {}
class RunsQueryDto extends createZodDto(paginationQuerySchema) {}
class RunListDto extends createZodDto(runListSchema) {}
class TerritoryMapQueryDto extends createZodDto(territoryMapQuerySchema) {}
class TerritoryMapDto extends createZodDto(territoryMapSchema) {}
class TerritoryWorldQueryDto extends createZodDto(territoryWorldQuerySchema) {}
class TerritoryWorldDto extends createZodDto(territoryWorldSchema) {}
class MyTerritoryDto extends createZodDto(myTerritorySchema) {}
class RunLeagueBoardDto extends createZodDto(runLeagueBoardSchema) {}
class GymWarDto extends createZodDto(gymWarSchema) {}

@ApiTags('territory')
@ApiBearerAuth()
@Controller()
export class TerritoryController {
  constructor(private readonly territory: TerritoryService) {}

  @Post('runs')
  @ApiOperation({ summary: 'Guardar una carrera terminada (idempotente). Sin el recorrido' })
  @ZodResponse({ status: 201, type: CreateRunResponseDto })
  create(@CurrentUserId() userId: string, @Body() body: CreateRunDto): Promise<CreateRunResponse> {
    return this.territory.create(userId, body);
  }

  @Get('runs')
  @ApiOperation({ summary: 'Mis carreras, paginadas por cursor' })
  @ZodResponse({ status: 200, type: RunListDto })
  runs(@CurrentUserId() userId: string, @Query() query: RunsQueryDto): Promise<RunList> {
    return this.territory.runs(userId, query);
  }

  @Get('territory/map')
  @ApiOperation({ summary: 'Los territorios de una parte del mapa, con sus dueños' })
  @ZodResponse({ status: 200, type: TerritoryMapDto })
  map(@Query() query: TerritoryMapQueryDto): Promise<TerritoryMap> {
    return this.territory.map(query);
  }

  @Get('territory/world')
  @ApiOperation({ summary: 'Lo conquistado en el mundo, de lejos: dónde, cuánto y quién manda' })
  @ZodResponse({ status: 200, type: TerritoryWorldDto })
  world(@Query() query: TerritoryWorldQueryDto): Promise<TerritoryWorld> {
    return this.territory.world(query);
  }

  @Get('territory/me')
  @ApiOperation({ summary: 'Mis zonas, mi semana y mi liga' })
  @ZodResponse({ status: 200, type: MyTerritoryDto })
  mine(@CurrentUserId() userId: string): Promise<MyTerritory> {
    return this.territory.mine(userId);
  }

  @Get('territory/league')
  @ApiOperation({ summary: 'Los kilómetros de la semana en mi liga' })
  @ZodResponse({ status: 200, type: RunLeagueBoardDto })
  league(@CurrentUserId() userId: string): Promise<RunLeagueBoard> {
    return this.territory.league(userId);
  }

  @Get('territory/gyms')
  @ApiOperation({ summary: 'La guerra de gyms de mi ciudad' })
  @ZodResponse({ status: 200, type: GymWarDto })
  gymWar(@CurrentUserId() userId: string): Promise<GymWar> {
    return this.territory.gymWar(userId);
  }

  @Delete('territory/me')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Borrar todas mis carreras y zonas' })
  async erase(@CurrentUserId() userId: string): Promise<void> {
    await this.territory.erase(userId);
  }
}
