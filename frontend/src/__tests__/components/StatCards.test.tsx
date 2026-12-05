import { render, screen, within } from '@testing-library/react';
import { StatCards } from '@/components/StatCards';
import type { Product } from '@/types/product';

function makeProduct(id: number, categoryCode: string, subCategoryCode: string): Product {
  return {
    id,
    upcCode: `0000000000${id}`,
    upcDescription: null,
    categoryCode,
    subCategoryCode,
    dateAdded: '2025-01-01T00:00:00Z',
    updatedDate: '2025-01-01T00:00:00Z',
    addedBy: 'admin',
    modifiedBy: 'admin',
  };
}

function valueOf(label: string): string | null {
  const card = screen.getByText(label).closest('li') as HTMLElement;
  return within(card).getAllByText(/^\d+$/)[0].textContent;
}

describe('StatCards', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should show product, category and subcategory totals ignoring duplicates', () => {
    // GIVEN
    const items = [
      makeProduct(1, 'BEB', 'AGU'),
      makeProduct(2, 'BEB', 'AGU'),
      makeProduct(3, 'BEB', 'JUG'),
      makeProduct(4, 'LAC', 'QUE'),
    ];

    // WHEN
    render(<StatCards items={items} />);

    // THEN
    expect(valueOf('Productos')).toBe('4');
    expect(valueOf('Categorías')).toBe('2');
    expect(valueOf('Subcategorías')).toBe('3');
  });

  it('should count the same subcategory code under different categories as distinct', () => {
    // GIVEN
    const items = [makeProduct(1, 'BEB', 'GEN'), makeProduct(2, 'LAC', 'GEN')];

    // WHEN
    render(<StatCards items={items} />);

    // THEN
    expect(valueOf('Subcategorías')).toBe('2');
  });

  it('should show zeros for an empty list', () => {
    // GIVEN / WHEN
    render(<StatCards items={[]} />);

    // THEN
    expect(valueOf('Productos')).toBe('0');
    expect(valueOf('Categorías')).toBe('0');
    expect(valueOf('Subcategorías')).toBe('0');
    expect(screen.getByRole('list', { name: 'Resumen del catálogo' })).toBeInTheDocument();
  });
});
