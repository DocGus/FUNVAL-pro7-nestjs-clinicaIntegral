import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Prisma } from '../generated/prisma/client.js';
import type { Response } from 'express';
import { AuthenticationError } from '@nestjs/authentication';
import { AuthorizationError } from '@nestjs/authorization';
import { ApiException } from './api-exception.js';

@Catch()
export class ApiExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(ApiExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost) {
    const response = host.switchToHttp().getResponse<Response>();
    const { status, code, message } = this.toApiError(exception);

    if (status >= HttpStatus.INTERNAL_SERVER_ERROR) {
      this.logger.error('Unhandled API error');
    }

    response.status(status).json({ error: { code, message } });
  }

  private toApiError(exception: unknown) {
    if (exception instanceof ApiException) {
      return {
        status: exception.getStatus(),
        code: exception.code,
        message: exception.message,
      };
    }

    if (exception instanceof AuthenticationError) {
      return {
        status: exception.status,
        code: exception.code ?? 'AUTHENTICATION_ERROR',
        message: exception.message,
      };
    }

    if (exception instanceof AuthorizationError) {
      return {
        status: exception.status,
        code: exception.reason === 'unauthenticated' ? 'AUTHENTICATION_ERROR' : 'FORBIDDEN',
        message: exception.message,
      };
    }

    if (exception instanceof Prisma.PrismaClientKnownRequestError) {
      if (exception.code === 'P2002') {
        return { status: HttpStatus.CONFLICT, code: 'CONFLICT', message: 'El registro ya existe.' };
      }
      if (exception.code === 'P2025') {
        return { status: HttpStatus.NOT_FOUND, code: 'NOT_FOUND', message: 'No se encontró el recurso solicitado.' };
      }
    }

    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const payload = exception.getResponse();
      const message = this.getMessage(payload, exception.message);
      return { status, code: this.codeForStatus(status), message };
    }

    return {
      status: HttpStatus.INTERNAL_SERVER_ERROR,
      code: 'INTERNAL_ERROR',
      message: 'Error interno del servidor.',
    };
  }

  private getMessage(payload: string | object, fallback: string) {
    if (typeof payload === 'string') return payload;
    if ('message' in payload && typeof payload.message === 'string') return payload.message;
    if ('message' in payload && Array.isArray(payload.message)) {
      return payload.message.join('; ');
    }
    return fallback;
  }

  private codeForStatus(status: number) {
    switch (status) {
      case HttpStatus.BAD_REQUEST: return 'VALIDATION_ERROR';
      case HttpStatus.UNAUTHORIZED: return 'AUTHENTICATION_ERROR';
      case HttpStatus.FORBIDDEN: return 'FORBIDDEN';
      case HttpStatus.NOT_FOUND: return 'NOT_FOUND';
      case HttpStatus.CONFLICT: return 'CONFLICT';
      default: return status >= 500 ? 'INTERNAL_ERROR' : 'REQUEST_ERROR';
    }
  }
}
