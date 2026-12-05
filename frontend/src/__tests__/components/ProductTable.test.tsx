import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ProductTable } from '@/components/ProductTable';
import type { Product } from '@/types/product';

const onDelete = jest.fn();

const sample: Product = {
  id: 7,
  upcCode: '010433218194',
  upcDescription: 'Sparkling Water',
  categoryCode: 'BEV',
  subCategoryCode: 'WAT',
  dateAdded: '2024-03-05T14:07:00.000Z',
  updatedDate: '2024-04-06T09:30:00.000Z',
  addedBy: 'admin',
  modifiedBy: 'admin',
};

describe('ProductTable', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    localStorage.clear();
  });

  it('should render the data columns', () => {
    // GIVEN / WHEN
    render(<ProductTable items={[sample]} canEdit={false} onDelete={onDelete} />);

    // THEN
    ['Descripción', 'UPC', 'Categoría', 'SubCategoría', 'Fecha de alta', 'Fecha de modificación'].forEach(
      (name) => expect(screen.getByRole('columnheader', { name })).toBeInTheDocument(),
    );
  });

  it('should show the UPC with its leading zero and dates formatted in UTC', () => {
    // GIVEN / WHEN
    render(<ProductTable items={[sample]} canEdit={false} onDelete={onDelete} />);

    // THEN
    const row = screen.getByText('010433218194').closest('tr') as HTMLElement;
    expect(within(row).getByText('Sparkling Water')).toBeInTheDocument();
    expect(within(row).getByText('BEV')).toBeInTheDocument();
    expect(within(row).getByText('WAT')).toBeInTheDocument();
    expect(within(row).getByText('2024-03-05 14:07 UTC')).toBeInTheDocument();
    expect(within(row).getByText('2024-04-06 09:30 UTC')).toBeInTheDocument();
  });

  it('should show a dash when the description is null', () => {
    // GIVEN
    const item: Product = { ...sample, upcDescription: null };

    // WHEN
    render(<ProductTable items={[item]} canEdit={false} onDelete={onDelete} />);

    // THEN
    expect(screen.getByText('—')).toBeInTheDocument();
  });

  it('should show an empty message when there are no items', () => {
    // GIVEN / WHEN
    render(<ProductTable items={[]} canEdit onDelete={onDelete} />);

    // THEN
    expect(screen.getByText('No hay productos para mostrar')).toBeInTheDocument();
  });

  it('should hide Editar and Eliminar when canEdit is false', () => {
    // GIVEN / WHEN
    render(<ProductTable items={[sample]} canEdit={false} onDelete={onDelete} />);

    // THEN
    expect(screen.queryByText('Editar')).not.toBeInTheDocument();
    expect(screen.queryByText('Eliminar')).not.toBeInTheDocument();
    expect(screen.getByText('Ver')).toBeInTheDocument();
  });

  it('should show Editar with its link when canEdit is true', () => {
    // GIVEN / WHEN
    render(<ProductTable items={[sample]} canEdit onDelete={onDelete} />);

    // THEN
    expect(screen.getByRole('link', { name: 'Editar 010433218194' })).toHaveAttribute(
      'href',
      '/products/7/edit',
    );
  });

  it('should call onDelete with the product when Eliminar is clicked', async () => {
    // GIVEN
    const user = userEvent.setup();
    render(<ProductTable items={[sample]} canEdit onDelete={onDelete} />);

    // WHEN
    await user.click(screen.getByRole('button', { name: 'Eliminar 010433218194' }));

    // THEN
    expect(onDelete).toHaveBeenCalledTimes(1);
    expect(onDelete).toHaveBeenCalledWith(sample);
  });
});
