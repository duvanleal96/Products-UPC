'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { CategoryBadge } from '@/components/CategoryBadge';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { Icon } from '@/components/Icon';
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
      <nav className={styles.breadcrumb} aria-label="Ruta de navegación">
        <Link href="/products">Productos</Link>
        <Icon name="arrow-right" size={14} />
        <span aria-current="page">{product ? product.upcCode : 'Detalle'}</span>
      </nav>
      <header className={styles.header}>
        <div>
          <h1 className={styles.title}>Detalle del producto</h1>
          {product && <p className={`${styles.subtitle} ${styles.mono}`}>{product.upcCode}</p>}
        </div>
        <div className={styles.buttons}>
          <Link href="/products" className={styles.secondary}>
            <Icon name="arrow-left" size={16} />
            Volver al listado
          </Link>
          {isAdmin && product && (
            <>
              <Link href={`/products/${product.id}/edit`} className={styles.primary}>
                <Icon name="edit" size={16} />
                Editar
              </Link>
              <button type="button" className={styles.danger} onClick={() => setConfirming(true)}>
                <Icon name="trash" size={16} />
                Eliminar
              </button>
            </>
          )}
        </div>
      </header>
      {(loading || notFound || error || deleteError) && (
        <div className={styles.notices}>
          {loading && <p role="status">Cargando…</p>}
          {!loading && notFound && <Notice type="error" message="El producto no existe" />}
          {!loading && !notFound && error && <Notice type="error" message={error} />}
          {deleteError && <Notice type="error" message={deleteError} />}
        </div>
      )}
      {product && (
        <div className={styles.sections}>
          <section className={styles.section}>
            <h2 className={styles.sectionTitle}>Identificación</h2>
            <dl className={styles.details}>
              <dt>ID</dt>
              <dd>{product.id}</dd>
              <dt>UPC</dt>
              <dd className={styles.mono}>{product.upcCode}</dd>
              <dt>Descripción</dt>
              <dd>{product.upcDescription ?? '—'}</dd>
            </dl>
          </section>
          <section className={styles.section}>
            <h2 className={styles.sectionTitle}>Clasificación</h2>
            <dl className={styles.details}>
              <dt>Categoría</dt>
              <dd>
                <CategoryBadge code={product.categoryCode} />
              </dd>
              <dt>SubCategoría</dt>
              <dd>{product.subCategoryCode}</dd>
            </dl>
          </section>
          <section className={`${styles.section} ${styles.sectionWide}`}>
            <h2 className={styles.sectionTitle}>Auditoría</h2>
            <dl className={styles.details}>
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
          </section>
        </div>
      )}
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
