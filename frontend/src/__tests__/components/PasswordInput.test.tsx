import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useForm } from 'react-hook-form';
import { PasswordInput } from '@/components/PasswordInput';

function getInput(): HTMLInputElement {
  return screen.getByLabelText('Contraseña') as HTMLInputElement;
}

function capsKeyDown(input: HTMLElement, capsOn: boolean) {
  // React's synthetic getModifierState reads the native modifier flags, so use modifierCapsLock.
  fireEvent.keyDown(input, { key: 'A', modifierCapsLock: capsOn });
}

function RhfHarness({ onValid }: { onValid: (v: { password: string }) => void }) {
  const { register, handleSubmit } = useForm<{ password: string }>();
  return (
    <form onSubmit={handleSubmit(onValid)}>
      <label htmlFor="pw">Contraseña</label>
      <PasswordInput id="pw" {...register('password')} />
      <button type="submit">Enviar</button>
    </form>
  );
}

describe('PasswordInput', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  const renderInput = () =>
    render(
      <>
        <label htmlFor="pw">Contraseña</label>
        <PasswordInput id="pw" />
      </>,
    );

  it('should render hidden by default with an unpressed toggle', () => {
    // GIVEN / WHEN
    renderInput();

    // THEN
    expect(getInput()).toHaveAttribute('type', 'password');
    const toggle = screen.getByRole('button', { name: 'Mostrar contraseña' });
    expect(toggle).toHaveAttribute('aria-pressed', 'false');
  });

  it('should reveal the text and update the toggle when clicked', async () => {
    // GIVEN
    renderInput();
    await userEvent.type(getInput(), 'secret123');

    // WHEN
    await userEvent.click(screen.getByRole('button', { name: 'Mostrar contraseña' }));

    // THEN
    expect(getInput()).toHaveAttribute('type', 'text');
    expect(getInput()).toHaveValue('secret123');
    const toggle = screen.getByRole('button', { name: 'Ocultar contraseña' });
    expect(toggle).toHaveAttribute('aria-pressed', 'true');
  });

  it('should hide the text again when the toggle is clicked twice', async () => {
    // GIVEN
    renderInput();

    // WHEN
    await userEvent.click(screen.getByRole('button', { name: 'Mostrar contraseña' }));
    await userEvent.click(screen.getByRole('button', { name: 'Ocultar contraseña' }));

    // THEN
    expect(getInput()).toHaveAttribute('type', 'password');
    expect(screen.getByRole('button', { name: 'Mostrar contraseña' })).toHaveAttribute(
      'aria-pressed',
      'false',
    );
  });

  it('should render the toggle as type button and not submit the enclosing form', async () => {
    // GIVEN
    const onSubmit = jest.fn((e: React.FormEvent) => e.preventDefault());
    render(
      <form onSubmit={onSubmit}>
        <label htmlFor="pw">Contraseña</label>
        <PasswordInput id="pw" />
      </form>,
    );
    const toggle = screen.getByRole('button', { name: 'Mostrar contraseña' });

    // WHEN
    await userEvent.click(toggle);

    // THEN
    expect(toggle).toHaveAttribute('type', 'button');
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('should show the Caps Lock warning when the modifier is active', () => {
    // GIVEN
    renderInput();
    expect(screen.queryByText('Bloq Mayús está activado')).not.toBeInTheDocument();

    // WHEN
    capsKeyDown(getInput(), true);

    // THEN
    expect(screen.getByText('Bloq Mayús está activado')).toBeInTheDocument();
    expect(screen.getByRole('status')).toBeInTheDocument();
  });

  it('should hide the Caps Lock warning when the modifier turns off', () => {
    // GIVEN
    renderInput();
    capsKeyDown(getInput(), true);

    // WHEN
    capsKeyDown(getInput(), false);

    // THEN
    expect(screen.queryByText('Bloq Mayús está activado')).not.toBeInTheDocument();
  });

  it('should hide the Caps Lock warning on blur', () => {
    // GIVEN
    renderInput();
    capsKeyDown(getInput(), true);

    // WHEN
    fireEvent.blur(getInput());

    // THEN
    expect(screen.queryByText('Bloq Mayús está activado')).not.toBeInTheDocument();
  });

  it('should call consumer onKeyDown and onBlur handlers', () => {
    // GIVEN
    const onKeyDown = jest.fn();
    const onBlur = jest.fn();
    render(
      <>
        <label htmlFor="pw">Contraseña</label>
        <PasswordInput id="pw" onKeyDown={onKeyDown} onBlur={onBlur} />
      </>,
    );

    // WHEN
    capsKeyDown(getInput(), false);
    fireEvent.blur(getInput());

    // THEN
    expect(onKeyDown).toHaveBeenCalledTimes(1);
    expect(onBlur).toHaveBeenCalledTimes(1);
  });

  it('should mark the input as invalid when invalid prop is set', () => {
    // GIVEN / WHEN
    render(
      <>
        <label htmlFor="pw">Contraseña</label>
        <PasswordInput id="pw" invalid />
      </>,
    );

    // THEN
    expect(getInput()).toHaveAttribute('aria-invalid', 'true');
  });

  it('should forward the ref so react-hook-form submits the typed value', async () => {
    // GIVEN
    const onValid = jest.fn();
    render(<RhfHarness onValid={onValid} />);

    // WHEN
    await userEvent.type(getInput(), 'hunter2');
    await userEvent.click(screen.getByRole('button', { name: 'Mostrar contraseña' }));
    await userEvent.click(screen.getByRole('button', { name: 'Enviar' }));

    // THEN
    await screen.findByRole('button', { name: 'Enviar' });
    expect(onValid).toHaveBeenCalledTimes(1);
    expect(onValid.mock.calls[0][0]).toEqual({ password: 'hunter2' });
  });
});
