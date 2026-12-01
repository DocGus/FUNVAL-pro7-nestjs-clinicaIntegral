import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsString, IsUUID, ValidateIf } from 'class-validator';
import { IsClinicDateTime, IsDateInterval } from '../common/validation/clinic-validators.js';

export class AppointmentCreateDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  patientId!: string;

  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  doctorId!: string;

  @ApiProperty({ format: 'date-time', example: '2026-12-01T10:00:00.000Z' })
  @IsClinicDateTime()
  scheduledAt!: string;

  @ApiPropertyOptional({ example: 'Consulta' })
  @ValidateIf((_object, value) => value !== undefined)
  @IsString()
  reason?: string;
}

export class AppointmentStatusDto {
  @ApiProperty({ enum: ['COMPLETADA', 'CANCELADA'] })
  @IsIn(['COMPLETADA', 'CANCELADA'])
  status!: 'COMPLETADA' | 'CANCELADA';
}

export class AppointmentIntervalQueryDto {
  @ApiProperty({ format: 'date-time', description: 'Inicio inclusivo, ISO 8601 con zona horaria.' })
  @IsClinicDateTime()
  from!: string;

  @ApiProperty({ format: 'date-time', description: 'Fin exclusivo, ISO 8601 con zona horaria.' })
  @IsClinicDateTime()
  @IsDateInterval()
  to!: string;
}
