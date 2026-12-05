// Plantilla — frontend/src/app/products/page.tsx (App Router, Client Component)
'use client';

import Link from 'next/link';
import { RequireAuth } from '@/components/RequireAuth';
import { ProductTable } from '@/components/ProductTable';
import { useAuth } from '@/hooks/useAuth';
import { useProducts } from '@/hooks/useProducts';
import styles from './ProductsPage.module.css';

export default function ProductsPage() {
  return (
    <RequireAuth>
      <ProductsView />
    </RequireAuth>
  );
}

function ProductsView() {
  const { isAdmin } = useAuth();
  const { items, loading, error, remove } = useProducts();

  if (loading) return <div className={styles.loading}>Cargando...</div>;

  return (
    <main className={styles.container}>
      <header className={styles.header}>
        <h1 className={styles.title}>Productos</h1>
        {isAdmin && (
          <Link href="/products/new" className={styles.primary}>
            Nuevo producto
          </Link>
        )}
      </header>
      {error && <p className={styles.error}>{error}</p>}
      <ProductTable items={items} canEdit={isAdmin} onDelete={remove} />
    </main>
  );
}
