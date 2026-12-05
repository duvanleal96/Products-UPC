import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Navbar } from '@/components/Navbar';
import { useAuth } from '@/hooks/useAuth';
import type { AuthContextValue } from '@/components/AuthProvider';
import type { Role } from '@/types/auth';

const replace = jest.fn();

jest.mock('next/navigation', () => ({
  useRouter: () => ({ replace, push: jest.fn() }),
}));
jest.mock('@/hooks/useAuth');

const mockedUseAuth = jest.mocked(useAuth);
const logout = jest.fn();

function mockUser(username: string, role: Role) {
  const value: AuthContextValue = {
    user: { id: 1, username, role },
    token: 'token',
    isAuthenticated: true,
    isAdmin: role === 'admin',
    loading: false,
    login: jest.fn(),
    logout,
  };
  mockedUseAuth.mockReturnValue(value);
}

describe('Navbar', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should show AD initials, username and admin badge for the admin user', () => {
    // GIVEN
    mockUser('admin@prueba.local', 'admin');

    // WHEN
    render(<Navbar />);

    // THEN
    expect(screen.getByText('AD')).toBeInTheDocument();
    expect(screen.getByText('admin@prueba.local')).toBeInTheDocument();
    expect(screen.getByText('admin')).toBeInTheDocument();
  });

  it('should show MA initials and manager badge for the manager user', () => {
    // GIVEN
    mockUser('manager@prueba.local', 'manager');

    // WHEN
    render(<Navbar />);

    // THEN
    expect(screen.getByText('MA')).toBeInTheDocument();
    expect(screen.getByText('manager')).toBeInTheDocument();
  });

  it('should derive initials from both parts of a dotted username', () => {
    // GIVEN
    mockUser('ana.perez@x.com', 'manager');

    // WHEN
    render(<Navbar />);

    // THEN
    expect(screen.getByText('AP')).toBeInTheDocument();
  });

  it('should call logout and redirect to login when clicking Cerrar sesión', async () => {
    // GIVEN
    mockUser('admin@prueba.local', 'admin');
    render(<Navbar />);

    // WHEN
    await userEvent.click(screen.getByRole('button', { name: 'Cerrar sesión' }));

    // THEN
    expect(logout).toHaveBeenCalledTimes(1);
    expect(replace).toHaveBeenCalledWith('/login');
  });

  it('should hide the user block but keep the logout button when there is no user', () => {
    // GIVEN
    mockedUseAuth.mockReturnValue({
      user: null,
      token: null,
      isAuthenticated: false,
      isAdmin: false,
      loading: false,
      login: jest.fn(),
      logout,
    });

    // WHEN
    render(<Navbar />);

    // THEN
    expect(screen.queryByText('AD')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Cerrar sesión' })).toBeInTheDocument();
  });
});
