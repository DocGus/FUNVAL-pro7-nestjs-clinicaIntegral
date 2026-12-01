import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import bcrypt from 'bcryptjs';
import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { ApiException } from '../common/api-exception.js';
import type { LoginDto } from './dto/login.dto.js';
import type { RegisterUserDto } from './dto/register-user.dto.js';

const dummyPasswordHash = bcrypt.hashSync('not-a-real-clinic-account-password', 10);

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
  ) {}

  async login(data: LoginDto) {
    const email = data.email.trim().toLowerCase();
    const user = await this.prisma.user.findUnique({ where: { email } });
    const matches = await bcrypt.compare(data.password, user?.passwordHash ?? dummyPasswordHash);

    if (!user || !matches) {
      throw new ApiException(401, 'AUTHENTICATION_ERROR', 'Correo electrónico o contraseña incorrectos.');
    }

    const token = await this.jwt.signAsync(
      { id: user.id, email: user.email, role: user.role },
      {
        secret: this.config.getOrThrow<string>('JWT_SECRET'),
        algorithm: 'HS256',
        expiresIn: '1h',
      },
    );
    return { token };
  }

  async register(data: RegisterUserDto) {
    const email = data.email.trim().toLowerCase();
    const passwordHash = await bcrypt.hash(data.password, 10);

    try {
      return await this.prisma.$transaction(async (tx) => {
        if (data.role === 'MEDICO') {
          const doctor = await tx.doctor.findUnique({
            where: { id: data.doctorId },
            select: { id: true },
          });
          if (!doctor) {
            throw new ApiException(404, 'NOT_FOUND', 'No existe un médico con el identificador proporcionado.');
          }

          const linkedUser = await tx.user.findUnique({
            where: { doctorId: data.doctorId },
            select: { id: true },
          });
          if (linkedUser) {
            throw new ApiException(409, 'CONFLICT', 'El médico ya tiene una cuenta vinculada.');
          }
        }

        return tx.user.create({
          data:
            data.role === 'MEDICO'
              ? { email, passwordHash, role: data.role, doctorId: data.doctorId }
              : { email, passwordHash, role: data.role },
          select: { id: true, email: true, role: true },
        });
      });
    } catch (error) {
      if (error instanceof ApiException) throw error;
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        const target = error.meta?.target;
        const targetText = Array.isArray(target) ? target.join(',') : typeof target === 'string' ? target : '';
        const message = targetText.toLowerCase().includes('doctor')
          ? 'El médico ya tiene una cuenta vinculada.'
          : 'Ya existe una cuenta con ese correo electrónico.';
        throw new ApiException(409, 'CONFLICT', message);
      }
      throw error;
    }
  }
}
