import { ApiInternalServerErrorResponse } from '@nestjs/swagger';
import { ApiErrorResponseDto } from './api-response.dto.js';

export function ApiInternalErrorResponse() {
  return ApiInternalServerErrorResponse({
    description: 'Error interno del servidor.',
    type: ApiErrorResponseDto,
  });
}
