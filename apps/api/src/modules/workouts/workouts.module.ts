import { Module } from '@nestjs/common';
import { RecordsService } from './records.service';
import {
  MyRecordsController,
  UserWorkoutsController,
  WorkoutsController,
} from './workouts.controller';
import { WorkoutsService } from './workouts.service';

@Module({
  controllers: [WorkoutsController, UserWorkoutsController, MyRecordsController],
  providers: [WorkoutsService, RecordsService],
  exports: [RecordsService],
})
export class WorkoutsModule {}
