import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { RegisterUserDto } from './register-user.dto.js';

describe('RegisterUserDto', () => {
  it('accepts a receptionist account without doctorId', async () => {
    const dto = plainToInstance(RegisterUserDto, {
      email: 'front@example.test', password: 'valid-password', role: 'RECEPCIONISTA',
    });

    await expect(validate(dto)).resolves.toHaveLength(0);
  });

  it('requires a valid existing-doctor identifier shape for MEDICO accounts', async () => {
    const valid = plainToInstance(RegisterUserDto, {
      email: 'doctor@example.test', password: 'valid-password', role: 'MEDICO',
      doctorId: '00000000-0000-4000-8000-000000000001',
    });
    const invalid = plainToInstance(RegisterUserDto, {
      email: 'doctor@example.test', password: 'valid-password', role: 'MEDICO',
    });

    await expect(validate(valid)).resolves.toHaveLength(0);
    await expect(validate(invalid)).resolves.toEqual(expect.arrayContaining([
      expect.objectContaining({ property: 'doctorId' }),
    ]));
  });

  it('rejects doctorId on receptionist accounts', async () => {
    const dto = plainToInstance(RegisterUserDto, {
      email: 'front@example.test', password: 'valid-password', role: 'RECEPCIONISTA',
      doctorId: '00000000-0000-4000-8000-000000000001',
    });

    await expect(validate(dto)).resolves.toEqual(expect.arrayContaining([
      expect.objectContaining({ property: 'doctorId' }),
    ]));
  });
});
