import { Policy } from '@nestjs/authorization';
import type { AuthenticatedClinicUser } from '../auth/authenticated-clinic-user.js';

@Policy()
export class ClinicAuthorizationPolicy {
  receptionist(user: AuthenticatedClinicUser | null) {
    return user?.role === 'RECEPCIONISTA';
  }

  doctor(user: AuthenticatedClinicUser | null) {
    return user?.role === 'MEDICO';
  }

  manager(user: AuthenticatedClinicUser | null) {
    return user?.role === 'GERENCIA';
  }

  receptionistOrDoctor(user: AuthenticatedClinicUser | null) {
    return user?.role === 'RECEPCIONISTA' || user?.role === 'MEDICO';
  }
}
