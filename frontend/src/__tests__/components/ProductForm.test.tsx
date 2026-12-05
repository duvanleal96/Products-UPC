import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ProductForm } from '@/components/ProductForm';
import { categoriesService } from '@/services/categories.service';
import { productsService } from '@/services/products.service';
import type { Product } from '@/types/product';

jest.mock('next/navigation', () => ({
  useRouter: () => ({ push: jest.fn(), replace: jest.fn() }),
}));
jest.mock('@/services/categories.service');
jest.mock('@/services/products.service');

const mockedCategories = jest.mocked(categoriesService);
const mockedProducts = jest.mocked(productsService);
const onSubmit = jest.fn<Promise<void>, [unknown]>();

const existing: Product = {
  id: 5,
  upcCode: '010433218194',
  upcDescription: 'Sparkling Water',
  categoryCode: 'BEV',
  subCategoryCode: 'WAT',
  dateAdded: '2024-03-05T14:07:00.000Z',
  updatedDate: '2024-04-06T09:30:00.000Z',
  addedBy: 'admin',
  modifiedBy: 'manager',
};

function setupCatalog() {
  mockedCategories.list.mockResolvedValue([{ code: 'BEV' }, { code: 'SNK' }]);
  mockedCategories.subCategories.mockImplementation(async (code: string) =>
    code === 'BEV'
      ? [
          { code: 'WAT', categoryCode: 'BEV' },
          { code: 'JUI', categoryCode: 'BEV' },
        ]
      : [{ code: 'CHO', categoryCode: 'SNK' }],
  );
}

async function renderCreate() {
  const user = userEvent.setup();
  render(<ProductForm mode="create" onSubmit={onSubmit} />);
  await screen.findByRole('option', { name: 'BEV' });
  return user;
}

async function fillValid(user: ReturnType<typeof userEvent.setup>) {
  await user.type(screen.getByLabelText('UPC'), '010433218194');
  await user.selectOptions(screen.getByLabelText('Categoría'), 'BEV');
  await screen.findByRole('option', { name: 'WAT' });
  await user.selectOptions(screen.getByLabelText('SubCategoría'), 'WAT');
}

