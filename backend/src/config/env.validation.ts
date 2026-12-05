import { ClassConstructor, plainToInstance } from 'class-transformer';
import {
  IsNotEmpty,
  IsOptional,
  IsString,
  MinLength,
  validateSync,
} from 'class-validator';

/** Variables needed by every entry point (API, seed, migrations). */
export class EnvironmentVariables {
  @IsString()
  @IsNotEmpty()
  DATABASE_URL!: string;

  @IsOptional()
  @IsString()
  CSV_PATH?: string;

  @IsString()
  @IsNotEmpty()
  SEED_ADMIN_PASSWORD!: string;

  @IsString()
  @IsNotEmpty()
  SEED_MANAGER_PASSWORD!: string;
}

/** Variables required only when the HTTP API starts (not for seed/migrations). */
export class ApiEnvironmentVariables extends EnvironmentVariables {
  @IsString()
  @MinLength(32)
  JWT_SECRET!: string;

  @IsOptional()
  @IsString()
  JWT_EXPIRES_IN?: string;

  @IsOptional()
  @IsString()
  CORS_ORIGIN?: string;
}

function validate<T extends object>(
  cls: ClassConstructor<T>,
  config: Record<string, unknown>,
): T {
  const validated = plainToInstance(cls, config, {
    enableImplicitConversion: false,
  });
  const errors = validateSync(validated, { skipMissingProperties: false });
  if (errors.length > 0) {
    // Only property names and constraint messages are reported, never values.
    const detail = errors
      .map(
        (e) =>
          `${e.property}: ${Object.values(e.constraints ?? {}).join(', ')}`,
      )
      .join('; ');
    throw new Error(`Invalid environment configuration -> ${detail}`);
  }
  return validated;
}

export function validateEnv(
  config: Record<string, unknown>,
): EnvironmentVariables {
  return validate(EnvironmentVariables, config);
}

export function validateApiEnv(
  config: Record<string, unknown>,
): ApiEnvironmentVariables {
  return validate(ApiEnvironmentVariables, config);
}
