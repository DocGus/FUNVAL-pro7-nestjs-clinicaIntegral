import { Controller, Get, Param, ParseUUIDPipe, Query } from '@nestjs/common';
import { ApiBadRequestResponse, ApiBearerAuth, ApiForbiddenResponse, ApiNotFoundResponse, ApiOkResponse, ApiOperation, ApiQuery, ApiTags, ApiUnauthorizedResponse } from '@nestjs/swagger';
import { Can } from '@nestjs/authorization';
import { CurrentUser } from '@nestjs/authentication';
import { ClinicAuthorizationPolicy } from '../common/clinic-authorization.policy.js';
import type { AuthenticatedClinicUser } from '../auth/authenticated-clinic-user.js';
import { DoctorsService } from './doctors.service.js';
import { ApiErrorResponseDto, DoctorPatientResponseDto, DoctorResponseDto } from '../common/api-response.dto.js';
import { ApiInternalErrorResponse } from '../common/openapi.decorators.js';

@ApiTags('Médicos')
@ApiBearerAuth()
@Controller('doctors')
export class DoctorsController {
  constructor(private readonly doctorsService: DoctorsService) {}

  @Get()
  @Can(ClinicAuthorizationPolicy, 'receptionist')
  @ApiOperation({ summary: 'Consultar el directorio médico', description: 'Acceso exclusivo para RECEPCIONISTA.' })
  @ApiQuery({ name: 'specialtyId', required: false, format: 'uuid' })
  @ApiOkResponse({ description: 'Médicos ordenados por apellido, nombre e ID, con especialidad.', type: DoctorResponseDto, isArray: true })
  @ApiBadRequestResponse({ description: 'Filtro de especialidad inválido.', type: ApiErrorResponseDto })
  @ApiUnauthorizedResponse({ description: 'Autenticación requerida o token inválido.', type: ApiErrorResponseDto })
  @ApiForbiddenResponse({ description: 'El rol no permite consultar el directorio.', type: ApiErrorResponseDto })
  @ApiInternalErrorResponse()
  findAll(@Query('specialtyId', new ParseUUIDPipe({ optional: true })) specialtyId?: string) {
    return this.doctorsService.findAll(specialtyId);
  }

  @Get('me/patients/:patientId')
  @Can(ClinicAuthorizationPolicy, 'doctor')
  @ApiOperation({ summary: 'Consultar datos básicos e historial compartido de un paciente', description: 'Acceso exclusivo para MEDICO; limita datos y citas a la relación asistencial propia.' })
  @ApiOkResponse({ description: 'Solo muestra datos básicos y citas con el médico autenticado.', type: DoctorPatientResponseDto })
  @ApiBadRequestResponse({ description: 'UUID de paciente inválido.', type: ApiErrorResponseDto })
  @ApiNotFoundResponse({ description: 'Paciente o relación asistencial no encontrada.', type: ApiErrorResponseDto })
  @ApiUnauthorizedResponse({ description: 'Autenticación requerida o token inválido.', type: ApiErrorResponseDto })
  @ApiForbiddenResponse({ description: 'La cuenta no tiene acceso a esta relación asistencial.', type: ApiErrorResponseDto })
  @ApiInternalErrorResponse()
  getSharedPatient(
    @CurrentUser() user: AuthenticatedClinicUser,
    @Param('patientId', new ParseUUIDPipe()) patientId: string,
  ) {
    return this.doctorsService.getSharedPatient(user, patientId);
  }
}
