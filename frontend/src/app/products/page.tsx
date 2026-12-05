'use client';

import { Navbar } from '@/components/Navbar';
import { RequireAuth } from '@/components/RequireAuth';
import styles from './ProductsPage.module.css';

export default function ProductsPage() {
  return (
    <RequireAuth roles={['admin', 'manager']}>
      <Navbar />
      <main className={styles.container}>
        <h1 className={styles.title}>Catálogo de productos</h1>
        <div className={styles.content}>
          <p>El listado de productos estará disponible próximamente (HU-02).</p>
        </div>
      </main>
    </RequireAuth>
  );
}
