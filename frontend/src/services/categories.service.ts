import { apiFetch } from '@/lib/api-client';
import type { Category, SubCategory } from '@/types/category';

export const categoriesService = {
  list(): Promise<Category[]> {
    return apiFetch<Category[]>('/categories');
  },
  subCategories(code: string): Promise<SubCategory[]> {
    return apiFetch<SubCategory[]>(`/categories/${encodeURIComponent(code)}/subcategories`);
  },
};
