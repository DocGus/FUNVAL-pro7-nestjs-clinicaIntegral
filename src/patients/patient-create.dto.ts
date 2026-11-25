import { Transform } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, MinLength, ValidateIf } from 'class-validator';
import { IsClinicDate, IsClinicEmail, IsNotFutureDate } from '../common/validation/clinic-validators.js';

export class PatientCreateDto {
  @ApiProperty({ example: 'Ana' })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @MinLength(1)
  firstName!: string;

  @ApiProperty({ example: 'Pérez' })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @MinLength(1)
  lastName!: string;

  @ApiProperty({ example: 'ana@example.test', format: 'email' })
  @IsClinicEmail()
  email!: string;

  @ApiProperty({ example: '1986-05-20', format: 'date' })
  @IsClinicDate()
  @IsNotFutureDate()
  birthDate!: string;

  @ApiPropertyOptional({ example: '+52 555 555 5555' })
  @ValidateIf((_object, value) => value !== undefined)
  @IsString()
  phone?: string;
}
