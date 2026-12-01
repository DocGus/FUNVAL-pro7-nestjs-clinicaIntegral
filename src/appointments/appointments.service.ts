import { Injectable } from '@nestjs/common';
import { Prisma } from '../generated/prisma/client.js';
import { ApiException } from '../common/api-exception.js';
import type { AuthenticatedClinicUser } from '../auth/authenticated-clinic-user.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type {
  AppointmentCreateDto,
  AppointmentIntervalQueryDto,
  AppointmentStatusDto,
} from './appointment.dto.js';
import { PatientsService } from '../patients/patients.service.js';

@Injectable()
export class AppointmentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly patientsService: PatientsService,
  ) {}

  async create(input: AppointmentCreateDto) {
    const scheduledAt = new Date(input.scheduledAt);

    if (scheduledAt <= new Date()) {
      throw new ApiException(
        400,
        'INVALID_APPOINTMENT_DATE',
        'La cita debe programarse para una fecha futura.',
      );
    }

    // Verificamos al paciente a través del módulo Patients
    const patientId = await this.patientsService.findIdById(input.patientId);

    try {
      return await this.prisma.$transaction(
        async (tx) => {
          const doctor = await tx.doctor.findUnique({
            where: { id: input.doctorId },
            select: { id: true },
          });

          if (!doctor) {
            throw new ApiException(
              404,
              'DOCTOR_NOT_FOUND',
              'No se encontró el médico.',
            );
          }

          const conflict = await tx.appointment.findFirst({
            where: {
              scheduledAt,
              OR: [{ patientId }, { doctorId: input.doctorId }],
            },
            select: { id: true },
          });

          if (conflict) {
            throw new ApiException(
              409,
              'APPOINTMENT_CONFLICT',
              'El paciente o el médico ya tiene una cita en ese horario.',
            );
          }

          return tx.appointment.create({
            data: {
              patientId,
              doctorId: input.doctorId,
              scheduledAt,
              ...(input.reason !== undefined ? { reason: input.reason } : {}),
            },
            select: {
              id: true,
              patientId: true,
              doctorId: true,
              scheduledAt: true,
              reason: true,
              status: true,
            },
          });
        },
        { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
      );
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2034'
      ) {
        throw new ApiException(
          409,
          'APPOINTMENT_CONFLICT',
          'El paciente o el médico ya tiene una cita en ese horario.',
        );
      }

      throw error;
    }
  }

  async getDoctorAgenda(
    user: AuthenticatedClinicUser,
    doctorId: string,
    interval: AppointmentIntervalQueryDto,
  ) {
    const doctor = await this.prisma.doctor.findUnique({
      where: { id: doctorId },
      select: { id: true },
    });

    if (!doctor) {
      throw new ApiException(404, 'DOCTOR_NOT_FOUND', 'No se encontró el médico.');
    }

    if (!user.doctorId || user.doctorId !== doctorId) {
      throw new ApiException(
        403,
        'FORBIDDEN',
        'No tienes permiso para consultar esta agenda.',
      );
    }

    return this.prisma.appointment.findMany({
      where: {
        doctorId,
        scheduledAt: { gte: new Date(interval.from), lt: new Date(interval.to) },
      },
      select: {
        id: true,
        patientId: true,
        doctorId: true,
        scheduledAt: true,
        reason: true,
        status: true,
      },
      orderBy: { scheduledAt: 'asc' },
    });
  }

  async changeStatus(
    user: AuthenticatedClinicUser,
    appointmentId: string,
    input: AppointmentStatusDto,
  ) {
    const appointment = await this.prisma.appointment.findUnique({
      where: { id: appointmentId },
    });

    if (!appointment) {
      throw new ApiException(
        404,
        'APPOINTMENT_NOT_FOUND',
        'No se encontró la cita.',
      );
    }

    const canModify =
      user.role === 'RECEPCIONISTA' ||
      (user.role === 'MEDICO' &&
        Boolean(user.doctorId) &&
        appointment.doctorId === user.doctorId);

    if (!canModify) {
      throw new ApiException(
        403,
        'FORBIDDEN',
        'No tienes permiso para modificar esta cita.',
      );
    }

    if (appointment.status !== 'PROGRAMADA') {
      throw new ApiException(
        409,
        'APPOINTMENT_ALREADY_FINALIZED',
        'La cita ya tiene un estado final.',
      );
    }

    const updated = await this.prisma.appointment.updateMany({
      where: { id: appointmentId, status: 'PROGRAMADA' },
      data: { status: input.status },
    });

    if (updated.count === 0) {
      const current = await this.prisma.appointment.findUnique({
        where: { id: appointmentId },
        select: { id: true },
      });

      if (!current) {
        throw new ApiException(
          404,
          'APPOINTMENT_NOT_FOUND',
          'No se encontró la cita.',
        );
      }

      throw new ApiException(
        409,
        'APPOINTMENT_ALREADY_FINALIZED',
        'La cita ya tiene un estado final.',
      );
    }

    return this.prisma.appointment.findUniqueOrThrow({
      where: { id: appointmentId },
      select: {
        id: true,
        patientId: true,
        doctorId: true,
        scheduledAt: true,
        reason: true,
        status: true,
      },
    });
  }
}