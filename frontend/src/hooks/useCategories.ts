'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { categoriesService } from '@/services/categories.service';
import { toErrorInfo } from '@/lib/errors';
import type { Category, SubCategory } from '@/types/category';

export function useCategories() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [subCategories, setSubCategories] = useState<SubCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const requestRef = useRef(0);

  useEffect(() => {
    let active = true;
    categoriesService
      .list()
      .then((data) => active && setCategories(data))
      .catch((err) => active && setError(toErrorInfo(err).messages.join('. ')))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, []);

  const loadSubCategories = useCallback(async (code: string) => {
    const request = ++requestRef.current;
    setSubCategories([]);
    if (!code) return;
    try {
      const data = await categoriesService.subCategories(code);
      if (request === requestRef.current) setSubCategories(data);
    } catch (err) {
      if (request === requestRef.current) setError(toErrorInfo(err).messages.join('. '));
    }
  }, []);

  return { categories, subCategories, loadSubCategories, loading, error };
}
