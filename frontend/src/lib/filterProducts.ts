import type { Product, ProductFilterValue } from '@/types/product';

export function filterProducts(items: Product[], filter: ProductFilterValue): Product[] {
  const text = filter.text.trim().toLowerCase();
  return items.filter((p) => {
    if (filter.category && p.categoryCode !== filter.category) return false;
    if (!text) return true;
    return (
      p.upcCode.toLowerCase().includes(text) ||
      (p.upcDescription ?? '').toLowerCase().includes(text)
    );
  });
}
