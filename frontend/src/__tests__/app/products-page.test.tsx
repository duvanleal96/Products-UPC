import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import ProductsPage from '@/app/products/page';
import type { AuthContextValue } from '@/components/AuthProvider';
import { useAuth } from '@/hooks/useAuth';
import { productsService } from '@/services/products.service';
import type { AuthUser } from '@/types/auth';
import type { Product } from '@/types/product';

const replace = jest.fn();
const push = jest.fn();
let searchParams = new URLSearchParams();

jest.mock('next/navigation', () => ({
  useRouter: () => ({ replace, push }),
  usePathname: () => '/products',
  useSearchParams: () => searchParams,
}));
jest.mock('@/hooks/useAuth');
jest.mock('@/services/products.service');

const mockedUseAuth = jest.mocked(useAuth);
const mockedProducts = jest.mocked(productsService);

function authState(user: AuthUser): AuthContextValue {
  return {
    user,
    token: 'jwt',
    isAuthenticated: true,
    isAdmin: user.role === 'admin',
    loading: false,
    login: jest.fn(),
    logout: jest.fn(),
  };
}

const admin: AuthUser = { id: 1, username: 'admin', role: 'admin' };
const manager: AuthUser = { id: 2, username: 'manager', role: 'manager' };

function product(id: number, upcCode: string, description: string, category: string): Product {
  return {
    id,
    upcCode,
    upcDescription: description,
    categoryCode: category,
    subCategoryCode: 'SUB',
    dateAdded: '2024-03-05T14:07:00.000Z',
    updatedDate: '2024-03-05T14:07:00.000Z',
    addedBy: 'admin',
    modifiedBy: 'admin',
  };
}

const products: Product[] = [
  product(1, '010433218194', 'Sparkling Water', 'BEV'),
  product(2, '999999999999', 'Chocolate Bar', 'SNK'),
];

describe('ProductsPage', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    localStorage.clear();
    searchParams = new URLSearchParams();
    mockedProducts.list.mockResolvedValue(products);
    mockedProducts.remove.mockResolvedValue(undefined);
  });

  it('should show products but no write actions to a manager', async () => {
    // GIVEN
    mockedUseAuth.mockReturnValue(authState(manager));

    // WHEN
    render(<ProductsPage />);

    // THEN
    expect(await screen.findByText('010433218194')).toBeInTheDocument();
    expect(screen.getByText('999999999999')).toBeInTheDocument();
    expect(screen.queryByText('Nuevo producto')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Eliminar/ })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /Editar/ })).not.toBeInTheDocument();
  });

  it('should show Nuevo producto, Editar and Eliminar to an admin', async () => {
    // GIVEN
    mockedUseAuth.mockReturnValue(authState(admin));

    // WHEN
    render(<ProductsPage />);

    // THEN
    expect(await screen.findByRole('link', { name: 'Nuevo producto' })).toHaveAttribute(
      'href',
      '/products/new',
    );
    expect(await screen.findAllByRole('button', { name: /Eliminar/ })).toHaveLength(2);
    expect(screen.getAllByRole('link', { name: /Editar/ })).toHaveLength(2);
  });

  it('should filter the list by text typed in the search box', async () => {
    // GIVEN
    mockedUseAuth.mockReturnValue(authState(manager));
    const user = userEvent.setup();
    render(<ProductsPage />);
    await screen.findByText('010433218194');

    // WHEN
    await user.type(screen.getByLabelText('Buscar por UPC o descripción'), 'choco');

    // THEN
    expect(screen.queryByText('010433218194')).not.toBeInTheDocument();
    expect(screen.getByText('999999999999')).toBeInTheDocument();
    expect(screen.getByText('1 resultado')).toBeInTheDocument();
  });

  it('should delete a product after the admin confirms the dialog', async () => {
    // GIVEN
    mockedUseAuth.mockReturnValue(authState(admin));
    const user = userEvent.setup();
    render(<ProductsPage />);
    await user.click(await screen.findByRole('button', { name: 'Eliminar 010433218194' }));

    // WHEN
    const dialog = await screen.findByRole('dialog');
    await user.click(
      Array.from(dialog.querySelectorAll('button')).find(
        (b) => b.textContent === 'Eliminar',
      ) as HTMLButtonElement,
    );

    // THEN
    expect(mockedProducts.remove).toHaveBeenCalledWith(1);
    expect(await screen.findByText('Producto eliminado')).toBeInTheDocument();
  });

  it('should show the error notice when loading fails', async () => {
    // GIVEN
    mockedUseAuth.mockReturnValue(authState(manager));
    mockedProducts.list.mockRejectedValue(new Error('network'));

    // WHEN
    render(<ProductsPage />);

    // THEN
    expect(await screen.findByRole('alert')).toBeInTheDocument();
  });
});
