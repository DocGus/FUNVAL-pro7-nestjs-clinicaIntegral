
import { Injectable } from '@nestjs/common';
import { ApiException } from '../common/api-exception.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type { AuthenticatedClinicUser } from '../auth/authenticated-clinic-user.js';

@Injectable()
export class DoctorsService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(specialtyId?: string) {
    return this.prisma.doctor.findMany({
      ...(specialtyId ? { where: { specialtyId } } : {}),
      include: {
        specialty: true,
      },
      orderBy: [{ lastName: 'asc' }, { firstName: 'asc' }, { id: 'asc' }],
    });
  }

  async getSharedPatient(user: AuthenticatedClinicUser, patientId: string) {
    if (!user.doctorId) {
      throw new ApiException(403, 'FORBIDDEN', 'La cuenta no está vinculada a un médico.');
    }

    const patient = await this.prisma.patient.findFirst({
      where: {
        id: patientId,
        appointments: { some: { doctorId: user.doctorId } },
      },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        birthDate: true,
        appointments: {
          where: { doctorId: user.doctorId },
          orderBy: { scheduledAt: 'desc' },
          select: { id: true, scheduledAt: true, reason: true, status: true },
        },
      },
    });

    if (!patient) {
      throw new ApiException(404, 'NOT_FOUND', 'Paciente o relación asistencial no encontrada.');
    }

    return { ...patient, birthDate: patient.birthDate.toISOString().slice(0, 10) };
  }
}

