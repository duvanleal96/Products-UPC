import 'reflect-metadata';
import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { SeedAppModule } from './seed-app.module';
import { SeedService } from './seed.service';
import { formatSummary } from './seed-summary.formatter';

async function bootstrap(): Promise<void> {
  const logger = new Logger('SeedCommand');
  const app = await NestFactory.createApplicationContext(SeedAppModule, {
    logger: ['error', 'warn', 'log'],
  });
  try {
    const summary = await app.get(SeedService).run();
    logger.log(`\n${formatSummary(summary)}`);
  } finally {
    await app.close();
  }
}

bootstrap().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error);
  new Logger('SeedCommand').error(
    `Seed failed, transaction rolled back: ${message}`,
  );
  process.exit(1);
});
