import type { AuthenticatedClinicUser } from '../auth/authenticated-clinic-user.js';
import { AppointmentsService } from './appointments.service.js';

const makeService = (overrides: Record<string, unknown> = {}) => {
  const appointmentOverrides = (overrides.appointment ?? {}) as Record<string, unknown>;
  const patientOverrides = (overrides.patient ?? {}) as Record<string, unknown>;
  const doctorOverrides = (overrides.doctor ?? {}) as Record<string, unknown>;
  const tx = {
    patient: { findUnique: vi.fn().mockResolvedValue({ id: 'patient-id' }), ...patientOverrides },
    doctor: { findUnique: vi.fn().mockResolvedValue({ id: 'doctor-id' }), ...doctorOverrides },
    appointment: {
      findFirst: vi.fn().mockResolvedValue(null),
      create: vi.fn().mockResolvedValue({ id: 'appointment-id', status: 'PROGRAMADA' }),
      findUnique: vi.fn().mockResolvedValue({ id: 'appointment-id', doctorId: 'doctor-id', status: 'PROGRAMADA' }),
      updateMany: vi.fn().mockResolvedValue({ count: 1 }),
      findUniqueOrThrow: vi.fn().mockResolvedValue({ id: 'appointment-id', status: 'COMPLETADA' }),
      findMany: vi.fn().mockResolvedValue([]),
      ...appointmentOverrides,
    },
  };
  const prisma = {
    $transaction: vi.fn((callback: (client: typeof tx) => unknown) => callback(tx)),
    doctor: tx.doctor,
    appointment: tx.appointment,
  };
  return { service: new AppointmentsService(prisma as never), prisma, tx };
};

const input = {
  patientId: 'patient-id',
  doctorId: 'doctor-id',
  scheduledAt: new Date(Date.now() + 86_400_000).toISOString(),
};

describe('AppointmentsService', () => {
  it('rejects a past or current appointment without querying Prisma', async () => {
    const { service, prisma } = makeService();

    await expect(service.create({ ...input, scheduledAt: new Date(Date.now() - 1).toISOString() }))
      .rejects.toMatchObject({ status: 400, code: 'INVALID_APPOINTMENT_DATE' });
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it('checks patient and doctor and creates only when the exact time is available', async () => {
    const { service, prisma, tx } = makeService();

    await service.create(input);

    expect(tx.patient.findUnique).toHaveBeenCalledWith({ where: { id: input.patientId }, select: { id: true } });
    expect(tx.doctor.findUnique).toHaveBeenCalledWith({ where: { id: input.doctorId }, select: { id: true } });
    expect(tx.appointment.findFirst).toHaveBeenCalledWith(expect.objectContaining({
      where: expect.objectContaining({
        scheduledAt: new Date(input.scheduledAt),
        OR: [{ patientId: input.patientId }, { doctorId: input.doctorId }],
      }),
    }));
    expect(tx.appointment.create).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({ patientId: input.patientId, doctorId: input.doctorId }),
      select: { id: true, patientId: true, doctorId: true, scheduledAt: true, reason: true, status: true },
    }));
    expect(prisma.$transaction).toHaveBeenCalledWith(expect.any(Function), {
      isolationLevel: 'Serializable',
    });
  });

  it('returns a patient-specific 404 when appointment patient does not exist', async () => {
    const { service, tx } = makeService({ patient: { findUnique: vi.fn().mockResolvedValue(null) } });

    await expect(service.create(input)).rejects.toMatchObject({ status: 404, code: 'PATIENT_NOT_FOUND' });
    expect(tx.doctor.findUnique).not.toHaveBeenCalled();
  });

  it('returns a doctor-specific 404 when appointment doctor does not exist', async () => {
    const { service, tx } = makeService({ doctor: { findUnique: vi.fn().mockResolvedValue(null) } });

    await expect(service.create(input)).rejects.toMatchObject({ status: 404, code: 'DOCTOR_NOT_FOUND' });
    expect(tx.appointment.findFirst).not.toHaveBeenCalled();
  });

  it('rejects an occupied appointment time with 409', async () => {
    const { service, tx } = makeService({ appointment: {
      findFirst: vi.fn().mockResolvedValue({ id: 'existing-appointment' }),
    } });

    await expect(service.create(input)).rejects.toMatchObject({ status: 409, code: 'APPOINTMENT_CONFLICT' });
    expect(tx.appointment.create).not.toHaveBeenCalled();
  });

  it('limits a doctor agenda to the authenticated doctor and [from, to)', async () => {
    const { service, tx } = makeService();
    const user: AuthenticatedClinicUser = {
      id: 'user-id', email: 'doctor@example.test', role: 'MEDICO', doctorId: 'doctor-id',
    };
    const interval = { from: '2026-12-01T10:00:00.000Z', to: '2026-12-02T10:00:00.000Z' };

    await service.getDoctorAgenda(user, 'doctor-id', interval);

    expect(tx.appointment.findMany).toHaveBeenCalledWith(expect.objectContaining({
      where: { doctorId: 'doctor-id', scheduledAt: { gte: new Date(interval.from), lt: new Date(interval.to) } },
      orderBy: { scheduledAt: 'asc' },
    }));
  });

  it('denies a doctor access to another doctor agenda', async () => {
    const { service, tx } = makeService();
    const user: AuthenticatedClinicUser = {
      id: 'user-id', email: 'doctor@example.test', role: 'MEDICO', doctorId: 'doctor-id',
    };

    await expect(service.getDoctorAgenda(user, 'other-doctor', {
      from: '2026-12-01T10:00:00.000Z', to: '2026-12-02T10:00:00.000Z',
    })).rejects.toMatchObject({ status: 403, code: 'FORBIDDEN' });
    expect(tx.appointment.findMany).not.toHaveBeenCalled();
  });

  it('allows only a receptionist or the owning doctor to transition a scheduled appointment', async () => {
    const { service, tx } = makeService();
    const user: AuthenticatedClinicUser = {
      id: 'user-id', email: 'doctor@example.test', role: 'MEDICO', doctorId: 'doctor-id',
    };

    await service.changeStatus(user, 'appointment-id', { status: 'COMPLETADA' });

    expect(tx.appointment.updateMany).toHaveBeenCalledWith({
      where: { id: 'appointment-id', status: 'PROGRAMADA' }, data: { status: 'COMPLETADA' },
    });
  });

  it('rejects changes to an appointment owned by another doctor', async () => {
    const { service, tx } = makeService();
    const user: AuthenticatedClinicUser = {
      id: 'user-id', email: 'doctor@example.test', role: 'MEDICO', doctorId: 'other-doctor',
    };

    await expect(service.changeStatus(user, 'appointment-id', { status: 'CANCELADA' }))
      .rejects.toMatchObject({ status: 403, code: 'FORBIDDEN' });
    expect(tx.appointment.updateMany).not.toHaveBeenCalled();
  });

  it('does not reopen a terminal appointment', async () => {
    const { service, tx } = makeService({ appointment: {
      findUnique: vi.fn().mockResolvedValue({ id: 'appointment-id', doctorId: 'doctor-id', status: 'CANCELADA' }),
    } });
    const receptionist: AuthenticatedClinicUser = {
      id: 'user-id', email: 'front@example.test', role: 'RECEPCIONISTA', doctorId: null,
    };

    await expect(service.changeStatus(receptionist, 'appointment-id', { status: 'COMPLETADA' }))
      .rejects.toMatchObject({ status: 409, code: 'APPOINTMENT_ALREADY_FINALIZED' });
    expect(tx.appointment.updateMany).not.toHaveBeenCalled();
  });
});
