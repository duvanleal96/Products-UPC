import { apiFetch } from '@/lib/api-client';
import type { Product, ProductInput } from '@/types/product';

export const productsService = {
  list(): Promise<Product[]> {
    return apiFetch<Product[]>('/products');
  },
  findByUpc(upcCode: string): Promise<Product | null> {
    return apiFetch<Product[]>(`/products?upcCode=${encodeURIComponent(upcCode)}`).then(
      (items) => items[0] ?? null,
    );
  },
  get(id: number | string): Promise<Product> {
    return apiFetch<Product>(`/products/${encodeURIComponent(String(id))}`);
  },
  create(data: ProductInput): Promise<Product> {
    return apiFetch<Product>('/products', { method: 'POST', body: JSON.stringify(data) });
  },
  update(id: number | string, data: ProductInput): Promise<Product> {
    return apiFetch<Product>(`/products/${encodeURIComponent(String(id))}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  },
  remove(id: number | string): Promise<void> {
    return apiFetch<void>(`/products/${encodeURIComponent(String(id))}`, { method: 'DELETE' });
  },
};
