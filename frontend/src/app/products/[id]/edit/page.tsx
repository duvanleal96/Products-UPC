'use client';

import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { Icon } from '@/components/Icon';
import { Navbar } from '@/components/Navbar';
import { Notice } from '@/components/Notice';
import { ProductForm } from '@/components/ProductForm';
import { RequireAuth } from '@/components/RequireAuth';
import { useProduct } from '@/hooks/useProduct';
import { useProductActions } from '@/hooks/useProductActions';
import type { ProductInput } from '@/types/product';
import styles from '../../ProductsPage.module.css';

export default function EditProductPage() {
  return (
    <RequireAuth roles={['admin']}>
      <Navbar />
      <EditProductView />
    </RequireAuth>
  );
}

function EditProductView() {
  const params = useParams<{ id: string }>();
  const id = params.id;
  const router = useRouter();
  const { product, loading, error, notFound } = useProduct(id);
  const { update } = useProductActions();

  const handleSubmit = async (data: ProductInput) => {
    await update(id, data);
    router.push('/products?notice=updated');
  };

  return (
    <main className={styles.container}>
      {loading && <p role="status">Cargando…</p>}
      {!loading && notFound && (
        <>
          <Notice type="error" message="El producto no existe" />
          <Link href="/products" className={styles.link}>
            <Icon name="arrow-left" size={16} />
            Volver al listado
          </Link>
        </>
      )}
      {!loading && !notFound && error && <Notice type="error" message={error} />}
      {product && <ProductForm mode="edit" initial={product} onSubmit={handleSubmit} />}
    </main>
  );
}