describe('ProductForm', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    localStorage.clear();
    onSubmit.mockResolvedValue(undefined);
    mockedProducts.findByUpc.mockResolvedValue(null);
    setupCatalog();
  });

  it('should show the three required messages and not submit when the form is empty', async () => {
    // GIVEN
    const user = await renderCreate();

    // WHEN
    await user.click(screen.getByRole('button', { name: 'Guardar' }));

    // THEN
    expect(await screen.findByText('upcCode es obligatorio')).toBeInTheDocument();
    expect(screen.getByText('categoryCode es obligatorio')).toBeInTheDocument();
    expect(screen.getByText('subCategoryCode es obligatorio')).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('should show the 12-digit message when the UPC has 11 digits', async () => {
    // GIVEN
    const user = await renderCreate();

    // WHEN
    await user.type(screen.getByLabelText('UPC'), '01043321819');
    await user.click(screen.getByRole('button', { name: 'Guardar' }));

    // THEN
    expect(await screen.findByText('upcCode debe tener exactamente 12 dígitos')).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('should show "El UPC ya existe" on blur when findByUpc returns another product', async () => {
    // GIVEN
    mockedProducts.findByUpc.mockResolvedValue(existing);
    const user = await renderCreate();

    // WHEN
    await user.type(screen.getByLabelText('UPC'), '010433218194');
    await user.tab();

    // THEN
    expect(await screen.findByText('El UPC ya existe')).toBeInTheDocument();
    expect(mockedProducts.findByUpc).toHaveBeenCalledWith('010433218194');
  });

  it('should not check duplicates on blur when the UPC format is invalid', async () => {
    // GIVEN
    const user = await renderCreate();

    // WHEN
    await user.type(screen.getByLabelText('UPC'), '123');
    await user.tab();

    // THEN
    expect(mockedProducts.findByUpc).not.toHaveBeenCalled();
  });

  it('should not call onSubmit when the UPC is duplicated', async () => {
    // GIVEN
    mockedProducts.findByUpc.mockResolvedValue(existing);
    const user = await renderCreate();
    await fillValid(user);

    // WHEN
    await user.click(screen.getByRole('button', { name: 'Guardar' }));

    // THEN
    expect(await screen.findByText('El UPC ya existe')).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('should load the subcategories of the selected category', async () => {
    // GIVEN
    const user = await renderCreate();

    // WHEN
    await user.selectOptions(screen.getByLabelText('Categoría'), 'BEV');

    // THEN
    expect(await screen.findByRole('option', { name: 'WAT' })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: 'JUI' })).toBeInTheDocument();
    expect(mockedCategories.subCategories).toHaveBeenCalledWith('BEV');
  });

  it('should clear the selected subcategory when the category changes', async () => {
    // GIVEN
    const user = await renderCreate();
    await user.selectOptions(screen.getByLabelText('Categoría'), 'BEV');
    await screen.findByRole('option', { name: 'WAT' });
    await user.selectOptions(screen.getByLabelText('SubCategoría'), 'WAT');
    expect(screen.getByLabelText('SubCategoría')).toHaveValue('WAT');

    // WHEN
    await user.selectOptions(screen.getByLabelText('Categoría'), 'SNK');

    // THEN
    await screen.findByRole('option', { name: 'CHO' });
    expect(screen.getByLabelText('SubCategoría')).toHaveValue('');
    expect(screen.queryByRole('option', { name: 'WAT' })).not.toBeInTheDocument();
  });

  it('should call onSubmit with exactly the allowed fields on a valid submit', async () => {
    // GIVEN
    const user = await renderCreate();
    await fillValid(user);
    await user.type(screen.getByLabelText('Descripción (opcional)'), '  Sparkling Water  ');

    // WHEN
    await user.click(screen.getByRole('button', { name: 'Guardar' }));

    // THEN
    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
    expect(onSubmit.mock.calls[0][0]).toStrictEqual({
      upcCode: '010433218194',
      upcDescription: 'Sparkling Water',
      categoryCode: 'BEV',
      subCategoryCode: 'WAT',
    });
  });

  it('should omit upcDescription when it is empty', async () => {
    // GIVEN
    const user = await renderCreate();
    await fillValid(user);

    // WHEN
    await user.click(screen.getByRole('button', { name: 'Guardar' }));

    // THEN
    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
    expect(onSubmit.mock.calls[0][0]).toStrictEqual({
      upcCode: '010433218194',
      categoryCode: 'BEV',
      subCategoryCode: 'WAT',
    });
  });

  it('should show the API error messages when onSubmit rejects', async () => {
    // GIVEN
    onSubmit.mockRejectedValue(new Error('boom'));
    const user = await renderCreate();
    await fillValid(user);

    // WHEN
    await user.click(screen.getByRole('button', { name: 'Guardar' }));

    // THEN
    expect(await screen.findByRole('alert')).toBeInTheDocument();
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });

  it('should not flag the own UPC as duplicate in edit mode', async () => {
    // GIVEN
    mockedProducts.findByUpc.mockResolvedValue(existing);
    const user = userEvent.setup();
    render(<ProductForm mode="edit" initial={existing} onSubmit={onSubmit} />);
    await waitFor(() => expect(screen.getByLabelText('SubCategoría')).toHaveValue('WAT'));
    expect(screen.getByLabelText('Categoría')).toHaveValue('BEV');

    // WHEN
    await user.click(screen.getByLabelText('UPC'));
    await user.tab();
    await user.click(screen.getByRole('button', { name: 'Guardar' }));

    // THEN
    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
    expect(screen.queryByText('El UPC ya existe')).not.toBeInTheDocument();
    expect(onSubmit.mock.calls[0][0]).toStrictEqual({
      upcCode: '010433218194',
      upcDescription: 'Sparkling Water',
      categoryCode: 'BEV',
      subCategoryCode: 'WAT',
    });
  });
});
