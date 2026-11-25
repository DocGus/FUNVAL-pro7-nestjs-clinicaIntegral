import { Controller, Get } from '@nestjs/common';
import { Public } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AppService } from './app.service.js';

@ApiTags('Health')
@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  @Get()
  @Public()
  @Can.Anyone()
  @ApiOperation({ summary: 'Estado de la API' })
  @ApiOkResponse({ description: 'Respuesta de disponibilidad.' })
  getHello(): string {
    return this.appService.getHello();
  }

  @Get('health')
  @Public()
  @Can.Anyone()
  health() {
    return { status: 'ok' };
  }
}
