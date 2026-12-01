import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from './../src/app.module.js';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { configureApp } from '../src/config/configure-app.js';
import { JwtService } from '@nestjs/jwt';

describe('AppController (e2e)', () => {
  let app: INestApplication<App>;
  let prismaMock: { user: { findUnique: ReturnType<typeof vi.fn> }; patient: { findMany: ReturnType<typeof vi.fn> } };

  beforeEach(async () => {
    prismaMock = {
      user: { findUnique: vi.fn() },
      patient: { findMany: vi.fn().mockResolvedValue([]) },
    };
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(PrismaService)
      .useValue(prismaMock)
      .compile();

    app = moduleFixture.createNestApplication();
    configureApp(app);
    await app.init();
  });

  it('/api (GET)', () => {
    return request(app.getHttpServer())
      .get('/api')
      .expect(200)
      .expect('Hello World!');
  });

  it('/api/health (GET)', () => {
    return request(app.getHttpServer()).get('/api/health').expect(200).expect({ status: 'ok' });
  });

  it('documents every functional route and the global bearer security scheme', () => {
    return request(app.getHttpServer())
      .get('/api/docs-json')
      .expect(200)
      .expect(({ body }) => {
        const operations = Object.entries(body.paths)
          .filter(([path]) => path !== '/api' && path !== '/api/health')
          .flatMap(([, path]: [string, unknown]) => Object.keys(path as Record<string, unknown>));
        expect(operations).toHaveLength(13);
        for (const [path, item] of Object.entries(body.paths)) {
          if (path === '/api' || path === '/api/health') continue;
          for (const operation of Object.values(item as Record<string, { responses: Record<string, unknown> }>)) {
            expect(operation.responses['500']).toBeDefined();
          }
        }
        expect(body.components.securitySchemes.bearer).toBeDefined();
        expect(body.paths['/api/patients'].get.description).toContain('RECEPCIONISTA');
        expect(body.paths['/api/reports/daily-cutoff'].get.description).toContain('GERENCIA');
        expect(body.paths['/api/patients'].get.responses['200'].content['application/json'].schema.items.$ref)
          .toContain('PatientResponseDto');
        expect(body.paths['/api/appointments'].post.responses['201'].content['application/json'].schema.$ref)
          .toContain('AppointmentResponseDto');
        expect(body.components.schemas.ApiErrorResponseDto.properties.error.$ref).toContain('ApiErrorDetailDto');
      });
  });

  it('requires authentication for protected endpoints', () => {
    return request(app.getHttpServer())
      .get('/api/patients')
      .expect(401)
      .expect(({ body }) => expect(body).toMatchObject({ error: { code: 'AUTHENTICATION_ERROR' } }));
  });

  it('enforces the receptionist role after validating the JWT against the current user', async () => {
    prismaMock.user.findUnique.mockResolvedValue({
      id: 'user-id', email: 'doctor@example.test', role: 'MEDICO', doctorId: 'doctor-id',
    });
    const token = await app.get(JwtService).signAsync({
      id: 'user-id', email: 'doctor@example.test', role: 'MEDICO',
    });

    await request(app.getHttpServer())
      .get('/api/patients')
      .set('Authorization', `Bearer ${token}`)
      .expect(403)
      .expect(({ body }) => expect(body).toMatchObject({ error: { code: 'FORBIDDEN' } }));
    expect(prismaMock.patient.findMany).not.toHaveBeenCalled();
  });

  it('uses the current database role instead of a stale role stored in an otherwise valid JWT', async () => {
    prismaMock.user.findUnique.mockResolvedValue({
      id: 'changed-user', email: 'changed@example.test', role: 'MEDICO', doctorId: 'doctor-id',
    });
    const token = await app.get(JwtService).signAsync({
      id: 'changed-user', email: 'changed@example.test', role: 'RECEPCIONISTA',
    });

    await request(app.getHttpServer())
      .get('/api/patients')
      .set('Authorization', `Bearer ${token}`)
      .expect(403);
    expect(prismaMock.patient.findMany).not.toHaveBeenCalled();
  });

  it('rejects a validly signed token for a deleted account', async () => {
    prismaMock.user.findUnique.mockResolvedValue(null);
    const token = await app.get(JwtService).signAsync({
      id: 'deleted-user', email: 'deleted@example.test', role: 'RECEPCIONISTA',
    });

    await request(app.getHttpServer())
      .get('/api/patients')
      .set('Authorization', `Bearer ${token}`)
      .expect(401)
      .expect(({ body }) => expect(body).toMatchObject({ error: { code: 'AUTHENTICATION_ERROR' } }));
  });

  it('rejects malformed login input before querying the database', () => {
    return request(app.getHttpServer())
      .post('/api/auth/login')
      .send({ email: 'invalid-email', password: 'secret' })
      .expect(400)
      .expect(({ body }) => expect(body).toMatchObject({ error: { code: 'VALIDATION_ERROR' } }));
  });

  it('rejects future birth dates and unknown DTO fields before calling a service', async () => {
    prismaMock.user.findUnique.mockResolvedValue({
      id: 'front-id', email: 'front@example.test', role: 'RECEPCIONISTA', doctorId: null,
    });
    const token = await app.get(JwtService).signAsync({
      id: 'front-id', email: 'front@example.test', role: 'RECEPCIONISTA',
    });
    const patientBody = {
      firstName: 'Ana', lastName: 'Pérez', email: 'ana@example.test', birthDate: '2999-01-01',
    };

    await request(app.getHttpServer())
      .post('/api/patients')
      .set('Authorization', `Bearer ${token}`)
      .send(patientBody)
      .expect(400)
      .expect(({ body }) => expect(body).toMatchObject({ error: { code: 'VALIDATION_ERROR' } }));

    await request(app.getHttpServer())
      .post('/api/patients')
      .set('Authorization', `Bearer ${token}`)
      .send({ ...patientBody, birthDate: '1986-05-20', unexpected: true })
      .expect(400)
      .expect(({ body }) => expect(body).toMatchObject({ error: { code: 'VALIDATION_ERROR' } }));
    expect(prismaMock.patient.findMany).not.toHaveBeenCalled();
  });

  it('rejects a reversed doctor agenda interval at the DTO validation layer', async () => {
    prismaMock.user.findUnique.mockResolvedValue({
      id: 'doctor-user', email: 'doctor@example.test', role: 'MEDICO', doctorId: 'doctor-id',
    });
    const token = await app.get(JwtService).signAsync({
      id: 'doctor-user', email: 'doctor@example.test', role: 'MEDICO',
    });

    await request(app.getHttpServer())
      .get('/api/doctors/00000000-0000-4000-8000-000000000001/appointments')
      .query({ from: '2026-12-02T10:00:00.000Z', to: '2026-12-01T10:00:00.000Z' })
      .set('Authorization', `Bearer ${token}`)
      .expect(400)
      .expect(({ body }) => expect(body).toMatchObject({ error: { code: 'VALIDATION_ERROR' } }));
  });

  afterEach(async () => {
    await app.close();
  });
});
