// Plantilla — frontend/src/__tests__/app/products.test.tsx (Jest + React Testing Library)
import { render, screen, waitFor } from '@testing-library/react';
import ProductsPage from '@/app/products/page';
import { productsService } from '@/services/products.service';
import { useAuth } from '@/hooks/useAuth';

jest.mock('next/navigation', () => ({ useRouter: () => ({ push: jest.fn(), replace: jest.fn() }) }));
jest.mock('@/services/products.service');
jest.mock('@/hooks/useAuth');

const product = {
  id: 1,
  upcCode: '010433218194',
  upcDescription: 'Agua Mineral 1.5L',
  categoryCode: 'BEB',
  subCategoryCode: 'BEB-AGU',
  dateAdded: '2026-03-10T15:20:00Z',
  updatedDate: '2026-04-02T18:45:00Z',
  addedBy: 'mrivera',
  modifiedBy: 'mrivera',
};

describe('ProductsPage', () => {
  beforeEach(() => {
    jest.mocked(productsService.list).mockResolvedValue([product]);
  });

  it('renders the product list with the UPC keeping leading zeros', async () => {
    // GIVEN
    jest.mocked(useAuth).mockReturnValue({ isAuthenticated: true, isAdmin: true } as never);
    // WHEN
    render(<ProductsPage />);
    // THEN
    expect(await screen.findByText('010433218194')).toBeInTheDocument();
  });

  it('hides create/edit/delete actions for manager', async () => {
    // GIVEN
    jest.mocked(useAuth).mockReturnValue({ isAuthenticated: true, isAdmin: false } as never);
    // WHEN
    render(<ProductsPage />);
    // THEN
    await waitFor(() => expect(screen.queryByText(/nuevo producto/i)).not.toBeInTheDocument());
    expect(screen.queryByRole('button', { name: /eliminar/i })).not.toBeInTheDocument();
  });
});
