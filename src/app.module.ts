
import { Module } from '@nestjs/common';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { PrismaModule } from './prisma/prisma.module.js';
import { PatientsModule } from './patients/patients.module.js';
import { DoctorsModule } from './doctors/doctors.module.js';
import { ConfigModule } from '@nestjs/config';
import { AuthenticationModule } from '@nestjs/authentication';
import { AuthorizationModule } from '@nestjs/authorization';
import Joi from 'joi';
import { AuthModule } from './auth/auth.module.js';
import { SpecialtiesModule } from './specialties/specialties.module.js';
import { AppointmentsModule } from './appointments/appointments.module.js';
import { ReportsModule } from './reports/reports.module.js';
import { CommonModule } from './common/common.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      validationSchema: Joi.object({
        DATABASE_URL: Joi.string().required(),
        JWT_SECRET: Joi.string().min(10).required(),
        PORT: Joi.number().default(3000),
        NODE_ENV: Joi.string()
          .valid('development', 'test', 'production')
          .default('development'),
      }),
    }),
    AuthenticationModule.forRoot(),
    AuthorizationModule.forRoot(),
    PrismaModule,
    CommonModule,
    AuthModule,
    PatientsModule,
    DoctorsModule,
    SpecialtiesModule,
    AppointmentsModule,
    ReportsModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
