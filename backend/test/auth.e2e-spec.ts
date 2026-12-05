import { INestApplication, ValidationPipe } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import * as bcrypt from 'bcrypt';
import request from 'supertest';
import type { App } from 'supertest/types';
import { AuthModule } from '../src/auth/auth.module';
import { Role } from '../src/users/role.enum';
import { User } from '../src/users/user.entity';
import { UsersService } from '../src/users/users.service';

const JWT_SECRET = 'e2e-secret-'.padEnd(40, 'x');
const PASSWORD = 'Admin123!';
const ERROR_MESSAGE = 'Usuario o contraseña incorrectos';

describe('Auth (e2e)', () => {
  let app: INestApplication;
  let adminUser: User;
  const usersService = {
    findByUsername: jest.fn<Promise<User | null>, [string]>(),
  };

  beforeAll(async () => {
    adminUser = {
      id: 1,
      username: 'admin@prueba.local',
      passwordHash: await bcrypt.hash(PASSWORD, 4),
      role: Role.Admin,
    };
  });

  // A fresh app per test: the login throttle counter lives in each app instance.
  beforeEach(async () => {
    usersService.findByUsername.mockReset();
    usersService.findByUsername.mockImplementation((username) =>
      Promise.resolve(username === adminUser.username ? adminUser : null),
    );
    const moduleRef = await Test.createTestingModule({
      imports: [
        ConfigModule.forRoot({
          isGlobal: true,
          ignoreEnvFile: true,
          load: [() => ({ JWT_SECRET, JWT_EXPIRES_IN: '1h' })],
        }),
        AuthModule,
      ],
    })
      .overrideProvider(getRepositoryToken(User))
      .useValue({})
      .overrideProvider(UsersService)
      .useValue(usersService)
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
    await app.init();
  });

  afterEach(async () => {
    await app.close();
  });

  const http = (): App => app.getHttpServer() as App;

  const signToken = (secret: string): string =>
    new JwtService({ secret, signOptions: { expiresIn: '1h' } }).sign({
      sub: 1,
      username: adminUser.username,
      role: Role.Admin,
    });

  describe('GET /auth/login', () => {
    it('should return 200 with an accessToken and no-store cache', async () => {
      // GIVEN
      const query = { username: adminUser.username, password: PASSWORD };

      // WHEN
      const res = await request(http()).get('/auth/login').query(query);

      // THEN
      const body = res.body as { accessToken: string };
      expect(res.status).toBe(200);
      expect(typeof body.accessToken).toBe('string');
      expect(res.headers['cache-control']).toBe('no-store');
    });

    it('should return 400 when password is missing', async () => {
      // GIVEN
      const query = { username: adminUser.username };

      // WHEN
      const res = await request(http()).get('/auth/login').query(query);

      // THEN
      expect(res.status).toBe(400);
      expect(JSON.stringify(res.body)).toContain('password');
    });

    it('should return 400 when username is missing', async () => {
      // GIVEN
      const query = { password: PASSWORD };

      // WHEN
      const res = await request(http()).get('/auth/login').query(query);

      // THEN
      expect(res.status).toBe(400);
      expect(JSON.stringify(res.body)).toContain('username');
    });

    it('should return 401 when the password is wrong', async () => {
      // GIVEN
      const query = { username: adminUser.username, password: 'wrong' };

      // WHEN
      const res = await request(http()).get('/auth/login').query(query);

      // THEN
      const body = res.body as { message: string };
      expect(res.status).toBe(401);
      expect(body.message).toBe(ERROR_MESSAGE);
    });

    it('should return the same 401 body when the user does not exist', async () => {
      // GIVEN
      const wrongPassword = await request(http())
        .get('/auth/login')
        .query({ username: adminUser.username, password: 'wrong' });

      // WHEN
      const unknownUser = await request(http())
        .get('/auth/login')
        .query({ username: 'ghost@prueba.local', password: PASSWORD });

      // THEN
      expect(unknownUser.status).toBe(401);
      expect(unknownUser.body).toEqual(wrongPassword.body);
    });

    it('should ignore X-Jwt-Secret and sign with the server secret', async () => {
      // GIVEN
      const query = { username: adminUser.username, password: PASSWORD };

      // WHEN
      const login = await request(http())
        .get('/auth/login')
        .set('X-Jwt-Secret', 'other')
        .query(query);

      // THEN
      const { accessToken } = login.body as { accessToken: string };
      expect(login.status).toBe(200);
      await request(http())
        .get('/auth/me')
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);
    });
  });

  describe('POST /auth/login', () => {
    it('should return 200 with an accessToken', async () => {
      // GIVEN
      const body = { username: adminUser.username, password: PASSWORD };

      // WHEN
      const res = await request(http()).post('/auth/login').send(body);

      // THEN
      expect(res.status).toBe(200);
      expect(typeof (res.body as { accessToken: string }).accessToken).toBe(
        'string',
      );
    });

    it('should return 400 when password is missing', async () => {
      // GIVEN
      const body = { username: adminUser.username };

      // WHEN
      const res = await request(http()).post('/auth/login').send(body);

      // THEN
      expect(res.status).toBe(400);
    });
  });

  describe('GET /auth/me', () => {
    it('should return 401 without a token', async () => {
      // GIVEN / WHEN
      const res = await request(http()).get('/auth/me');

      // THEN
      expect(res.status).toBe(401);
    });

    it('should return 401 with a token signed with another secret', async () => {
      // GIVEN
      const token = signToken('another-secret-'.padEnd(40, 'y'));

      // WHEN
      const res = await request(http())
        .get('/auth/me')
        .set('Authorization', `Bearer ${token}`);

      // THEN
      expect(res.status).toBe(401);
    });

    it('should return 200 with id, username and role for a valid token', async () => {
      // GIVEN
      const token = signToken(JWT_SECRET);

      // WHEN
      const res = await request(http())
        .get('/auth/me')
        .set('Authorization', `Bearer ${token}`);

      // THEN
      expect(res.status).toBe(200);
      expect(res.body).toEqual({
        id: 1,
        username: 'admin@prueba.local',
        role: 'admin',
      });
    });
  });

  describe('login throttling', () => {
    it('should return 429 on the 6th login attempt within a minute', async () => {
      // GIVEN
      const body = { username: adminUser.username, password: 'wrong' };
      const statuses: number[] = [];

      // WHEN
      for (let i = 0; i < 6; i++) {
        const res = await request(http()).post('/auth/login').send(body);
        statuses.push(res.status);
      }

      // THEN
      expect(statuses).toEqual([401, 401, 401, 401, 401, 429]);
    });
  });
});
