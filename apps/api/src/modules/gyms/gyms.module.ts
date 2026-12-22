import { Module } from '@nestjs/common';
import { GymsController, MyGymController } from './gyms.controller';
import { GymsService } from './gyms.service';

@Module({
  controllers: [GymsController, MyGymController],
  providers: [GymsService],
  exports: [GymsService],
})
export class GymsModule {}
