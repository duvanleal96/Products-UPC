export type Role = 'admin' | 'manager';

export interface AuthUser {
  id: number;
  username: string;
  role: Role;
}

export interface LoginResponse {
  accessToken: string;
}
