import { render, screen } from '@testing-library/react';
import { RequireAuth } from '@/components/RequireAuth';
import type { AuthContextValue } from '@/components/AuthProvider';
import { useAuth } from '@/hooks/useAuth';
import type { AuthUser } from '@/types/auth';

const replace = jest.fn();
const push = jest.fn();

jest.mock('next/navigation', () => ({
  useRouter: () => ({ replace, push }),
  usePathname: () => '/products',
}));
jest.mock('@/hooks/useAuth');

const mockedUseAuth = jest.mocked(useAuth);

function authState(user: AuthUser | null, loading = false): AuthContextValue {
  return {
    user,
    token: user ? 'jwt' : null,
    isAuthenticated: user !== null,
    isAdmin: user?.role === 'admin',
    loading,
    login: jest.fn(),
    logout: jest.fn(),
  };
}

describe('RequireAuth', () => {
  beforeEach(() => {
    localStorage.clear();
    jest.clearAllMocks();
  });

  it('should redirect to /login and hide children when there is no session', () => {
    // GIVEN
    mockedUseAuth.mockReturnValue(authState(null));

    // WHEN
    render(<RequireAuth><p>Secret</p></RequireAuth>);

    // THEN
    expect(replace).toHaveBeenCalledWith('/login');
    expect(screen.queryByText('Secret')).not.toBeInTheDocument();
  });

  it('should not redirect while the session is loading', () => {
    // GIVEN
    mockedUseAuth.mockReturnValue(authState(null, true));

    // WHEN
    render(<RequireAuth><p>Secret</p></RequireAuth>);

    // THEN
    expect(replace).not.toHaveBeenCalled();
    expect(screen.getByRole('status')).toBeInTheDocument();
    expect(screen.queryByText('Secret')).not.toBeInTheDocument();
  });

  it('should render children when authenticated', () => {
    // GIVEN
    mockedUseAuth.mockReturnValue(authState({ id: 1, username: 'admin', role: 'admin' }));

    // WHEN
    render(<RequireAuth><p>Secret</p></RequireAuth>);

    // THEN
    expect(screen.getByText('Secret')).toBeInTheDocument();
    expect(replace).not.toHaveBeenCalled();
  });

  it('should show a permission message when the role is not allowed', () => {
    // GIVEN
    mockedUseAuth.mockReturnValue(authState({ id: 2, username: 'manager', role: 'manager' }));

    // WHEN
    render(<RequireAuth roles={['admin']}><p>Secret</p></RequireAuth>);

    // THEN
    expect(screen.getByRole('alert')).toHaveTextContent('No tiene permisos');
    expect(screen.queryByText('Secret')).not.toBeInTheDocument();
  });
});
