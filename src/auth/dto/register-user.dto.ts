import { Transform } from 'class-transformer';
import { IsIn, IsString, MinLength, Validate } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { IsClinicEmail } from '../../common/validation/clinic-validators.js';
import { IsDoctorIdValidForRole } from './valid-doctor-link.validator.js';

export class RegisterUserDto {
  @ApiProperty({ format: 'email' })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim().toLowerCase() : value))
  @IsClinicEmail()
  email!: string;

  @ApiProperty({ minLength: 8 })
  @IsString()
  @MinLength(8)
  password!: string;

  @ApiProperty({ enum: ['RECEPCIONISTA', 'MEDICO'] })
  @IsIn(['RECEPCIONISTA', 'MEDICO'])
  role!: 'RECEPCIONISTA' | 'MEDICO';

  @ApiProperty({ required: false, format: 'uuid', description: 'Obligatorio solo cuando role es MEDICO.' })
  @Validate(IsDoctorIdValidForRole)
  doctorId?: string;
}
