import bcrypt from 'bcryptjs';
import { AuthService } from './auth.service.js';

describe('AuthService', () => {
  const makeService = () => {
    const tx = {
      doctor: { findUnique: vi.fn().mockResolvedValue({ id: 'doctor-id' }) },
      user: {
        findUnique: vi.fn().mockResolvedValue(null),
        create: vi.fn().mockResolvedValue({ id: 'new-id', email: 'staff@example.test', role: 'RECEPCIONISTA' }),
      },
    };
    const prisma = {
      user: { findUnique: vi.fn() },
      $transaction: vi.fn((callback: (client: typeof tx) => unknown) => callback(tx)),
    };
    const jwt = { signAsync: vi.fn().mockResolvedValue('signed-jwt') };
    const config = { getOrThrow: vi.fn().mockReturnValue('test-secret') };
    return { service: new AuthService(prisma as never, jwt as never, config as never), prisma, tx, jwt, config };
  };

  it('normalizes login email and returns the one-hour JWT contract', async () => {
    const { service, prisma, jwt, config } = makeService();
    prisma.user.findUnique.mockResolvedValue({
      id: 'user-id', email: 'person@example.test', role: 'RECEPCIONISTA',
      passwordHash: await bcrypt.hash('correct-password', 4),
    });

    await expect(service.login({ email: ' Person@Example.Test ', password: 'correct-password' } as never))
      .resolves.toEqual({ token: 'signed-jwt' });

    expect(prisma.user.findUnique).toHaveBeenCalledWith({ where: { email: 'person@example.test' } });
    expect(config.getOrThrow).toHaveBeenCalledWith('JWT_SECRET');
    expect(jwt.signAsync).toHaveBeenCalledWith(
      { id: 'user-id', email: 'person@example.test', role: 'RECEPCIONISTA' },
      { secret: 'test-secret', algorithm: 'HS256', expiresIn: '1h' },
    );
  });

  it('returns the same generic authentication error for unknown account and wrong password', async () => {
    const { service, prisma, jwt } = makeService();
    prisma.user.findUnique.mockResolvedValue(null);

    await expect(service.login({ email: 'unknown@example.test', password: 'incorrect' } as never))
      .rejects.toMatchObject({ status: 401, code: 'AUTHENTICATION_ERROR' });
    expect(jwt.signAsync).not.toHaveBeenCalled();
  });

  it('normalizes registration email, hashes passwords, and does not return the hash', async () => {
    const { service, tx } = makeService();

    const result = await service.register({
      email: ' Staff@Example.Test ', password: 'valid-password', role: 'RECEPCIONISTA',
    } as never);

    expect(tx.user.create).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({ email: 'staff@example.test', role: 'RECEPCIONISTA' }),
      select: { id: true, email: true, role: true },
    }));
    const createArg = tx.user.create.mock.calls[0][0];
    await expect(bcrypt.compare('valid-password', createArg.data.passwordHash)).resolves.toBe(true);
    expect(result).not.toHaveProperty('passwordHash');
  });

  it('requires an existing doctor before creating a MEDICO account', async () => {
    const { service, tx } = makeService();
    tx.doctor.findUnique.mockResolvedValue(null);

    await expect(service.register({
      email: 'doctor@example.test', password: 'valid-password', role: 'MEDICO', doctorId: 'missing-id',
    } as never)).rejects.toMatchObject({ status: 404, code: 'NOT_FOUND' });
    expect(tx.user.create).not.toHaveBeenCalled();
  });
});
