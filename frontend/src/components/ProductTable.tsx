'use client';

import Link from 'next/link';
import { CategoryBadge } from '@/components/CategoryBadge';
import { Icon } from '@/components/Icon';
import { formatUtc } from '@/lib/dates';
import type { Product } from '@/types/product';
import styles from './ProductTable.module.css';

interface ProductTableProps {
  items: Product[];
  canEdit: boolean;
  onDelete: (product: Product) => void;
  loading?: boolean;
}

const SKELETON_ROWS = 6;

export function ProductTable({ items, canEdit, onDelete, loading = false }: ProductTableProps) {
  return (
    <div className={styles.wrapper}>
      <table className={styles.table} aria-busy={loading}>
        <thead>
          <tr>
            <th scope="col">Descripción</th>
            <th scope="col">UPC</th>
            <th scope="col">Categoría</th>
            <th scope="col">SubCategoría</th>
            <th scope="col">Fecha de alta</th>
            <th scope="col">Fecha de modificación</th>
            <th scope="col" className={styles.actionsHead}>
              Acciones
            </th>
          </tr>
        </thead>
        <tbody>
          {loading &&
            Array.from({ length: SKELETON_ROWS }, (_, i) => (
              <tr key={`sk-${i}`} className={styles.skeletonRow} aria-hidden="true">
                {Array.from({ length: 7 }, (_, j) => (
                  <td key={j}>
                    <span className={styles.skeleton} />
                  </td>
                ))}
              </tr>
            ))}
          {!loading && items.length === 0 && (
            <tr className={styles.emptyRow}>
              <td colSpan={7} className={styles.empty}>
                <span className={styles.emptyIcon}>
                  <Icon name="inbox" size={28} />
                </span>
                <p className={styles.emptyTitle}>No hay productos para mostrar</p>
                <p className={styles.emptyHint}>Pruebe con otra búsqueda o cambie la categoría.</p>
              </td>
            </tr>
          )}
          {!loading &&
            items.map((p) => (
              <tr key={p.id} className={styles.row}>
                <td data-label="Descripción" className={styles.description}>
                  {p.upcDescription ?? '—'}
                </td>
                <td data-label="UPC" className={styles.mono}>
                  {p.upcCode}
                </td>
                <td data-label="Categoría">
                  <CategoryBadge code={p.categoryCode} />
                </td>
                <td data-label="SubCategoría" className={styles.sub}>
                  {p.subCategoryCode}
                </td>
                <td data-label="Fecha de alta" className={styles.date}>
                  {formatUtc(p.dateAdded)}
                </td>
                <td data-label="Fecha de modificación" className={styles.date}>
                  {formatUtc(p.updatedDate)}
                </td>
                <td className={styles.actionsCell}>
                  <div className={styles.actions}>
                    <Link
                      href={`/products/${p.id}`}
                      className={styles.action}
                      aria-label={`Ver detalle de ${p.upcCode}`}
                      title="Ver detalle"
                    >
                      <Icon name="view" size={16} />
                      <span className="sr-only">Ver</span>
                    </Link>
                    {canEdit && (
                      <>
                        <Link
                          href={`/products/${p.id}/edit`}
                          className={styles.action}
                          aria-label={`Editar ${p.upcCode}`}
                          title="Editar"
                        >
                          <Icon name="edit" size={16} />
                          <span className="sr-only">Editar</span>
                        </Link>
                        <button
                          type="button"
                          className={`${styles.action} ${styles.delete}`}
                          aria-label={`Eliminar ${p.upcCode}`}
                          title="Eliminar"
                          onClick={() => onDelete(p)}
                        >
                          <Icon name="trash" size={16} />
                          <span className="sr-only">Eliminar</span>
                        </button>
                      </>
                    )}
                  </div>
                </td>
              </tr>
            ))}
        </tbody>
      </table>
    </div>
  );
}
