import { PatientsService } from './patients.service.js';
import { Prisma } from '../generated/prisma/client.js';

describe('PatientsService', () => {
  it('lists only the documented patient fields, ordered by ID, with date-only birth dates', async () => {
    const prisma = {
      patient: {
        findMany: vi.fn().mockResolvedValue([{
          id: 'patient-id', firstName: 'Ana', lastName: 'Pérez', email: 'ana@example.test',
          birthDate: new Date('1986-05-20T00:00:00.000Z'),
        }]),
      },
    };
    const service = new PatientsService(prisma as never);

    await expect(service.findAll()).resolves.toEqual([{
      id: 'patient-id', firstName: 'Ana', lastName: 'Pérez', email: 'ana@example.test', birthDate: '1986-05-20',
    }]);
    expect(prisma.patient.findMany).toHaveBeenCalledWith({
      orderBy: { id: 'asc' },
      select: { id: true, firstName: true, lastName: true, email: true, birthDate: true },
    });
  });

  it('normalizes email, stores birth date in UTC, and returns the documented response fields', async () => {
    const prisma = {
      patient: {
        create: vi.fn().mockResolvedValue({
          id: 'patient-id', firstName: 'Ana', lastName: 'Pérez', email: 'ana@example.test',
          birthDate: new Date('1986-05-20T00:00:00.000Z'),
        }),
      },
    };
    const service = new PatientsService(prisma as never);

    await expect(service.create({
      firstName: 'Ana', lastName: 'Pérez', email: ' Ana@Example.Test ', birthDate: '1986-05-20', phone: '555',
    })).resolves.toEqual({
      id: 'patient-id', firstName: 'Ana', lastName: 'Pérez', email: 'ana@example.test', birthDate: '1986-05-20',
    });
    expect(prisma.patient.create).toHaveBeenCalledWith({
      data: {
        firstName: 'Ana', lastName: 'Pérez', email: 'ana@example.test',
        birthDate: new Date('1986-05-20T00:00:00.000Z'), phone: '555',
      },
      select: { id: true, firstName: true, lastName: true, email: true, birthDate: true },
    });
  });

  it('includes a descending appointment history with only documented doctor and specialty fields', async () => {
    const prisma = {
      patient: {
        findUnique: vi.fn().mockResolvedValue({
          id: 'patient-id', firstName: 'Ana', lastName: 'Pérez', email: 'ana@example.test',
          birthDate: new Date('1986-05-20T00:00:00.000Z'), appointments: [],
        }),
      },
    };
    const service = new PatientsService(prisma as never);

    await expect(service.findOne('patient-id')).resolves.toMatchObject({ birthDate: '1986-05-20', appointments: [] });
    expect(prisma.patient.findUnique).toHaveBeenCalledWith(expect.objectContaining({
      where: { id: 'patient-id' },
      select: expect.objectContaining({
        appointments: expect.objectContaining({
          orderBy: { scheduledAt: 'desc' },
          select: expect.objectContaining({
            doctor: { select: { id: true, firstName: true, lastName: true, specialty: { select: { id: true, name: true } } } },
          }),
        }),
      }),
    }));
  });

  it('maps the existing unique-email schema conflict to the API 409 contract', async () => {
    const prismaError = new Prisma.PrismaClientKnownRequestError('unique constraint', {
      code: 'P2002', clientVersion: 'test', meta: { target: ['email'] },
    });
    const prisma = { patient: { create: vi.fn().mockRejectedValue(prismaError) } };
    const service = new PatientsService(prisma as never);

    await expect(service.create({
      firstName: 'Ana', lastName: 'Pérez', email: 'ana@example.test', birthDate: '1986-05-20',
    })).rejects.toMatchObject({ status: 409, code: 'CONFLICT' });
  });
});
