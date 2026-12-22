import { Body, Controller, Get, Post, Put, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import {
  createGymRequestSchema,
  gymSchema,
  gymsQuerySchema,
  gymsResponseSchema,
  myGymResponseSchema,
  setMyGymRequestSchema,
  type Gym,
  type GymsResponse,
  type MyGymResponse,
} from '@forge/shared';
import { createZodDto, ZodResponse } from 'nestjs-zod';
import { CurrentUserId } from '../auth/current-user.decorator';
import { GymsService } from './gyms.service';

class GymsQueryDto extends createZodDto(gymsQuerySchema) {}
class CreateGymRequestDto extends createZodDto(createGymRequestSchema) {}
class SetMyGymRequestDto extends createZodDto(setMyGymRequestSchema) {}
class GymDto extends createZodDto(gymSchema) {}
class GymsResponseDto extends createZodDto(gymsResponseSchema) {}
class MyGymResponseDto extends createZodDto(myGymResponseSchema) {}

@ApiTags('gyms')
@ApiBearerAuth()
@Controller('gyms')
export class GymsController {
  constructor(private readonly gyms: GymsService) {}

  @Get()
  @ApiOperation({ summary: 'Buscar gyms por nombre, dirección o ciudad, y por cercanía' })
  @ApiQuery({ name: 'near', required: false, type: String, example: '-34.59,-58.42' })
  @ZodResponse({ status: 200, type: GymsResponseDto })
  search(@Query() query: GymsQueryDto): Promise<GymsResponse> {
    return this.gyms.search(query);
  }

  @Post()
  @ApiOperation({ summary: 'Crear un gym (409 GYM_ALREADY_EXISTS si ya está cargado)' })
  @ZodResponse({ status: 201, type: GymDto })
  create(@CurrentUserId() userId: string, @Body() body: CreateGymRequestDto): Promise<Gym> {
    return this.gyms.create(userId, body);
  }
}

@ApiTags('me')
@ApiBearerAuth()
@Controller('me')
export class MyGymController {
  constructor(private readonly gyms: GymsService) {}

  @Put('gym')
  @ApiOperation({ summary: 'Elegir mi gym, o quedar sin gym con null' })
  @ZodResponse({ status: 200, type: MyGymResponseDto })
  setMine(
    @CurrentUserId() userId: string,
    @Body() body: SetMyGymRequestDto,
  ): Promise<MyGymResponse> {
    return this.gyms.setMine(userId, body.gymId);
  }
}
