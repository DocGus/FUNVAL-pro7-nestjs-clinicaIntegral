import { Controller, Get, Query } from '@nestjs/common';
import { ApiBadRequestResponse, ApiBearerAuth, ApiForbiddenResponse, ApiOkResponse, ApiOperation, ApiQuery, ApiTags, ApiUnauthorizedResponse } from '@nestjs/swagger';
import { Can } from '@nestjs/authorization';
import { ClinicAuthorizationPolicy } from '../common/clinic-authorization.policy.js';
import { ReportDateQueryDto } from './report-date-query.dto.js';
import { ReportsService } from './reports.service.js';
import { ApiErrorResponseDto, AppointmentsBySpecialtyResponseDto, DailyCutoffResponseDto } from '../common/api-response.dto.js';
import { ApiInternalErrorResponse } from '../common/openapi.decorators.js';

@ApiTags('Reportes')
@ApiBearerAuth()
@Controller('reports')
export class ReportsController {
  constructor(private readonly reportsService: ReportsService) {}

  @Get('appointments-by-specialty')
  @Can(ClinicAuthorizationPolicy, 'manager')
  @ApiOperation({ summary: 'Reporte histórico de citas por especialidad', description: 'Acceso exclusivo para GERENCIA.' })
  @ApiOkResponse({ description: 'Incluye especialidades con citas, ordenadas por total descendente.', type: AppointmentsBySpecialtyResponseDto, isArray: true })
  @ApiUnauthorizedResponse({ description: 'Autenticación requerida o token inválido.', type: ApiErrorResponseDto })
  @ApiForbiddenResponse({ description: 'El rol no permite consultar reportes.', type: ApiErrorResponseDto })
  @ApiInternalErrorResponse()
  appointmentsBySpecialty() {
    return this.reportsService.appointmentsBySpecialty();
  }

  @Get('daily-cutoff')
  @Can(ClinicAuthorizationPolicy, 'manager')
  @ApiOperation({ summary: 'Corte operativo diario UTC', description: 'Acceso exclusivo para GERENCIA.' })
  @ApiQuery({ name: 'date', required: true, format: 'date' })
  @ApiOkResponse({ description: 'Conteos de COMPLETADA y CANCELADA para el día UTC.', type: DailyCutoffResponseDto })
  @ApiBadRequestResponse({ description: 'Fecha inválida.', type: ApiErrorResponseDto })
  @ApiUnauthorizedResponse({ description: 'Autenticación requerida o token inválido.', type: ApiErrorResponseDto })
  @ApiForbiddenResponse({ description: 'El rol no permite consultar reportes.', type: ApiErrorResponseDto })
  @ApiInternalErrorResponse()
  dailyCutoff(@Query() query: ReportDateQueryDto) {
    return this.reportsService.dailyCutoff(query.date);
  }
}
