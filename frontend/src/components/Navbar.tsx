"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Icon } from "@/components/Icon";
import { useAuth } from "@/hooks/useAuth";
import styles from "./Navbar.module.css";

function initialsOf(username: string): string {
  // Only the part before "@": "admin@prueba.local" -> "AD", "ana.perez@x.com" -> "AP".
  const local = username.split("@")[0] ?? username;
  const parts = local.split(/[\s._-]+/).filter(Boolean);
  const letters =
    parts.length > 1
      ? parts[0][0] + parts[1][0]
      : local.replace(/[^\p{L}\p{N}]/gu, "").slice(0, 2);
  return (letters || "?").toUpperCase();
}

export function Navbar() {
  const { user, logout } = useAuth();
  const router = useRouter();

  const handleLogout = () => {
    logout();
    router.replace("/login");
  };

  return (
    <header className={styles.navbar}>
      <div className={styles.inner}>
        <Link href="/products" className={styles.brand}>
          <span className={styles.mark}>
            <Icon name="box" size={18} />
          </span>
          <span className={styles.name}>Catálogo</span>
        </Link>
        <div className={styles.session}>
          {user && (
            <div className={styles.user}>
              <span className={styles.avatar} aria-hidden="true">
                {initialsOf(user.username)}
              </span>
              <span className={styles.username}>{user.username}</span>
              <span
                className={`${styles.role} ${user.role === "admin" ? styles.admin : styles.manager}`}
              >
                {user.role}
              </span>
            </div>
          )}
          <button
            type="button"
            className={styles.logout}
            onClick={handleLogout}
          >
            <Icon name="logout" size={16} />
            <span className={styles.logoutText}>Cerrar sesión</span>
          </button>
        </div>
      </div>
    </header>
  );
}
