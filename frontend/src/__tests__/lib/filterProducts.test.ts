import { filterProducts } from '@/lib/filterProducts';
import type { Product } from '@/types/product';

function product(overrides: Partial<Product>): Product {
  return {
    id: 1,
    upcCode: '010433218194',
    upcDescription: 'Sparkling Water',
    categoryCode: 'BEV',
    subCategoryCode: 'WAT',
    dateAdded: '2024-01-01T00:00:00.000Z',
    updatedDate: '2024-01-02T00:00:00.000Z',
    addedBy: 'admin',
    modifiedBy: 'admin',
    ...overrides,
  };
}

const items: Product[] = [
  product({ id: 1 }),
  product({ id: 2, upcCode: '999999999999', upcDescription: 'Chocolate Bar', categoryCode: 'SNK' }),
  product({ id: 3, upcCode: '123456789012', upcDescription: null, categoryCode: 'SNK' }),
];

describe('filterProducts', () => {
  it('should return all items when the filter is empty', () => {
    // GIVEN
    const filter = { text: '', category: '' };

    // WHEN
    const result = filterProducts(items, filter);

    // THEN
    expect(result).toHaveLength(3);
  });

  it('should filter by UPC substring', () => {
    // GIVEN
    const filter = { text: '0433', category: '' };

    // WHEN
    const result = filterProducts(items, filter);

    // THEN
    expect(result.map((p) => p.id)).toEqual([1]);
  });

  it('should filter by description case-insensitively', () => {
    // GIVEN
    const filter = { text: 'cHoCoLaTe', category: '' };

    // WHEN
    const result = filterProducts(items, filter);

    // THEN
    expect(result.map((p) => p.id)).toEqual([2]);
  });

  it('should ignore surrounding whitespace in the text', () => {
    // GIVEN
    const filter = { text: '  sparkling  ', category: '' };

    // WHEN
    const result = filterProducts(items, filter);

    // THEN
    expect(result.map((p) => p.id)).toEqual([1]);
  });

  it('should filter by category', () => {
    // GIVEN
    const filter = { text: '', category: 'SNK' };

    // WHEN
    const result = filterProducts(items, filter);

    // THEN
    expect(result.map((p) => p.id)).toEqual([2, 3]);
  });

  it('should combine text and category filters', () => {
    // GIVEN
    const filter = { text: 'sparkling', category: 'SNK' };

    // WHEN
    const result = filterProducts(items, filter);

    // THEN
    expect(result).toEqual([]);
  });

  it('should match by UPC when the description is null', () => {
    // GIVEN
    const filter = { text: '123456', category: '' };

    // WHEN
    const result = filterProducts(items, filter);

    // THEN
    expect(result.map((p) => p.id)).toEqual([3]);
  });
});
