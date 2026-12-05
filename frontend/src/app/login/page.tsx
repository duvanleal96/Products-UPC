'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Icon } from '@/components/Icon';
import { LoginForm, type LoginFormValues } from '@/components/LoginForm';
import { useAuth } from '@/hooks/useAuth';
import { ApiError } from '@/lib/api-client';
import styles from './LoginPage.module.css';

export default function LoginPage() {
  const { isAuthenticated, loading, login } = useAuth();
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!loading && isAuthenticated) router.replace('/products');
  }, [loading, isAuthenticated, router]);

  const handleSubmit = async ({ username, password }: LoginFormValues) => {
    setError(null);
    setSubmitting(true);
    try {
      await login(username, password);
      router.replace('/products');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Error inesperado, intente de nuevo');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading || isAuthenticated) {
    return (
      <main className={styles.main}>
        <p role="status" className={styles.loading}>
          Cargando…
        </p>
      </main>
    );
  }

  return (
    <main className={styles.main}>
      <aside className={styles.brand}>
        <div className={styles.logo}>
          <span className={styles.mark}>
            <Icon name="box" size={22} />
          </span>
          Catálogo de productos
        </div>
        <div className={styles.pitch}>
          <p className={styles.pitchTitle}>Todo su catálogo, en un solo lugar.</p>
          <p className={styles.pitchText}>
            Consulte, busque y administre productos con sus categorías y subcategorías de forma
            simple y segura.
          </p>
        </div>
        <p className={styles.foot}>Gestión interna del catálogo</p>
      </aside>
      <section className={styles.panel}>
        <div className={styles.card}>
          <LoginForm onSubmit={handleSubmit} error={error} loading={submitting} />
        </div>
      </section>
    </main>
  );
}
