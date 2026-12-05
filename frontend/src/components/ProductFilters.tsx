'use client';

import { Icon } from '@/components/Icon';
import type { ProductFilterValue } from '@/types/product';
import styles from './ProductFilters.module.css';

interface ProductFiltersProps {
  value: ProductFilterValue;
  categories: string[];
  onChange: (value: ProductFilterValue) => void;
}

export function ProductFilters({ value, categories, onChange }: ProductFiltersProps) {
  return (
    <div className={styles.filters}>
      <div className={`${styles.field} ${styles.search}`}>
        <label htmlFor="filter-text">Buscar por UPC o descripción</label>
        <div className={styles.control}>
          <span className={styles.lead}>
            <Icon name="search" size={16} />
          </span>
          <input
            id="filter-text"
            type="search"
            placeholder="Ej. 010433218194 o agua"
            value={value.text}
            onChange={(e) => onChange({ ...value, text: e.target.value })}
          />
          {value.text && (
            <button
              type="button"
              className={styles.clear}
              aria-label="Limpiar búsqueda"
              onClick={() => onChange({ ...value, text: '' })}
            >
              <Icon name="x" size={14} />
            </button>
          )}
        </div>
      </div>
      <div className={`${styles.field} ${styles.category}`}>
        <label htmlFor="filter-category">Categoría</label>
        <select
          id="filter-category"
          value={value.category}
          onChange={(e) => onChange({ ...value, category: e.target.value })}
        >
          <option value="">Todas</option>
          {categories.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}
