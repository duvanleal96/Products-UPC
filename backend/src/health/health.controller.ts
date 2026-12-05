import { Controller, Get, ServiceUnavailableException } from '@nestjs/common';
import { SkipThrottle } from '@nestjs/throttler';
import {
  HealthCheck,
  HealthCheckResult,
  HealthCheckService,
  HealthIndicatorResult,
  TypeOrmHealthIndicator,
} from '@nestjs/terminus';
import { Public } from '../common/decorators/public.decorator';

const DB_TIMEOUT_MS = 3000;

@Controller()
export class HealthController {
  constructor(
    private readonly health: HealthCheckService,
    private readonly db: TypeOrmHealthIndicator,
  ) {}

  @Public()
  @SkipThrottle({ default: true, login: true })
  @Get('health')
  @HealthCheck()
  async check(): Promise<HealthCheckResult> {
    try {
      return await this.health.check([
        () => this.db.pingCheck('database', { timeout: DB_TIMEOUT_MS }),
      ]);
    } catch (error) {
      if (error instanceof ServiceUnavailableException) {
        throw new ServiceUnavailableException(sanitize(error.getResponse()));
      }
      throw error;
    }
  }
}

type IndicatorGroup = Record<string, { status?: string }>;

/** Keeps only `status` per indicator: internal error messages are never exposed. */
function sanitize(body: unknown): HealthCheckResult {
  const raw = (body ?? {}) as {
    info?: IndicatorGroup;
    error?: IndicatorGroup;
    details?: IndicatorGroup;
  };
  const strip = (group?: IndicatorGroup): HealthIndicatorResult =>
    Object.fromEntries(
      // Nest's own 503 body has `error` as a string: only indicator objects count.
      Object.entries(
        group !== null && typeof group === 'object' ? group : {},
      ).map(([name, value]) => [
        name,
        {
          status: value?.status === 'up' ? ('up' as const) : ('down' as const),
        },
      ]),
    );
  return {
    status: 'error',
    info: strip(raw.info),
    error: strip(raw.error),
    details: strip(raw.details),
  };
}
