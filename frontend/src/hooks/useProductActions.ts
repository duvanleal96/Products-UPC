'use client';

import { useCallback } from 'react';
import { productsService } from '@/services/products.service';
import type { Product, ProductInput } from '@/types/product';

// Acciones de escritura y verificación de UPC para formularios y detalle.
export function useProductActions() {
  const create = useCallback((data: ProductInput): Promise<Product> => productsService.create(data), []);
  const update = useCallback(
    (id: number | string, data: ProductInput): Promise<Product> => productsService.update(id, data),
    [],
  );
  const remove = useCallback((id: number | string): Promise<void> => productsService.remove(id), []);

  // true si el UPC pertenece a otro producto distinto de `excludeId` (D3).
  const upcExists = useCallback(async (upcCode: string, excludeId?: number): Promise<boolean> => {
    const found = await productsService.findByUpc(upcCode);
    return found !== null && found.id !== excludeId;
  }, []);

  return { create, update, remove, upcExists };
}
