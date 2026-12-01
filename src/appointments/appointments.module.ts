import { Module } from '@nestjs/common';
import { AppointmentsController, DoctorAppointmentsController } from './appointments.controller.js';
import { AppointmentsService } from './appointments.service.js';
import { PatientsModule } from '../patients/patients.module.js';

@Module({
  imports: [PatientsModule],
  controllers: [AppointmentsController, DoctorAppointmentsController],
  providers: [AppointmentsService],
})
export class AppointmentsModule {}