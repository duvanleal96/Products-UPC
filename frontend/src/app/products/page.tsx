'use client';

import { Suspense, useMemo, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { Navbar } from '@/components/Navbar';
import { Notice } from '@/components/Notice';
import { ProductFilters } from '@/components/ProductFilters';
import { ProductTable } from '@/components/ProductTable';
import { RequireAuth } from '@/components/RequireAuth';
import { useAuth } from '@/hooks/useAuth';
import { useProducts } from '@/hooks/useProducts';
import { filterProducts } from '@/lib/filterProducts';
import type { Product, ProductFilterValue } from '@/types/product';
import styles from './ProductsPage.module.css';

const NOTICES: Record<string, string> = {
  created: 'Producto creado',
  updated: 'Producto actualizado',
  deleted: 'Producto eliminado',
};

export default function ProductsPage() {
  return (
    <RequireAuth roles={['admin', 'manager']}>
      <Navbar />
      <Suspense fallback={null}>
        <ProductsView />
      </Suspense>
    </RequireAuth>
  );
}

function ProductsView() {
  const { isAdmin } = useAuth();
  const { items, loading, error, remove } = useProducts();
  const searchParams = useSearchParams();
  const [filter, setFilter] = useState<ProductFilterValue>({ text: '', category: '' });
  const [toDelete, setToDelete] = useState<Product | null>(null);
  const [deletedNotice, setDeletedNotice] = useState<string | null>(null);

  const categories = useMemo(
    () => Array.from(new Set(items.map((p) => p.categoryCode))).sort(),
    [items],
  );
  const filtered = useMemo(() => filterProducts(items, filter), [items, filter]);
  const notice = deletedNotice ?? NOTICES[searchParams.get('notice') ?? ''] ?? null;

  const confirmDelete = async () => {
    if (!toDelete) return;
    const id = toDelete.id;
    setToDelete(null);
    setDeletedNotice(null);
    if (await remove(id)) setDeletedNotice(NOTICES.deleted);
  };

  return (
    <main className={styles.container}>
      <header className={styles.header}>
        <h1 className={styles.title}>Catálogo de productos</h1>
        {isAdmin && (
          <Link href="/products/new" className={styles.primary}>
            Nuevo producto
          </Link>
        )}
      </header>
      <div className={styles.content}>
        {notice && <Notice type="success" message={notice} />}
        {error && <Notice type="error" message={error} />}
        {loading ? (
          <p role="status">Cargando…</p>
        ) : (
          <>
            <ProductFilters value={filter} categories={categories} onChange={setFilter} />
            <p className={styles.count} role="status">
              {filtered.length} {filtered.length === 1 ? 'resultado' : 'resultados'}
            </p>
            <ProductTable items={filtered} canEdit={isAdmin} onDelete={setToDelete} />
          </>
        )}
      </div>
      <ConfirmDialog
        open={toDelete !== null}
        title="Eliminar producto"
        message={
          toDelete
            ? `¿Desea eliminar el producto ${toDelete.upcCode}? Esta acción no se puede deshacer.`
            : ''
        }
        onConfirm={confirmDelete}
        onCancel={() => setToDelete(null)}
      />
    </main>
  );
}
