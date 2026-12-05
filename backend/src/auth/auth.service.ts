import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { User } from '../users/user.entity';
import { UsersService } from '../users/users.service';
import { JwtPayload } from './authenticated-user';

export const INVALID_CREDENTIALS_MESSAGE = 'Usuario o contraseña incorrectos';

// Valid bcrypt hash (cost 10) of a random string; compared against when the
// user does not exist so both failure paths take about the same time.
const DUMMY_HASH =
  '$2b$10$VDNoP6vcNqf5wW7ME7w1luWZqWmeiJLONcqLzeWbHKfVL2/Qs3EEq';

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
  ) {}

  async validateUser(username: string, password: string): Promise<User> {
    const user = await this.usersService.findByUsername(username);
    const matches = await bcrypt.compare(
      password,
      user?.passwordHash ?? DUMMY_HASH,
    );
    if (!user || !matches) {
      throw new UnauthorizedException(INVALID_CREDENTIALS_MESSAGE);
    }
    return user;
  }

  async login(user: User): Promise<{ accessToken: string }> {
    const payload: JwtPayload = {
      sub: user.id,
      username: user.username,
      role: user.role,
    };
    return { accessToken: await this.jwtService.signAsync(payload) };
  }

  async authenticate(
    username: string,
    password: string,
  ): Promise<{ accessToken: string }> {
    return this.login(await this.validateUser(username, password));
  }
}
