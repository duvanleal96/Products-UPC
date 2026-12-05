import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ConfirmDialog } from '@/components/ConfirmDialog';

const onConfirm = jest.fn();
const onCancel = jest.fn();

function renderDialog(open: boolean) {
  return render(
    <ConfirmDialog
      open={open}
      title="Eliminar producto"
      message="¿Desea eliminar?"
      onConfirm={onConfirm}
      onCancel={onCancel}
    />,
  );
}

describe('ConfirmDialog', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    localStorage.clear();
  });

  it('should not render anything when closed', () => {
    // GIVEN / WHEN
    renderDialog(false);

    // THEN
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('should render an accessible dialog with title and message when open', () => {
    // GIVEN / WHEN
    renderDialog(true);

    // THEN
    const dialog = screen.getByRole('dialog', { name: 'Eliminar producto' });
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    expect(dialog).toHaveAccessibleDescription('¿Desea eliminar?');
  });

  it('should focus the cancel button when opened', () => {
    // GIVEN / WHEN
    renderDialog(true);

    // THEN
    expect(screen.getByRole('button', { name: 'Cancelar' })).toHaveFocus();
  });

  it('should call onConfirm when confirm is clicked', async () => {
    // GIVEN
    const user = userEvent.setup();
    renderDialog(true);

    // WHEN
    await user.click(screen.getByRole('button', { name: 'Eliminar' }));

    // THEN
    expect(onConfirm).toHaveBeenCalledTimes(1);
    expect(onCancel).not.toHaveBeenCalled();
  });

  it('should call onCancel when cancel is clicked', async () => {
    // GIVEN
    const user = userEvent.setup();
    renderDialog(true);

    // WHEN
    await user.click(screen.getByRole('button', { name: 'Cancelar' }));

    // THEN
    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it('should call onCancel when Escape is pressed', async () => {
    // GIVEN
    const user = userEvent.setup();
    renderDialog(true);

    // WHEN
    await user.keyboard('{Escape}');

    // THEN
    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it('should keep focus trapped inside the dialog when tabbing', async () => {
    // GIVEN
    const user = userEvent.setup();
    renderDialog(true);

    // WHEN
    await user.tab(); // cancel -> confirm
    await user.tab(); // confirm -> wraps to cancel

    // THEN
    expect(screen.getByRole('button', { name: 'Cancelar' })).toHaveFocus();
  });
});
