'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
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
        <p role="status">Cargando…</p>
      </main>
    );
  }

  return (
    <main className={styles.main}>
      <LoginForm onSubmit={handleSubmit} error={error} loading={submitting} />
    </main>
  );
}
