'use client';

import { useCallback, useEffect, useState } from 'react';
import { productsService } from '@/services/products.service';
import { toErrorInfo } from '@/lib/errors';
import type { Product } from '@/types/product';

export function useProducts() {
  const [items, setItems] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    try {
      const data = await productsService.list();
      setItems(data);
      setError(null);
    } catch (err) {
      const info = toErrorInfo(err);
      setError(info.messages.join('. ') + (info.errorId ? ` (errorId: ${info.errorId})` : ''));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void reload();
  }, [reload]);

  // Devuelve true si se eliminó; en caso contrario deja el mensaje en `error`.
  const remove = useCallback(
    async (id: number): Promise<boolean> => {
      try {
        await productsService.remove(id);
        await reload();
        return true;
      } catch (err) {
        const info = toErrorInfo(err);
        setError(info.messages.join('. ') + (info.errorId ? ` (errorId: ${info.errorId})` : ''));
        return false;
      }
    },
    [reload],
  );

  return { items, loading, error, reload, remove };
}
