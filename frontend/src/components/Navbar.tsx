'use client';

import { useRouter } from 'next/navigation';
import { useAuth } from '@/hooks/useAuth';
import styles from './Navbar.module.css';

export function Navbar() {
  const { user, logout } = useAuth();
  const router = useRouter();

  const handleLogout = () => {
    logout();
    router.replace('/login');
  };

  return (
    <header className={styles.navbar}>
      <span className={styles.brand}>Catálogo</span>
      <div className={styles.session}>
        {user && (
          <span className={styles.user}>
            {user.username} <span className={styles.role}>{user.role}</span>
          </span>
        )}
        <button type="button" className={styles.logout} onClick={handleLogout}>
          Cerrar sesión
        </button>
      </div>
    </header>
  );
}
