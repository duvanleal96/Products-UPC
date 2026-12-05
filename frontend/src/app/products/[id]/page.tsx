'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { Navbar } from '@/components/Navbar';
import { Notice } from '@/components/Notice';
import { RequireAuth } from '@/components/RequireAuth';
import { useAuth } from '@/hooks/useAuth';
import { useProduct } from '@/hooks/useProduct';
import { useProductActions } from '@/hooks/useProductActions';
import { formatUtc } from '@/lib/dates';
import { toErrorInfo } from '@/lib/errors';
import styles from '../ProductsPage.module.css';

export default function ProductDetailPage() {
  return (
    <RequireAuth roles={['admin', 'manager']}>
      <Navbar />
      <ProductDetailView />
    </RequireAuth>
  );
}

function ProductDetailView() {
  const params = useParams<{ id: string }>();
  const id = params.id;
  const router = useRouter();
  const { isAdmin } = useAuth();
  const { product, loading, error, notFound } = useProduct(id);
  const { remove } = useProductActions();
  const [confirming, setConfirming] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const confirmDelete = async () => {
    setConfirming(false);
    try {
      await remove(id);
      router.push('/products?notice=deleted');
    } catch (err) {
      const info = toErrorInfo(err);
      setDeleteError(info.messages.join('. ') + (info.errorId ? ` (errorId: ${info.errorId})` : ''));
    }
  };

  return (
    <main className={styles.container}>
      <header className={styles.header}>
        <h1 className={styles.title}>Detalle del producto</h1>
        <Link href="/products" className={styles.link}>
          Volver al listado
        </Link>
      </header>
      <div className={styles.content}>
        {loading && <p role="status">Cargando…</p>}
        {!loading && notFound && <Notice type="error" message="El producto no existe" />}
        {!loading && !notFound && error && <Notice type="error" message={error} />}
        {deleteError && <Notice type="error" message={deleteError} />}
        {product && (
          <>
            <dl className={styles.details}>
              <dt>ID</dt>
              <dd>{product.id}</dd>
              <dt>UPC</dt>
              <dd className={styles.mono}>{product.upcCode}</dd>
              <dt>Descripción</dt>
              <dd>{product.upcDescription ?? '—'}</dd>
              <dt>Categoría</dt>
              <dd>{product.categoryCode}</dd>
              <dt>SubCategoría</dt>
              <dd>{product.subCategoryCode}</dd>
              <dt>Fecha de alta</dt>
              <dd>
                {formatUtc(product.dateAdded)} <span className={styles.iso}>({product.dateAdded})</span>
              </dd>
              <dt>Fecha de modificación</dt>
              <dd>
                {formatUtc(product.updatedDate)}{' '}
                <span className={styles.iso}>({product.updatedDate})</span>
              </dd>
              <dt>Creado por</dt>
              <dd>{product.addedBy}</dd>
              <dt>Modificado por</dt>
              <dd>{product.modifiedBy}</dd>
            </dl>
            {isAdmin && (
              <div className={styles.buttons}>
                <Link href={`/products/${product.id}/edit`} className={styles.secondary}>
                  Editar
                </Link>
                <button type="button" className={styles.danger} onClick={() => setConfirming(true)}>
                  Eliminar
                </button>
              </div>
            )}
          </>
        )}
      </div>
      <ConfirmDialog
        open={confirming}
        title="Eliminar producto"
        message={
          product
            ? `¿Desea eliminar el producto ${product.upcCode}? Esta acción no se puede deshacer.`
            : ''
        }
        onConfirm={confirmDelete}
        onCancel={() => setConfirming(false)}
      />
    </main>
  );
}
