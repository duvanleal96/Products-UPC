'use client';

import Link from 'next/link';
import { formatUtc } from '@/lib/dates';
import type { Product } from '@/types/product';
import styles from './ProductTable.module.css';

interface ProductTableProps {
  items: Product[];
  canEdit: boolean;
  onDelete: (product: Product) => void;
}

export function ProductTable({ items, canEdit, onDelete }: ProductTableProps) {
  return (
    <div className={styles.wrapper}>
      <table className={styles.table}>
        <thead>
          <tr>
            <th scope="col">Descripción</th>
            <th scope="col">UPC</th>
            <th scope="col">Categoría</th>
            <th scope="col">SubCategoría</th>
            <th scope="col">Fecha de alta</th>
            <th scope="col">Fecha de modificación</th>
            <th scope="col">Acciones</th>
          </tr>
        </thead>
        <tbody>
          {items.length === 0 && (
            <tr>
              <td colSpan={7} className={styles.empty}>
                No hay productos para mostrar
              </td>
            </tr>
          )}
          {items.map((p) => (
            <tr key={p.id}>
              <td>{p.upcDescription ?? '—'}</td>
              <td className={styles.mono}>{p.upcCode}</td>
              <td>{p.categoryCode}</td>
              <td>{p.subCategoryCode}</td>
              <td>{formatUtc(p.dateAdded)}</td>
              <td>{formatUtc(p.updatedDate)}</td>
              <td className={styles.actions}>
                <Link href={`/products/${p.id}`} aria-label={`Ver detalle de ${p.upcCode}`}>
                  Ver
                </Link>
                {canEdit && (
                  <>
                    <Link href={`/products/${p.id}/edit`} aria-label={`Editar ${p.upcCode}`}>
                      Editar
                    </Link>
                    <button
                      type="button"
                      className={styles.delete}
                      aria-label={`Eliminar ${p.upcCode}`}
                      onClick={() => onDelete(p)}
                    >
                      Eliminar
                    </button>
                  </>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
