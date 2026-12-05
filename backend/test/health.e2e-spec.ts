import {
  INestApplication,
  ServiceUnavailableException,
  ValidationPipe,
} from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import {
  HealthCheckResult,
  HealthCheckService,
  TypeOrmHealthIndicator,
} from '@nestjs/terminus';
import { getRepositoryToken } from '@nestjs/typeorm';
import request from 'supertest';
import type { App } from 'supertest/types';
import { AuthModule } from '../src/auth/auth.module';
import { AllExceptionsFilter } from '../src/common/filters/all-exceptions.filter';
import { HealthController } from '../src/health/health.controller';
import { User } from '../src/users/user.entity';
import { UsersService } from '../src/users/users.service';

const JWT_SECRET = 'e2e-secret-'.padEnd(40, 'x');
const INTERNAL_MESSAGE = 'connect ECONNREFUSED 10.0.0.5:5432';

describe('Health (e2e)', () => {
  let app: INestApplication;
  const healthService = {
    check: jest.fn<Promise<HealthCheckResult>, []>(),
  };

  const healthy: HealthCheckResult = {
    status: 'ok',
    info: { database: { status: 'up' } },
    error: {},
    details: { database: { status: 'up' } },
  };

  beforeEach(async () => {
    healthService.check.mockReset();
    healthService.check.mockResolvedValue(healthy);
    const moduleRef = await Test.createTestingModule({
      imports: [
        ConfigModule.forRoot({
          isGlobal: true,
          ignoreEnvFile: true,
          load: [() => ({ JWT_SECRET, JWT_EXPIRES_IN: '1h' })],
        }),
        AuthModule,
      ],
      controllers: [HealthController],
      providers: [
        { provide: HealthCheckService, useValue: healthService },
        { provide: TypeOrmHealthIndicator, useValue: { pingCheck: jest.fn() } },
      ],
    })
      .overrideProvider(getRepositoryToken(User))
      .useValue({})
      .overrideProvider(UsersService)
      .useValue({ findByUsername: jest.fn() })
      .compile();
    app = moduleRef.createNestApplication();
    // Same options as main.ts
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: false,
        transform: true,
        stopAtFirstError: true,
      }),
    );
    app.useGlobalFilters(new AllExceptionsFilter());
    await app.init();
  });

  afterEach(async () => {
    await app.close();
  });

  const http = (): App => app.getHttpServer() as App;

  describe('GET /health', () => {
    it('should return 200 without a token (not 401)', async () => {
      // GIVEN / WHEN
      const res = await request(http()).get('/health');

      // THEN
      expect(res.status).toBe(200);
      expect(res.body).toEqual(healthy);
    });

    it('should return 200 even when an invalid token is sent', async () => {
      // GIVEN
      const token = 'not-a-valid-jwt';

      // WHEN
      const res = await request(http())
        .get('/health')
        .set('Authorization', `Bearer ${token}`);

      // THEN
      expect(res.status).toBe(200);
    });

    it('should return 503 with only status per indicator when the database is down', async () => {
      // GIVEN
      healthService.check.mockRejectedValue(
        new ServiceUnavailableException({
          status: 'error',
          info: {},
          error: { database: { status: 'down', message: INTERNAL_MESSAGE } },
          details: { database: { status: 'down', message: INTERNAL_MESSAGE } },
        }),
      );

      // WHEN
      const res = await request(http()).get('/health');

      // THEN
      const body = res.body as HealthCheckResult;
      expect(res.status).toBe(503);
      expect(body.status).toBe('error');
      expect(body.error?.database?.status).toBe('down');
      expect(body.error?.database).not.toHaveProperty('message');
      expect(res.text).not.toContain(INTERNAL_MESSAGE);
      expect(res.text).not.toContain('10.0.0.5');
    });

    it('should not return 429 on 20 consecutive calls', async () => {
      // GIVEN
      const statuses: number[] = [];

      // WHEN
      for (let i = 0; i < 20; i++) {
        const res = await request(http()).get('/health');
        statuses.push(res.status);
      }

      // THEN
      expect(statuses).toHaveLength(20);
      expect(statuses).not.toContain(429);
      expect(statuses.every((status) => status === 200)).toBe(true);
    });
  });
});
