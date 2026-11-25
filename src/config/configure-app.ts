import { ValidationPipe, type INestApplication } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { ApiException } from '../common/api-exception.js';
import { ApiExceptionFilter } from '../common/api-exception.filter.js';

export function configureApp(app: INestApplication) {
  app.setGlobalPrefix('api');
  app.useGlobalPipes(
    new ValidationPipe({
      transform: true,
      whitelist: true,
      forbidNonWhitelisted: true,
      exceptionFactory: () => new ApiException(400, 'VALIDATION_ERROR', 'Los datos enviados no cumplen las validaciones requeridas.'),
    }),
  );
  app.useGlobalFilters(new ApiExceptionFilter());

  const swaggerConfig = new DocumentBuilder()
    .setTitle('Clínica Salud Integral API')
    .setDescription('API de pacientes, médicos, citas, usuarios y reportes.')
    .setVersion('1.0.0')
    .addBearerAuth()
    .build();
  const document = SwaggerModule.createDocument(app, swaggerConfig);
  SwaggerModule.setup('docs', app, document, { useGlobalPrefix: true });
  app.enableShutdownHooks();
}
