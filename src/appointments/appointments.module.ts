import { Module } from '@nestjs/common';
import { AppointmentsController, DoctorAppointmentsController } from './appointments.controller.js';
import { AppointmentsService } from './appointments.service.js';

@Module({ controllers: [AppointmentsController, DoctorAppointmentsController], providers: [AppointmentsService] })
export class AppointmentsModule {}
