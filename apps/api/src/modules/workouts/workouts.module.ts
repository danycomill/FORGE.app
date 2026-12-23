import { Module } from '@nestjs/common';
import { GymsModule } from '../gyms/gyms.module';
import { StatsModule } from '../stats/stats.module';
import { RecordsService } from './records.service';
import {
  MyRecordsController,
  UserWorkoutsController,
  WorkoutsController,
} from './workouts.controller';
import { WorkoutsService } from './workouts.service';

@Module({
  imports: [GymsModule, StatsModule],
  controllers: [WorkoutsController, UserWorkoutsController, MyRecordsController],
  providers: [WorkoutsService, RecordsService],
  exports: [RecordsService],
})
export class WorkoutsModule {}
