'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/hooks/useAuth';
import type { Role } from '@/types/auth';
import styles from './RequireAuth.module.css';

interface RequireAuthProps {
  children: React.ReactNode;
  roles?: Role[];
}

export function RequireAuth({ children, roles }: RequireAuthProps) {
  const { user, isAuthenticated, loading } = useAuth();
  const router = useRouter();
  const allowed = isAuthenticated && (!roles || (user !== null && roles.includes(user.role)));

  useEffect(() => {
    if (!loading && !isAuthenticated) router.replace('/login');
  }, [loading, isAuthenticated, router]);

  if (loading || !isAuthenticated) {
    return (
      <div className={styles.loading} role="status">
        Cargando…
      </div>
    );
  }
  if (!allowed) {
    return (
      <div className={styles.loading} role="alert">
        No tiene permisos para ver esta página
      </div>
    );
  }
  return <>{children}</>;
}
