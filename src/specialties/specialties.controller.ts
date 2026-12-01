import { Controller, Get } from '@nestjs/common';
import { ApiBearerAuth, ApiForbiddenResponse, ApiOkResponse, ApiOperation, ApiTags, ApiUnauthorizedResponse } from '@nestjs/swagger';
import { Can } from '@nestjs/authorization';
import { ClinicAuthorizationPolicy } from '../common/clinic-authorization.policy.js';
import { SpecialtiesService } from './specialties.service.js';
import { ApiErrorResponseDto, SpecialtyResponseDto } from '../common/api-response.dto.js';
import { ApiInternalErrorResponse } from '../common/openapi.decorators.js';

@ApiTags('Especialidades')
@ApiBearerAuth()
@Controller('specialties')
export class SpecialtiesController {
  constructor(private readonly specialtiesService: SpecialtiesService) {}

  @Get()
  @Can(ClinicAuthorizationPolicy, 'receptionist')
  @ApiOperation({ summary: 'Consultar el catálogo de especialidades', description: 'Acceso exclusivo para RECEPCIONISTA.' })
  @ApiOkResponse({ description: 'Especialidades ordenadas por nombre.', type: SpecialtyResponseDto, isArray: true })
  @ApiUnauthorizedResponse({ description: 'Autenticación requerida o token inválido.', type: ApiErrorResponseDto })
  @ApiForbiddenResponse({ description: 'El rol no permite consultar especialidades.', type: ApiErrorResponseDto })
  @ApiInternalErrorResponse()
  findAll() {
    return this.specialtiesService.findAll();
  }
}
