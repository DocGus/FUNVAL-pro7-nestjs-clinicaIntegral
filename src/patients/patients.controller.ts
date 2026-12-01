
import { Body, Controller, Get, Param, ParseUUIDPipe, Post } from '@nestjs/common';
import { ApiBadRequestResponse, ApiBearerAuth, ApiBody, ApiConflictResponse, ApiCreatedResponse, ApiForbiddenResponse, ApiNotFoundResponse, ApiOkResponse, ApiOperation, ApiParam, ApiTags, ApiUnauthorizedResponse } from '@nestjs/swagger';
import { Can } from '@nestjs/authorization';
import { ClinicAuthorizationPolicy } from '../common/clinic-authorization.policy.js';
import { PatientCreateDto } from './patient-create.dto.js';
import { PatientsService } from './patients.service.js';
import { ApiErrorResponseDto, PatientDetailResponseDto, PatientResponseDto } from '../common/api-response.dto.js';
import { ApiInternalErrorResponse } from '../common/openapi.decorators.js';

@ApiTags('Pacientes')
@ApiBearerAuth()
@Controller('patients')
export class PatientsController {
  constructor(private readonly patientsService: PatientsService) {}

  @Get()
  @Can(ClinicAuthorizationPolicy, 'receptionist')
  @ApiOperation({ summary: 'Listar pacientes', description: 'Acceso exclusivo para RECEPCIONISTA.' })
  @ApiOkResponse({ description: 'Lista ordenada por ID ascendente.', type: PatientResponseDto, isArray: true })
  @ApiUnauthorizedResponse({ description: 'Autenticación requerida o token inválido.', type: ApiErrorResponseDto })
  @ApiForbiddenResponse({ description: 'El rol no permite listar pacientes.', type: ApiErrorResponseDto })
  @ApiInternalErrorResponse()
  findAll() {
    return this.patientsService.findAll();
  }

  @Get(':id')
  @Can(ClinicAuthorizationPolicy, 'receptionist')
  @ApiOperation({ summary: 'Consultar un paciente y su historial de citas', description: 'Acceso exclusivo para RECEPCIONISTA.' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiOkResponse({ description: 'Paciente y citas descendentes con médico y especialidad.', type: PatientDetailResponseDto })
  @ApiBadRequestResponse({ description: 'UUID inválido.', type: ApiErrorResponseDto })
  @ApiNotFoundResponse({ description: 'Paciente no encontrado.', type: ApiErrorResponseDto })
  @ApiUnauthorizedResponse({ description: 'Autenticación requerida o token inválido.', type: ApiErrorResponseDto })
  @ApiForbiddenResponse({ description: 'El rol no permite consultar pacientes.', type: ApiErrorResponseDto })
  @ApiInternalErrorResponse()
  findOne(@Param('id', new ParseUUIDPipe()) id: string) {
    return this.patientsService.findOne(id);
  }

  @Post()
  @Can(ClinicAuthorizationPolicy, 'receptionist')
  @ApiOperation({ summary: 'Registrar un paciente', description: 'Acceso exclusivo para RECEPCIONISTA.' })
  @ApiBody({ type: PatientCreateDto })
  @ApiCreatedResponse({ description: 'Paciente registrado.', type: PatientResponseDto })
  @ApiBadRequestResponse({ description: 'Datos inválidos.', type: ApiErrorResponseDto })
  @ApiConflictResponse({ description: 'Ya existe un paciente con ese correo.', type: ApiErrorResponseDto })
  @ApiUnauthorizedResponse({ description: 'Autenticación requerida o token inválido.', type: ApiErrorResponseDto })
  @ApiForbiddenResponse({ description: 'El rol no permite registrar pacientes.', type: ApiErrorResponseDto })
  @ApiInternalErrorResponse()
  create(@Body() body: PatientCreateDto) {
    return this.patientsService.create(body);
  }
}
