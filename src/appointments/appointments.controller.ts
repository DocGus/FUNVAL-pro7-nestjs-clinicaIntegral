import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post, Query } from '@nestjs/common';
import { ApiBadRequestResponse, ApiBearerAuth, ApiBody, ApiConflictResponse, ApiCreatedResponse, ApiForbiddenResponse, ApiNotFoundResponse, ApiOkResponse, ApiOperation, ApiParam, ApiQuery, ApiTags, ApiUnauthorizedResponse } from '@nestjs/swagger';
import { Can } from '@nestjs/authorization';
import { CurrentUser } from '@nestjs/authentication';
import type { AuthenticatedClinicUser } from '../auth/authenticated-clinic-user.js';
import { ClinicAuthorizationPolicy } from '../common/clinic-authorization.policy.js';
import { AppointmentCreateDto, AppointmentIntervalQueryDto, AppointmentStatusDto } from './appointment.dto.js';
import { AppointmentsService } from './appointments.service.js';
import { ApiErrorResponseDto, AppointmentResponseDto } from '../common/api-response.dto.js';
import { ApiInternalErrorResponse } from '../common/openapi.decorators.js';

@ApiTags('Citas')
@ApiBearerAuth()
@Controller('appointments')
export class AppointmentsController {
  constructor(private readonly appointmentsService: AppointmentsService) {}

  @Post()
  @Can(ClinicAuthorizationPolicy, 'receptionist')
  @ApiOperation({ summary: 'Programar una cita', description: 'Acceso exclusivo para RECEPCIONISTA.' })
  @ApiBody({ type: AppointmentCreateDto })
  @ApiCreatedResponse({ description: 'Cita creada con estado PROGRAMADA.', type: AppointmentResponseDto })
  @ApiBadRequestResponse({ description: 'Datos inválidos o fecha pasada.', type: ApiErrorResponseDto })
  @ApiNotFoundResponse({ description: 'Paciente o médico inexistente.', type: ApiErrorResponseDto })
  @ApiConflictResponse({ description: 'El paciente o el médico ya tiene una cita en ese horario.', type: ApiErrorResponseDto })
  @ApiUnauthorizedResponse({ description: 'Autenticación requerida o token inválido.', type: ApiErrorResponseDto })
  @ApiForbiddenResponse({ description: 'El rol no permite programar citas.', type: ApiErrorResponseDto })
  @ApiInternalErrorResponse()
  create(@Body() body: AppointmentCreateDto) {
    return this.appointmentsService.create(body);
  }

  @Patch(':id/status')
  @Can(ClinicAuthorizationPolicy, 'receptionistOrDoctor')
  @ApiOperation({ summary: 'Cambiar el estado de una cita', description: 'RECEPCIONISTA puede cambiar cualquier cita; MEDICO solo una cita propia.' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiBody({ type: AppointmentStatusDto })
  @ApiOkResponse({ description: 'Cita actualizada.', type: AppointmentResponseDto })
  @ApiBadRequestResponse({ description: 'UUID o estado inválido.', type: ApiErrorResponseDto })
  @ApiNotFoundResponse({ description: 'Cita no encontrada.', type: ApiErrorResponseDto })
  @ApiConflictResponse({ description: 'La cita ya tiene estado terminal.', type: ApiErrorResponseDto })
  @ApiUnauthorizedResponse({ description: 'Autenticación requerida o token inválido.', type: ApiErrorResponseDto })
  @ApiForbiddenResponse({ description: 'El rol o relación médica no permite modificar esta cita.', type: ApiErrorResponseDto })
  @ApiInternalErrorResponse()
  changeStatus(
    @CurrentUser() user: AuthenticatedClinicUser,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() body: AppointmentStatusDto,
  ) {
    return this.appointmentsService.changeStatus(user, id, body);
  }
}

@ApiTags('Citas')
@ApiBearerAuth()
@Controller('doctors')
export class DoctorAppointmentsController {
  constructor(private readonly appointmentsService: AppointmentsService) {}

  @Get(':id/appointments')
  @Can(ClinicAuthorizationPolicy, 'doctor')
  @ApiOperation({ summary: 'Consultar la agenda propia por intervalo', description: 'Acceso exclusivo para MEDICO y limitado al ID del médico vinculado.' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiQuery({ name: 'from', required: true, type: String, format: 'date-time' })
  @ApiQuery({ name: 'to', required: true, type: String, format: 'date-time' })
  @ApiOkResponse({ description: 'Agenda del médico autenticado en el intervalo [from, to).', type: AppointmentResponseDto, isArray: true })
  @ApiBadRequestResponse({ description: 'ID o intervalo inválido.', type: ApiErrorResponseDto })
  @ApiNotFoundResponse({ description: 'Médico no encontrado.', type: ApiErrorResponseDto })
  @ApiUnauthorizedResponse({ description: 'Autenticación requerida.', type: ApiErrorResponseDto })
  @ApiForbiddenResponse({ description: 'El médico solo puede consultar su propia agenda.', type: ApiErrorResponseDto })
  @ApiInternalErrorResponse()
  agenda(
    @CurrentUser() user: AuthenticatedClinicUser,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Query() interval: AppointmentIntervalQueryDto,
  ) {
    return this.appointmentsService.getDoctorAgenda(user, id, interval);
  }
}
