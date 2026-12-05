'use client';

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
      <div className={styles.field}>
        <label htmlFor="filter-text">Buscar por UPC o descripción</label>
        <input
          id="filter-text"
          type="search"
          value={value.text}
          onChange={(e) => onChange({ ...value, text: e.target.value })}
        />
      </div>
      <div className={styles.field}>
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
