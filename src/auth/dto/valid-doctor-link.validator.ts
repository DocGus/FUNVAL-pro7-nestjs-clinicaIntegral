import { ValidatorConstraint, type ValidatorConstraintInterface, type ValidationArguments } from 'class-validator';
import { isUUID } from 'class-validator';

@ValidatorConstraint({ name: 'doctorIdValidForRole', async: false })
export class IsDoctorIdValidForRole implements ValidatorConstraintInterface {
  validate(value: unknown, args: ValidationArguments) {
    const role = (args.object as { role?: string }).role;
    if (role === 'RECEPCIONISTA') return value === undefined;
    if (role === 'MEDICO') return typeof value === 'string' && isUUID(value);
    return false;
  }

  defaultMessage(args: ValidationArguments) {
    const role = (args.object as { role?: string }).role;
    return role === 'MEDICO'
      ? 'doctorId debe ser un UUID para el rol MEDICO.'
      : 'doctorId solo está permitido para el rol MEDICO.';
  }
}
