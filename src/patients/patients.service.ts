import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type { PatientCreateDto } from './patient-create.dto.js';
import { ApiException } from '../common/api-exception.js';

const dateOnly = (date: Date) => date.toISOString().slice(0, 10);

@Injectable()
export class PatientsService {
  constructor(private readonly prisma: PrismaService) {}

  async findIdById(id: string) {
    const patient = await this.prisma.patient.findUnique({
      where: { id },
      select: { id: true },
    });

    if (!patient) {
      throw new ApiException(
        404,
        'PATIENT_NOT_FOUND',
        'No se encontró el paciente.',
      );
    }

    return patient.id;
  }

  async findAll() {
    const patients = await this.prisma.patient.findMany({
      orderBy: { id: 'asc' },
      select: { id: true, firstName: true, lastName: true, email: true, birthDate: true },
    });
    return patients.map((patient) => ({
      ...patient,
      birthDate: dateOnly(patient.birthDate),
    }));
  }

  async findOne(id: string) {
    const patient = await this.prisma.patient.findUnique({
      where: { id },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        email: true,
        birthDate: true,
        appointments: {
          orderBy: { scheduledAt: 'desc' },
          select: {
            id: true,
            scheduledAt: true,
            reason: true,
            status: true,
            doctor: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                specialty: {
                  select: {
                    id: true,
                    name: true,
                  },
                },
              },
            },
          },
        },
      },
    });

    if (!patient) {
      throw new NotFoundException('Paciente no encontrado.');
    }

    return { ...patient, birthDate: dateOnly(patient.birthDate) };
  }

  async create(data: PatientCreateDto) {
    try {
      const patient = await this.prisma.patient.create({
        data: {
          firstName: data.firstName,
          lastName: data.lastName,
          email: data.email.trim().toLowerCase(),
          birthDate: new Date(`${data.birthDate}T00:00:00.000Z`),
          ...(data.phone === undefined ? {} : { phone: data.phone }),
        },
        select: { id: true, firstName: true, lastName: true, email: true, birthDate: true },
      });
      return { ...patient, birthDate: dateOnly(patient.birthDate) };
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ApiException(409, 'CONFLICT', 'Ya existe un paciente registrado con ese correo electrónico.');
      }

      throw error;
    }
  }
}