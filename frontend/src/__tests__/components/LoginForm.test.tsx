import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { LoginForm } from '@/components/LoginForm';

describe('LoginForm', () => {
  beforeEach(() => {
    localStorage.clear();
    jest.clearAllMocks();
  });

  it('should show required-field messages and not call onSubmit when empty', async () => {
    // GIVEN
    const onSubmit = jest.fn();
    render(<LoginForm onSubmit={onSubmit} />);

    // WHEN
    await userEvent.click(screen.getByRole('button', { name: 'Ingresar' }));

    // THEN
    expect(await screen.findByText('El usuario es obligatorio')).toBeInTheDocument();
    expect(screen.getByText('La contraseña es obligatoria')).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('should call onSubmit with username and password when input is valid', async () => {
    // GIVEN
    const onSubmit = jest.fn();
    render(<LoginForm onSubmit={onSubmit} />);

    // WHEN
    await userEvent.type(screen.getByLabelText('Usuario'), 'admin');
    await userEvent.type(screen.getByLabelText('Contraseña'), 'secret123');
    await userEvent.click(screen.getByRole('button', { name: 'Ingresar' }));

    // THEN
    await screen.findByRole('button', { name: 'Ingresar' });
    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(onSubmit.mock.calls[0][0]).toEqual({ username: 'admin', password: 'secret123' });
  });

  it('should keep the typed password and submit it after toggling visibility', async () => {
    // GIVEN
    const onSubmit = jest.fn();
    render(<LoginForm onSubmit={onSubmit} />);
    await userEvent.type(screen.getByLabelText('Usuario'), 'admin');
    await userEvent.type(screen.getByLabelText('Contraseña'), 'secret123');

    // WHEN
    await userEvent.click(screen.getByRole('button', { name: 'Mostrar contraseña' }));
    const visible = screen.getByLabelText('Contraseña');
    await userEvent.click(screen.getByRole('button', { name: 'Ingresar' }));

    // THEN
    expect(visible).toHaveAttribute('type', 'text');
    expect(visible).toHaveValue('secret123');
    await screen.findByRole('button', { name: 'Ingresar' });
    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(onSubmit.mock.calls[0][0]).toEqual({ username: 'admin', password: 'secret123' });
  });

  it('should render the API error passed via props with role alert', () => {
    // GIVEN
    const message = 'Credenciales inválidas';

    // WHEN
    render(<LoginForm onSubmit={jest.fn()} error={message} />);

    // THEN
    expect(screen.getByRole('alert')).toHaveTextContent(message);
  });

  it('should disable the submit button while loading', () => {
    // GIVEN / WHEN
    render(<LoginForm onSubmit={jest.fn()} loading />);

    // THEN
    expect(screen.getByRole('button', { name: 'Ingresando…' })).toBeDisabled();
  });
});
