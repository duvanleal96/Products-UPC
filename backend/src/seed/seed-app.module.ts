import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { validateEnv } from '../config/env.validation';
import { buildTypeOrmOptions } from '../config/typeorm.config';
import { SeedModule } from './seed.module';

/** Root module of `npm run seed`: no HTTP/auth, so JWT_SECRET is not required. */
@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env'],
      validate: validateEnv,
    }),
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) =>
        buildTypeOrmOptions(config.getOrThrow<string>('DATABASE_URL')),
    }),
    SeedModule,
  ],
})
export class SeedAppModule {}
