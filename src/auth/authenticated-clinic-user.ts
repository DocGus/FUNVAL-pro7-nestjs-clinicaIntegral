export type ClinicRole = 'RECEPCIONISTA' | 'MEDICO' | 'GERENCIA';

export interface AuthenticatedClinicUser {
  id: string;
  email: string;
  role: ClinicRole;
  doctorId: string | null;
}
