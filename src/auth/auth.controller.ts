import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBadRequestResponse, ApiBearerAuth, ApiBody, ApiConflictResponse, ApiCreatedResponse, ApiForbiddenResponse, ApiOkResponse, ApiOperation, ApiTags, ApiUnauthorizedResponse } from '@nestjs/swagger';
import { Can } from '@nestjs/authorization';
import { Public } from '@nestjs/authentication';
import { ClinicAuthorizationPolicy } from '../common/clinic-authorization.policy.js';
import { LoginDto } from './dto/login.dto.js';
import { RegisterUserDto } from './dto/register-user.dto.js';
import { AuthService } from './auth.service.js';
import { ApiErrorResponseDto, LoginResponseDto, UserResponseDto } from '../common/api-response.dto.js';
import { ApiInternalErrorResponse } from '../common/openapi.decorators.js';

@ApiTags('Autenticación')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('login')
  @HttpCode(200)
  @Public()
  @Can.Anyone()
  @ApiOperation({ summary: 'Iniciar sesión' })
  @ApiBody({ type: LoginDto })
  @ApiOkResponse({ description: 'JWT con vigencia de una hora.', type: LoginResponseDto })
  @ApiBadRequestResponse({ description: 'Credenciales mal formadas.', type: ApiErrorResponseDto })
  @ApiUnauthorizedResponse({ description: 'Credenciales incorrectas.', type: ApiErrorResponseDto })
  @ApiInternalErrorResponse()
  login(@Body() input: LoginDto) {
    return this.authService.login(input);
  }

  @Post('register')
  @ApiBearerAuth()
  @Can(ClinicAuthorizationPolicy, 'manager')
  @ApiOperation({ summary: 'Crear una cuenta de RECEPCIONISTA o MEDICO', description: 'Acceso exclusivo para GERENCIA. Las cuentas MEDICO se vinculan a un médico existente.' })
  @ApiBody({ type: RegisterUserDto })
  @ApiCreatedResponse({ description: 'Cuenta creada sin exponer el hash.', type: UserResponseDto })
  @ApiBadRequestResponse({ description: 'Registro inválido.', type: ApiErrorResponseDto })
  @ApiConflictResponse({ description: 'Correo duplicado o médico ya vinculado a una cuenta.', type: ApiErrorResponseDto })
  @ApiUnauthorizedResponse({ description: 'Autenticación requerida.', type: ApiErrorResponseDto })
  @ApiForbiddenResponse({ description: 'Solo GERENCIA puede registrar usuarios.', type: ApiErrorResponseDto })
  @ApiInternalErrorResponse()
  register(@Body() input: RegisterUserDto) {
    return this.authService.register(input);
  }
}
