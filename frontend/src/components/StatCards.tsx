import { Icon, type IconName } from '@/components/Icon';
import type { Product } from '@/types/product';
import styles from './StatCards.module.css';

interface StatCardsProps {
  items: Product[];
}

export function StatCards({ items }: StatCardsProps) {
  const categories = new Set(items.map((p) => p.categoryCode));
  const subCategories = new Set(items.map((p) => `${p.categoryCode}/${p.subCategoryCode}`));

  const stats: { label: string; value: number; icon: IconName; tone: string }[] = [
    { label: 'Productos', value: items.length, icon: 'box', tone: styles.indigo },
    { label: 'Categorías', value: categories.size, icon: 'tag', tone: styles.teal },
    { label: 'Subcategorías', value: subCategories.size, icon: 'layers', tone: styles.violet },
  ];

  return (
    <ul className={styles.grid} aria-label="Resumen del catálogo">
      {stats.map((s) => (
        <li key={s.label} className={styles.card}>
          <span className={`${styles.icon} ${s.tone}`}>
            <Icon name={s.icon} size={20} />
          </span>
          <div>
            <p className={styles.label}>{s.label}</p>
            <p className={styles.value}>{s.value}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}
