import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { ThrottlerModule } from '@nestjs/throttler';
import type { Request } from 'express';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { LoginThrottlerGuard } from '../common/guards/login-throttler.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { UsersModule } from '../users/users.module';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { JwtStrategy } from './jwt.strategy';

const LOGIN_PATH = /^\/auth\/login\/?$/i;

@Module({
  imports: [
    UsersModule,
    PassportModule,
    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        secret: config.getOrThrow<string>('JWT_SECRET'),
        signOptions: {
          algorithm: 'HS256',
          // Cast: jsonwebtoken types expect a branded StringValue, env gives string.
          expiresIn: (config.get<string>('JWT_EXPIRES_IN') ?? '1h') as '1h',
        },
        verifyOptions: { algorithms: ['HS256'] },
      }),
    }),
    ThrottlerModule.forRoot([
      // Generous global default; strict limit applies only to the login routes.
      { name: 'default', ttl: 60_000, limit: 300 },
      {
        name: 'login',
        ttl: 60_000,
        limit: 5,
        skipIf: (context) =>
          !LOGIN_PATH.test(context.switchToHttp().getRequest<Request>().path),
      },
    ]),
  ],
  controllers: [AuthController],
  providers: [
    AuthService,
    JwtStrategy,
    // Order matters: Throttler -> JwtAuth -> Roles.
    { provide: APP_GUARD, useClass: LoginThrottlerGuard },
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: RolesGuard },
  ],
})
export class AuthModule {}
