import { apiFetch } from '@/lib/api-client';
import type { AuthUser, LoginResponse } from '@/types/auth';

export const authService = {
  login(username: string, password: string): Promise<LoginResponse> {
    return apiFetch<LoginResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    });
  },
  me(): Promise<AuthUser> {
    return apiFetch<AuthUser>('/auth/me');
  },
};
