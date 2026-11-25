# Migración NestJS: decisiones y límites

## Arquitectura

- `AuthModule`, `PatientsModule`, `DoctorsModule`, `SpecialtiesModule`, `AppointmentsModule` y `ReportsModule` exponen las 13 operaciones funcionales originales.
- Los controllers reciben HTTP, DTOs y usuario autenticado; los services contienen reglas de negocio y consultas Prisma.
- `PrismaService` es global y usa el adaptador PostgreSQL existente. No se cambió el schema, las migraciones, los seeds ni los datos.
- `configureApp` aplica prefijo `/api`, transformación y whitelist de DTOs, rechazo de campos extra, filtro de errores, Swagger y hooks de cierre.
- JWT conserva claims `id`, `email`, `role`, algoritmo HS256 y duración de una hora sin refresh token. La autenticación recarga el rol y la relación con médico desde la base actual.

## Rutas y permisos

| Método y ruta | Acceso | Comportamiento migrado |
| --- | --- | --- |
| `POST /api/auth/login` | Público | Normaliza correo, valida contraseña y devuelve JWT. |
| `POST /api/auth/register` | GERENCIA | Registra RECEPCIONISTA o MEDICO asociado a un médico existente. |
| `GET /api/patients` | RECEPCIONISTA | Listado por ID ascendente; respuesta de campos personales documentados. |
| `GET /api/patients/:id` | RECEPCIONISTA | Detalle, historial descendente y médico/especialidad. |
| `POST /api/patients` | RECEPCIONISTA | Crea paciente, normaliza correo y acepta teléfono opcional. |
| `GET /api/doctors` | RECEPCIONISTA | Directorio por apellido/nombre/ID; filtro UUID por especialidad. |
| `GET /api/doctors/me/patients/:patientId` | MEDICO | Solo pacientes compartidos y citas del médico autenticado; excluye email. |
| `GET /api/specialties` | RECEPCIONISTA | Catálogo de especialidades por nombre. |
| `POST /api/appointments` | RECEPCIONISTA | Valida futuro, referencias y conflictos exactos; estado inicial PROGRAMADA. |
| `GET /api/doctors/:id/appointments` | MEDICO | Agenda propia en intervalo `[from, to)`, ascendente. |
| `PATCH /api/appointments/:id/status` | RECEPCIONISTA o MEDICO propietario | Solo permite PROGRAMADA a COMPLETADA o CANCELADA. |
| `GET /api/reports/appointments-by-specialty` | GERENCIA | Conteo histórico, excluye especialidades sin citas, descendente. |
| `GET /api/reports/daily-cutoff?date=` | GERENCIA | Conteos de estados terminales por día UTC; devuelve ambos conteos. |

Los errores HTTP usan `{ "error": { "code", "message" } }`. Swagger documenta DTOs, modelos de respuesta, permisos y errores.

## Configuración y secretos

El `.env` del destino no contiene `JWT_SECRET`. La variable debe configurarse antes de usar `pnpm run start:dev`; si se busca compatibilidad con tokens aún vigentes, el valor debe coincidir con la clave del sistema Express. No se guardó ni imprimió esa clave durante la migración. `.env.example` es solo una plantilla y no debe usarse como secreto de producción.

La conexión Prisma y un arranque HTTP de health se verificaron usando el `.env` del destino y la clave del origen solo en memoria. La consulta a la base fue exclusivamente `SELECT 1`; no se consultaron ni modificaron filas de negocio.

## Discrepancias que requieren decisión de arquitectura

1. **Correo de paciente:** el requisito aprobado en `docs/00.0_requirements.md` dice que `Patient.email` no es único, pero el schema y la base actuales tienen unicidad. La API adapta el error de duplicado a 409 conforme a la estructura vigente. No es posible admitir duplicados sin cambiar schema/migración y resolver la base existente; ese cambio quedó fuera de autorización.
2. **Nombres físicos:** el material de FUNVAL solicita `snake_case`, mientras que el schema actual conserva nombres de modelos/camelCase y mapea `Appointment.scheduledAt` a `startAt`. No se cambió el schema.
3. **Seeds:** el origen registra diferencias entre el catálogo sembrado (cinco especialidades/diez médicos) y la decisión documental (tres/seis), además de un upsert que puede actualizar médicos existentes. No se ejecutó ni modificó ningún seed.

Estas discrepancias no se resuelven mediante lógica de aplicación porque requieren una decisión y, en el primer caso, cambios de datos/schema que están restringidos.
