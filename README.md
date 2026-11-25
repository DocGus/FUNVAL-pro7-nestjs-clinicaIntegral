# Clínica Salud Integral — NestJS

Migración NestJS del backend Express de Semana 5. La API usa PostgreSQL y Prisma; Swagger se sirve en `/api/docs`.

## Configuración

Completa `DATABASE_URL`, `JWT_SECRET`, `PORT` y `NODE_ENV` en el entorno local. No reemplaces el `.env` existente. Para aceptar JWTs emitidos por el servicio anterior durante la ventana de compatibilidad, `JWT_SECRET` debe coincidir con el secreto del proyecto Express. Mantén ese valor fuera de Git y de los logs. El proceso valida configuración antes de arrancar.

Si la base aún no tiene una cuenta GERENCIA, puedes crearla interactivamente con `pnpm run prisma:create-initial-manager`; la contraseña se captura sin eco. El comando se detiene si ya existe una cuenta GERENCIA.

```bash
pnpm install
pnpm run build
pnpm test
pnpm run test:e2e
pnpm run start:dev
```

## API migrada

Auth: `POST /api/auth/login`, `POST /api/auth/register`.

Pacientes: `GET /api/patients`, `GET /api/patients/:id`, `POST /api/patients`.

Médicos y especialidades: `GET /api/doctors`, `GET /api/doctors/me/patients/:patientId`, `GET /api/specialties`.

Citas: `POST /api/appointments`, `GET /api/doctors/:id/appointments`, `PATCH /api/appointments/:id/status`.

Reportes: `GET /api/reports/appointments-by-specialty`, `GET /api/reports/daily-cutoff?date=YYYY-MM-DD`.

Roles, parámetros, respuestas, errores y reglas están documentados en Swagger y en [las notas de migración](docs/migration-nestjs.md).
