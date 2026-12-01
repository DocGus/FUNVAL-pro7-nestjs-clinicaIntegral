import type { AuthenticatedClinicUser } from '../auth/authenticated-clinic-user.js';
import { DoctorsService } from './doctors.service.js';

describe('DoctorsService', () => {
  it('filters the read-only directory and includes specialties in stable order', async () => {
    const prisma = { doctor: { findMany: vi.fn().mockResolvedValue([]) }, patient: { findFirst: vi.fn() } };
    const service = new DoctorsService(prisma as never);

    await service.findAll('specialty-id');

    expect(prisma.doctor.findMany).toHaveBeenCalledWith({
      where: { specialtyId: 'specialty-id' },
      include: { specialty: true },
      orderBy: [{ lastName: 'asc' }, { firstName: 'asc' }, { id: 'asc' }],
    });
  });

  it('returns only the linked doctor’s shared patient fields and own appointment history', async () => {
    const prisma = { doctor: { findMany: vi.fn() }, patient: { findFirst: vi.fn().mockResolvedValue({
      id: 'patient-id', birthDate: new Date('1986-05-20T00:00:00.000Z'), appointments: [],
    }) } };
    const service = new DoctorsService(prisma as never);
    const user: AuthenticatedClinicUser = {
      id: 'user-id', email: 'doctor@example.test', role: 'MEDICO', doctorId: 'doctor-id',
    };

    const result = await service.getSharedPatient(user, 'patient-id');
    expect(result.birthDate).toBe('1986-05-20');

    expect(prisma.patient.findFirst).toHaveBeenCalledWith({
      where: { id: 'patient-id', appointments: { some: { doctorId: 'doctor-id' } } },
      select: expect.objectContaining({
        id: true, firstName: true, lastName: true, birthDate: true,
        appointments: {
          where: { doctorId: 'doctor-id' },
          orderBy: { scheduledAt: 'desc' },
          select: { id: true, scheduledAt: true, reason: true, status: true },
        },
      }),
    });
    const select = prisma.patient.findFirst.mock.calls[0][0].select;
    expect(select).not.toHaveProperty('email');
    expect(select).not.toHaveProperty('phone');
  });

  it('denies an account that is not linked to a doctor', async () => {
    const prisma = { doctor: { findMany: vi.fn() }, patient: { findFirst: vi.fn() } };
    const service = new DoctorsService(prisma as never);
    const user: AuthenticatedClinicUser = {
      id: 'user-id', email: 'doctor@example.test', role: 'MEDICO', doctorId: null,
    };

    await expect(service.getSharedPatient(user, 'patient-id')).rejects.toMatchObject({
      status: 403, code: 'FORBIDDEN',
    });
    expect(prisma.patient.findFirst).not.toHaveBeenCalled();
  });
});
