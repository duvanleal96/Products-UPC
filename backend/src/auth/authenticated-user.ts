import { Role } from '../users/role.enum';

export interface AuthenticatedUser {
  id: number;
  username: string;
  role: Role;
}

export interface JwtPayload {
  sub: number;
  username: string;
  role: Role;
  iat?: number;
  exp?: number;
}
