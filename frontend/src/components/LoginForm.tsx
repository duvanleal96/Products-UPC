'use client';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Icon } from '@/components/Icon';
import { PasswordInput } from '@/components/PasswordInput';
import styles from './LoginForm.module.css';

const schema = z.object({
  username: z.string().trim().min(1, 'El usuario es obligatorio'),
  password: z.string().min(1, 'La contraseña es obligatoria'),
});

export type LoginFormValues = z.infer<typeof schema>;

interface LoginFormProps {
  onSubmit: (values: LoginFormValues) => void | Promise<void>;
  error?: string | null;
  loading?: boolean;
}

export function LoginForm({ onSubmit, error, loading = false }: LoginFormProps) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormValues>({ resolver: zodResolver(schema) });

  return (
    <form className={styles.form} onSubmit={handleSubmit(onSubmit)} noValidate>
      <div className={styles.heading}>
        <h1 className={styles.title}>Iniciar sesión</h1>
        <p className={styles.subtitle}>Ingrese sus credenciales para acceder al catálogo.</p>
      </div>

      {error && (
        <p className={styles.apiError} role="alert">
          <Icon name="alert" size={18} />
          <span>{error}</span>
        </p>
      )}

      <div className={styles.field}>
        <label htmlFor="username">Usuario</label>
        <div className={styles.control}>
          <span className={styles.lead}>
            <Icon name="user" size={16} />
          </span>
          <input
            id="username"
            type="text"
            autoComplete="username"
            aria-invalid={errors.username ? 'true' : 'false'}
            aria-describedby={errors.username ? 'username-error' : undefined}
            {...register('username')}
          />
        </div>
        {errors.username && (
          <span id="username-error" className={styles.fieldError} role="alert">
            <Icon name="alert" size={14} />
            <span>{errors.username.message}</span>
          </span>
        )}
      </div>

      <div className={styles.field}>
        <label htmlFor="password">Contraseña</label>
        <PasswordInput
          id="password"
          autoComplete="current-password"
          invalid={Boolean(errors.password)}
          aria-describedby={errors.password ? 'password-error' : undefined}
          {...register('password')}
        />
        {errors.password && (
          <span id="password-error" className={styles.fieldError} role="alert">
            <Icon name="alert" size={14} />
            <span>{errors.password.message}</span>
          </span>
        )}
      </div>

      <button type="submit" className={styles.submit} disabled={loading}>
        {loading && <span className={styles.spinner} aria-hidden="true" />}
        {loading ? 'Ingresando…' : 'Ingresar'}
      </button>
    </form>
  );
}
