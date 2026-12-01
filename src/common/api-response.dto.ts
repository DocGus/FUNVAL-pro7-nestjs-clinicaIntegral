import { ApiProperty } from '@nestjs/swagger';

export class ApiErrorDetailDto {
  @ApiProperty({ example: 'AUTHENTICATION_ERROR' })
  code!: string;

  @ApiProperty({ example: 'Se requiere un token de autenticación.' })
  message!: string;
}

export class ApiErrorResponseDto {
  @ApiProperty({ type: ApiErrorDetailDto })
  error!: ApiErrorDetailDto;
}

export class UserResponseDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ format: 'email' })
  email!: string;

  @ApiProperty({ enum: ['RECEPCIONISTA', 'MEDICO', 'GERENCIA'] })
  role!: 'RECEPCIONISTA' | 'MEDICO' | 'GERENCIA';
}

export class LoginResponseDto {
  @ApiProperty({ description: 'JWT con vigencia de una hora.' })
  token!: string;
}

export class PatientResponseDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty()
  firstName!: string;

  @ApiProperty()
  lastName!: string;

  @ApiProperty({ format: 'email' })
  email!: string;

  @ApiProperty({ format: 'date', example: '1986-05-20' })
  birthDate!: string;
}

export class SpecialtyResponseDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty()
  name!: string;
}

export class PatientAppointmentDoctorDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty()
  firstName!: string;

  @ApiProperty()
  lastName!: string;

  @ApiProperty({ type: SpecialtyResponseDto })
  specialty!: SpecialtyResponseDto;
}

export class PatientAppointmentResponseDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ format: 'date-time' })
  scheduledAt!: string;

  @ApiProperty({ type: String, nullable: true, example: null })
  reason!: string | null;

  @ApiProperty({ enum: ['PROGRAMADA', 'COMPLETADA', 'CANCELADA'] })
  status!: 'PROGRAMADA' | 'COMPLETADA' | 'CANCELADA';

  @ApiProperty({ type: PatientAppointmentDoctorDto })
  doctor!: PatientAppointmentDoctorDto;
}

export class PatientDetailResponseDto extends PatientResponseDto {
  @ApiProperty({ type: [PatientAppointmentResponseDto] })
  appointments!: PatientAppointmentResponseDto[];
}

export class DoctorResponseDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty()
  firstName!: string;

  @ApiProperty()
  lastName!: string;

  @ApiProperty()
  professionalLicense!: string;

  @ApiProperty({ type: String, format: 'email', nullable: true, required: false })
  email?: string | null;

  @ApiProperty({ format: 'uuid' })
  specialtyId!: string;

  @ApiProperty({ type: SpecialtyResponseDto })
  specialty!: SpecialtyResponseDto;
}

export class DoctorPatientAppointmentResponseDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ format: 'date-time' })
  scheduledAt!: string;

  @ApiProperty({ type: String, nullable: true, example: null })
  reason!: string | null;

  @ApiProperty({ enum: ['PROGRAMADA', 'COMPLETADA', 'CANCELADA'] })
  status!: 'PROGRAMADA' | 'COMPLETADA' | 'CANCELADA';
}

export class DoctorPatientResponseDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty()
  firstName!: string;

  @ApiProperty()
  lastName!: string;

  @ApiProperty({ format: 'date' })
  birthDate!: string;

  @ApiProperty({ type: [DoctorPatientAppointmentResponseDto] })
  appointments!: DoctorPatientAppointmentResponseDto[];
}

export class AppointmentResponseDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ format: 'uuid' })
  patientId!: string;

  @ApiProperty({ format: 'uuid' })
  doctorId!: string;

  @ApiProperty({ format: 'date-time' })
  scheduledAt!: string;

  @ApiProperty({ type: String, nullable: true, example: null })
  reason!: string | null;

  @ApiProperty({ enum: ['PROGRAMADA', 'COMPLETADA', 'CANCELADA'] })
  status!: 'PROGRAMADA' | 'COMPLETADA' | 'CANCELADA';
}

export class AppointmentsBySpecialtyResponseDto {
  @ApiProperty({ format: 'uuid' })
  specialtyId!: string;

  @ApiProperty()
  name!: string;

  @ApiProperty({ type: Number, example: 12 })
  totalAppointments!: number;
}

export class DailyCutoffCountsDto {
  @ApiProperty({ type: Number, example: 8 })
  COMPLETADA!: number;

  @ApiProperty({ type: Number, example: 2 })
  CANCELADA!: number;
}

export class DailyCutoffResponseDto {
  @ApiProperty({ format: 'date', example: '2026-12-01' })
  date!: string;

  @ApiProperty({ type: DailyCutoffCountsDto })
  counts!: DailyCutoffCountsDto;
}
