import { UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { Role } from '../users/role.enum';
import { User } from '../users/user.entity';
import { UsersService } from '../users/users.service';
import { AuthService, INVALID_CREDENTIALS_MESSAGE } from './auth.service';
import { JwtPayload } from './authenticated-user';

// Real bcrypt, but wrapped in a spy so we can check it also runs for unknown users.
jest.mock('bcrypt', () => {
  const actual = jest.requireActual<typeof import('bcrypt')>('bcrypt');
  // eslint-disable-next-line @typescript-eslint/no-misused-promises
  return { ...actual, compare: jest.fn(actual.compare) };
});

const PASSWORD = 'Admin123!';

describe('AuthService', () => {
  let service: AuthService;
  let usersService: jest.Mocked<Pick<UsersService, 'findByUsername'>>;
  let adminUser: User;
  const jwtService = new JwtService({
    secret: 'x'.repeat(32),
    signOptions: { expiresIn: '1h' },
  });

  beforeAll(async () => {
    adminUser = {
      id: 1,
      username: 'admin@prueba.local',
      passwordHash: await bcrypt.hash(PASSWORD, 4),
      role: Role.Admin,
    };
  });

  beforeEach(() => {
    jest.mocked(bcrypt.compare).mockClear();
    usersService = { findByUsername: jest.fn() };
    service = new AuthService(
      usersService as unknown as UsersService,
      jwtService,
    );
  });

  describe('authenticate', () => {
    it('should return an HS256 token with sub, username and role', async () => {
      // GIVEN
      usersService.findByUsername.mockResolvedValue(adminUser);

      // WHEN
      const { accessToken } = await service.authenticate(
        adminUser.username,
        PASSWORD,
      );

      // THEN
      const [encodedHeader] = accessToken.split('.');
      const header = JSON.parse(
        Buffer.from(encodedHeader, 'base64url').toString(),
      ) as { alg: string };
      const payload = jwtService.verify<JwtPayload>(accessToken);
      expect(header.alg).toBe('HS256');
      expect(payload).toEqual(
        expect.objectContaining({
          sub: 1,
          username: 'admin@prueba.local',
          role: Role.Admin,
        }),
      );
    });

    it('should expire the token one hour after it was issued', async () => {
      // GIVEN
      usersService.findByUsername.mockResolvedValue(adminUser);

      // WHEN
      const { accessToken } = await service.authenticate(
        adminUser.username,
        PASSWORD,
      );

      // THEN
      const payload = jwtService.verify<JwtPayload>(accessToken);
      expect((payload.exp ?? 0) - (payload.iat ?? 0)).toBe(3600);
    });

    it('should throw UnauthorizedException when the password is wrong', async () => {
      // GIVEN
      usersService.findByUsername.mockResolvedValue(adminUser);

      // WHEN
      const result = service.authenticate(adminUser.username, 'wrong');

      // THEN
      await expect(result).rejects.toThrow(UnauthorizedException);
      await expect(result).rejects.toThrow(INVALID_CREDENTIALS_MESSAGE);
    });

    it('should throw the same error when the user does not exist', async () => {
      // GIVEN
      usersService.findByUsername.mockResolvedValue(null);

      // WHEN
      const result = service.authenticate('ghost@prueba.local', PASSWORD);

      // THEN
      await expect(result).rejects.toThrow(UnauthorizedException);
      await expect(result).rejects.toThrow('Usuario o contraseña incorrectos');
    });

    it('should still run bcrypt.compare when the user does not exist', async () => {
      // GIVEN
      usersService.findByUsername.mockResolvedValue(null);

      // WHEN
      await service
        .authenticate('ghost@prueba.local', PASSWORD)
        .catch(() => undefined);

      // THEN
      expect(bcrypt.compare).toHaveBeenCalledTimes(1);
    });
  });
});
