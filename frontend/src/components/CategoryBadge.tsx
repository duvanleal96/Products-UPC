import styles from './CategoryBadge.module.css';

// Variantes de color por código de categoría; cualquier otro código usa el gris.
const VARIANTS: Record<string, string> = {
  BEB: styles.blue,
  BEV: styles.blue,
  LAC: styles.cyan,
  SNK: styles.amber,
  LIM: styles.violet,
  PAN: styles.orange,
};

export function CategoryBadge({ code }: { code: string }) {
  const variant = VARIANTS[code.toUpperCase()] ?? styles.gray;
  return <span className={`${styles.badge} ${variant}`}>{code}</span>;
}
