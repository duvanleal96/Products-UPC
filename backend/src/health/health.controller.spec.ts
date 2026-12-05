import {
  BadGatewayException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { Test } from '@nestjs/testing';
import {
  HealthCheckResult,
  HealthCheckService,
  HealthIndicatorFunction,
  TypeOrmHealthIndicator,
} from '@nestjs/terminus';
import { HealthController } from './health.controller';

const INTERNAL_MESSAGE = 'connect ECONNREFUSED 10.0.0.5:5432';

describe('HealthController.check', () => {
  let controller: HealthController;
  const healthService = {
    check: jest.fn<Promise<HealthCheckResult>, [HealthIndicatorFunction[]]>(),
  };
  const dbIndicator = {
    pingCheck: jest.fn(),
  };

  beforeEach(async () => {
    healthService.check.mockReset();
    dbIndicator.pingCheck.mockReset();
    const moduleRef = await Test.createTestingModule({
      controllers: [HealthController],
      providers: [
        { provide: HealthCheckService, useValue: healthService },
        { provide: TypeOrmHealthIndicator, useValue: dbIndicator },
      ],
    }).compile();
    controller = moduleRef.get(HealthController);
  });

  it('should return the result with status ok when the database is up', async () => {
    // GIVEN
    const healthy: HealthCheckResult = {
      status: 'ok',
      info: { database: { status: 'up' } },
      error: {},
      details: { database: { status: 'up' } },
    };
    healthService.check.mockResolvedValue(healthy);

    // WHEN
    const result = await controller.check();

    // THEN
    expect(result).toEqual(healthy);
    expect(result.status).toBe('ok');
    expect(healthService.check).toHaveBeenCalledTimes(1);
  });

  it('should ping the database with a 3000 ms timeout through the indicator', async () => {
    // GIVEN
    dbIndicator.pingCheck.mockResolvedValue({ database: { status: 'up' } });
    healthService.check.mockImplementation(async (indicators) => {
      for (const indicator of indicators) {
        await indicator();
      }
      return { status: 'ok', info: {}, error: {}, details: {} };
    });

    // WHEN
    await controller.check();

    // THEN
    expect(dbIndicator.pingCheck).toHaveBeenCalledWith('database', {
      timeout: 3000,
    });
  });

  it('should throw ServiceUnavailableException exposing only status per indicator', async () => {
    // GIVEN
    healthService.check.mockRejectedValue(
      new ServiceUnavailableException({
        status: 'error',
        info: {},
        error: {
          database: { status: 'down', message: INTERNAL_MESSAGE },
        },
        details: {
          database: { status: 'down', message: INTERNAL_MESSAGE },
        },
      }),
    );

    // WHEN
    const thrown = await controller.check().catch((e: unknown) => e);

    // THEN
    expect(thrown).toBeInstanceOf(ServiceUnavailableException);
    const response = (thrown as ServiceUnavailableException).getResponse();
    expect(response).toEqual({
      status: 'error',
      info: {},
      error: { database: { status: 'down' } },
      details: { database: { status: 'down' } },
    });
    expect(JSON.stringify(response)).not.toContain(INTERNAL_MESSAGE);
    expect(JSON.stringify(response)).not.toContain('10.0.0.5');
    expect(JSON.stringify(response)).not.toContain('message');
  });

  it('should keep indicators that are up and mark unknown statuses as down', async () => {
    // GIVEN
    healthService.check.mockRejectedValue(
      new ServiceUnavailableException({
        status: 'error',
        info: { cache: { status: 'up', extra: 'secret-detail' } },
        error: { database: { status: 'weird', message: INTERNAL_MESSAGE } },
        details: {
          cache: { status: 'up', extra: 'secret-detail' },
          database: { status: 'weird', message: INTERNAL_MESSAGE },
        },
      }),
    );

    // WHEN
    const thrown = await controller.check().catch((e: unknown) => e);

    // THEN
    const response = (thrown as ServiceUnavailableException).getResponse();
    expect(response).toEqual({
      status: 'error',
      info: { cache: { status: 'up' } },
      error: { database: { status: 'down' } },
      details: { cache: { status: 'up' }, database: { status: 'down' } },
    });
    expect(JSON.stringify(response)).not.toContain('secret-detail');
  });

  it('should not leak the message of a ServiceUnavailableException built from a plain string', async () => {
    // GIVEN
    healthService.check.mockRejectedValue(
      new ServiceUnavailableException(INTERNAL_MESSAGE),
    );

    // WHEN
    const thrown = await controller.check().catch((e: unknown) => e);

    // THEN
    expect(thrown).toBeInstanceOf(ServiceUnavailableException);
    const response = (thrown as ServiceUnavailableException).getResponse();
    expect(JSON.stringify(response)).not.toContain(INTERNAL_MESSAGE);
    expect(JSON.stringify(response)).not.toContain('10.0.0.5');
  });

  it('should rethrow a non-Terminus HttpException unchanged', async () => {
    // GIVEN
    const original = new BadGatewayException('upstream failed');
    healthService.check.mockRejectedValue(original);

    // WHEN
    const thrown = await controller.check().catch((e: unknown) => e);

    // THEN
    expect(thrown).toBe(original);
  });

  it('should rethrow a generic Error unchanged', async () => {
    // GIVEN
    const original = new Error('boom');
    healthService.check.mockRejectedValue(original);

    // WHEN
    const thrown = await controller.check().catch((e: unknown) => e);

    // THEN
    expect(thrown).toBe(original);
  });
});
