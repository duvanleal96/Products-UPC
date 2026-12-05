import { act, render, renderHook, waitFor } from '@testing-library/react';
import { AuthProvider } from '@/components/AuthProvider';
import { ApiError } from '@/lib/api-client';
import { useAuth } from '@/hooks/useAuth';
import { authService } from '@/services/auth.service';
import type { AuthUser } from '@/types/auth';

jest.mock('@/services/auth.service');

const mockedAuth = jest.mocked(authService);

const admin: AuthUser = { id: 1, username: 'admin', role: 'admin' };
const manager: AuthUser = { id: 2, username: 'manager', role: 'manager' };

const wrapper = ({ children }: { children: React.ReactNode }) => (
  <AuthProvider>{children}</AuthProvider>
);

describe('AuthProvider / useAuth', () => {
  beforeEach(() => {
    localStorage.clear();
    jest.clearAllMocks();
  });

  it('should start unauthenticated and not loading when there is no stored token', async () => {
    // GIVEN / WHEN
    const { result } = renderHook(() => useAuth(), { wrapper });

    // THEN
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.isAuthenticated).toBe(false);
    expect(mockedAuth.me).not.toHaveBeenCalled();
  });

  it('should store the token and expose an admin user after login', async () => {
    // GIVEN
    mockedAuth.login.mockResolvedValue({ accessToken: 'jwt-admin' });
    mockedAuth.me.mockResolvedValue(admin);
    const { result } = renderHook(() => useAuth(), { wrapper });
    await waitFor(() => expect(result.current.loading).toBe(false));

    // WHEN
    await act(async () => {
      await result.current.login('admin', 'secret');
    });

    // THEN
    expect(localStorage.getItem('accessToken')).toBe('jwt-admin');
    expect(result.current.user).toEqual(admin);
    expect(result.current.isAuthenticated).toBe(true);
    expect(result.current.isAdmin).toBe(true);
  });

  it('should expose isAdmin false for a manager', async () => {
    // GIVEN
    mockedAuth.login.mockResolvedValue({ accessToken: 'jwt-manager' });
    mockedAuth.me.mockResolvedValue(manager);
    const { result } = renderHook(() => useAuth(), { wrapper });
    await waitFor(() => expect(result.current.loading).toBe(false));

    // WHEN
    await act(async () => {
      await result.current.login('manager', 'secret');
    });

    // THEN
    expect(result.current.isAuthenticated).toBe(true);
    expect(result.current.isAdmin).toBe(false);
  });

  it('should clear the token and rethrow when me() fails right after login', async () => {
    // GIVEN
    mockedAuth.login.mockResolvedValue({ accessToken: 'jwt' });
    mockedAuth.me.mockRejectedValue(new ApiError(500, 'boom'));
    const { result } = renderHook(() => useAuth(), { wrapper });
    await waitFor(() => expect(result.current.loading).toBe(false));

    // WHEN
    let caught: unknown;
    await act(async () => {
      caught = await result.current.login('admin', 'secret').catch((e: unknown) => e);
    });

    // THEN
    expect(caught).toMatchObject({ status: 500 });
    expect(localStorage.getItem('accessToken')).toBeNull();
    expect(result.current.isAuthenticated).toBe(false);
  });

  it('should remove the token and the user on logout', async () => {
    // GIVEN
    localStorage.setItem('accessToken', 'jwt-admin');
    mockedAuth.me.mockResolvedValue(admin);
    const { result } = renderHook(() => useAuth(), { wrapper });
    await waitFor(() => expect(result.current.isAuthenticated).toBe(true));

    // WHEN
    act(() => {
      result.current.logout();
    });

    // THEN
    expect(localStorage.getItem('accessToken')).toBeNull();
    expect(result.current.user).toBeNull();
    expect(result.current.isAuthenticated).toBe(false);
  });

  it('should restore the user on mount when a token is stored and me() succeeds', async () => {
    // GIVEN
    localStorage.setItem('accessToken', 'jwt-admin');
    mockedAuth.me.mockResolvedValue(admin);

    // WHEN
    const { result } = renderHook(() => useAuth(), { wrapper });

    // THEN
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.user).toEqual(admin);
    expect(result.current.token).toBe('jwt-admin');
    expect(result.current.isAuthenticated).toBe(true);
  });

  it('should clear the session when me() rejects with 401 on mount', async () => {
    // GIVEN
    localStorage.setItem('accessToken', 'expired');
    mockedAuth.me.mockRejectedValue(new ApiError(401, 'Unauthorized'));

    // WHEN
    const { result } = renderHook(() => useAuth(), { wrapper });

    // THEN
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(localStorage.getItem('accessToken')).toBeNull();
    expect(result.current.user).toBeNull();
    expect(result.current.isAuthenticated).toBe(false);
  });

  it('should throw when useAuth is used outside of AuthProvider', () => {
    // GIVEN
    const spy = jest.spyOn(console, 'error').mockImplementation(() => undefined);

    // WHEN / THEN
    expect(() => render(<Probe />)).toThrow('useAuth debe usarse dentro de <AuthProvider>');
    spy.mockRestore();
  });
});

function Probe() {
  useAuth();
  return null;
}
