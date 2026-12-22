import { Module } from '@nestjs/common';
import { GymsModule } from '../gyms/gyms.module';
import { RecordsService } from './records.service';
import {
  MyRecordsController,
  UserWorkoutsController,
  WorkoutsController,
} from './workouts.controller';
import { WorkoutsService } from './workouts.service';

@Module({
  imports: [GymsModule],
  controllers: [WorkoutsController, UserWorkoutsController, MyRecordsController],
  providers: [WorkoutsService, RecordsService],
  exports: [RecordsService],
})
export class WorkoutsModule {}
