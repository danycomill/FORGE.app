import { Module } from '@nestjs/common';
import { RoutinesController, UserRoutinesController } from './routines.controller';
import { RoutinesService } from './routines.service';

@Module({
  controllers: [RoutinesController, UserRoutinesController],
  providers: [RoutinesService],
})
export class RoutinesModule {}
