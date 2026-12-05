/**
 * patterns.ts — Patrones de referencia para frontend-developer (Next.js App Router).
 * NO se compila. Cada bloque indica su archivo destino.
 */

// ─── lib/env.ts ─────────────────────────────────────────────────────────────
export const env = {
  apiUrl: process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3000',
  // DECISIÓN S2: solo si la spec mantiene el header X-Jwt-Secret
  // jwtSecret: process.env.NEXT_PUBLIC_JWT_SECRET,
};

// ─── lib/session.ts — único acceso a localStorage ──────────────────────────
const TOKEN_KEY = 'accessToken';
export const session = {
  getToken: (): string | null => (typeof window === 'undefined' ? null : localStorage.getItem(TOKEN_KEY)),
  setToken: (t: string) => localStorage.setItem(TOKEN_KEY, t),
  clear: () => localStorage.removeItem(TOKEN_KEY),
};

// ─── lib/api-client.ts ──────────────────────────────────────────────────────
export class ApiError extends Error {
  constructor(public status: number, message: string, public details?: string[]) {
    super(message);
  }
  static async from(res: Response): Promise<ApiError> {
    const body = await res.json().catch(() => ({}));
    const msg = Array.isArray(body.message) ? body.message.join(', ') : body.message ?? res.statusText;
    return new ApiError(res.status, msg, Array.isArray(body.message) ? body.message : undefined);
  }
}

export async function apiFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = session.getToken();
  const res = await fetch(`${env.apiUrl}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...init.headers,
    },
  });
  if (res.status === 401) session.clear();
  if (!res.ok) throw await ApiError.from(res);
  return res.status === 204 ? (undefined as T) : ((await res.json()) as T);
}

// ─── types/product.ts ───────────────────────────────────────────────────────
export interface Product {
  id: number;
  upcCode: string;
  upcDescription: string | null;
  categoryCode: string;
  subCategoryCode: string;
  dateAdded: string; // ISO UTC
  updatedDate: string;
  addedBy: string;
  modifiedBy: string;
}
export type ProductInput = Pick<Product, 'upcCode' | 'upcDescription' | 'categoryCode' | 'subCategoryCode'>;

// ─── services/products.service.ts ───────────────────────────────────────────
export const productsService = {
  list: () => apiFetch<Product[]>('/products'),
  get: (id: number) => apiFetch<Product>(`/products/${id}`),
  create: (data: ProductInput) => apiFetch<Product>('/products', { method: 'POST', body: JSON.stringify(data) }),
  update: (id: number, data: ProductInput) =>
    apiFetch<Product>(`/products/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  // DECISIÓN S7: ruta de borrado
  remove: (id: number) => apiFetch<void>(`/products/${id}/delete`),
};

// ─── hooks/useProducts.ts ───────────────────────────────────────────────────
import { useCallback, useEffect, useState } from 'react';

export function useProducts() {
  const [items, setItems] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setItems(await productsService.list());
      setError(null);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Error inesperado');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const remove = async (id: number) => {
    await productsService.remove(id);
    await load();
  };

  return { items, loading, error, reload: load, remove };
}

// ─── Formulario: esquema zod (components/ProductForm.tsx) ───────────────────
import { z } from 'zod';
export const productSchema = z.object({
  upcCode: z.string().trim().min(1, 'El UPC es obligatorio').regex(/^\d{12}$/, 'El UPC debe tener 12 dígitos'),
  upcDescription: z.string().trim().max(255).optional(),
  categoryCode: z.string().min(1, 'La categoría es obligatoria'),
  subCategoryCode: z.string().min(1, 'La subcategoría es obligatoria'),
});
// HU-E3: al cambiar categoryCode → setValue('subCategoryCode', '') y recargar subcategorías.
