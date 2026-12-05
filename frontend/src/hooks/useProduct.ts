'use client';

import { useEffect, useState } from 'react';
import { productsService } from '@/services/products.service';
import { toErrorInfo } from '@/lib/errors';
import type { Product } from '@/types/product';

export function useProduct(id: string) {
  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    productsService
      .get(id)
      .then((data) => {
        if (!active) return;
        setProduct(data);
        setError(null);
        setNotFound(false);
      })
      .catch((err) => {
        if (!active) return;
        const info = toErrorInfo(err);
        setProduct(null);
        setNotFound(info.status === 404);
        setError(info.messages.join('. ') + (info.errorId ? ` (errorId: ${info.errorId})` : ''));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

  return { product, loading, error, notFound };
}
