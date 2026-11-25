import { Injectable } from '@nestjs/common';
import {
  AuthenticationError,
  AuthenticationProvider,
  AuthenticationRegistry,
} from '@nestjs/authentication';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import type { ExecutionContext } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import type { AuthenticatedClinicUser, ClinicRole } from './authenticated-clinic-user.js';

const roles: readonly ClinicRole[] = ['RECEPCIONISTA', 'MEDICO', 'GERENCIA'];

@Injectable()
export class JwtAuthProvider extends AuthenticationProvider<AuthenticatedClinicUser> {
  constructor(
    private readonly jwt: JwtService,
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
    registry: AuthenticationRegistry,
  ) {
    super();
    registry.registerProvider(this);
  }

  async authenticate(context: ExecutionContext) {
    const authorization = this.header(context, 'authorization');
    if (authorization === undefined) return null;
    if (!authorization.startsWith('Bearer ')) {
      throw this.unauthorized('Se requiere un token de autenticación.');
    }

    let claims: Record<string, unknown>;
    try {
      claims = await this.jwt.verifyAsync<Record<string, unknown>>(authorization.slice(7), {
        secret: this.config.getOrThrow<string>('JWT_SECRET'),
        algorithms: ['HS256'],
      });
    } catch {
      throw this.unauthorized('El token es inválido o ha expirado.');
    }

    if (
      typeof claims.id !== 'string' ||
      typeof claims.email !== 'string' ||
      typeof claims.role !== 'string' ||
      !roles.includes(claims.role as ClinicRole)
    ) {
      throw this.unauthorized('El token es inválido o ha expirado.');
    }

    const user = await this.prisma.user.findUnique({
      where: { id: claims.id },
      select: { id: true, email: true, role: true, doctorId: true },
    });
    if (!user) throw this.unauthorized('El token es inválido o ha expirado.');

    return { user, session: claims };
  }

  challenge() {
    return 'Bearer realm="api"';
  }

  private unauthorized(message: string) {
    return new AuthenticationError(message, {
      code: 'AUTHENTICATION_ERROR',
      challenge: 'Bearer realm="api"',
    });
  }
}
