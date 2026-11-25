import { ApiProperty } from '@nestjs/swagger';
import { IsClinicDate } from '../common/validation/clinic-validators.js';

export class ReportDateQueryDto {
  @ApiProperty({ format: 'date', example: '2026-12-01' })
  @IsClinicDate()
  date!: string;
}
