'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Notice } from '@/components/Notice';
import { useCategories } from '@/hooks/useCategories';
import { useProductActions } from '@/hooks/useProductActions';
import { formatUtc } from '@/lib/dates';
import { toErrorInfo } from '@/lib/errors';
import type { Product, ProductInput } from '@/types/product';
import styles from './ProductForm.module.css';

const schema = z.object({
  upcCode: z
    .string()
    .trim()
    .min(1, 'upcCode es obligatorio')
    .regex(/^\d{12}$/, 'upcCode debe tener exactamente 12 dígitos'),
  upcDescription: z.string().max(255, 'upcDescription no puede superar 255 caracteres'),
  categoryCode: z.string().min(1, 'categoryCode es obligatorio'),
  subCategoryCode: z.string().min(1, 'subCategoryCode es obligatorio'),
});

type FormValues = z.infer<typeof schema>;

interface ProductFormProps {
  mode: 'create' | 'edit';
  initial?: Product;
  onSubmit: (data: ProductInput) => Promise<void>;
}

const UPC_FORMAT = /^\d{12}$/;

export function ProductForm({ mode, initial, onSubmit }: ProductFormProps) {
  const { categories, subCategories, loadSubCategories, loading, error: catalogError } =
    useCategories();
  const { upcExists } = useProductActions();
  const [submitError, setSubmitError] = useState<{ messages: string[]; errorId?: string } | null>(
    null,
  );
  const [submitting, setSubmitting] = useState(false);
  const categoryApplied = useRef(false);
  const subCategoryApplied = useRef(false);

  const {
    register,
    handleSubmit,
    setValue,
    setError,
    watch,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      upcCode: initial?.upcCode ?? '',
      upcDescription: initial?.upcDescription ?? '',
      categoryCode: '',
      subCategoryCode: '',
    },
  });

  const categoryCode = watch('categoryCode');

  // Edición: precargar subcategorías de la categoría actual.
  useEffect(() => {
    if (initial) void loadSubCategories(initial.categoryCode);
  }, [initial, loadSubCategories]);

  // Los <select> no tienen opciones hasta que cargan; se aplican los valores iniciales después.
  useEffect(() => {
    if (!initial || categoryApplied.current) return;
    if (categories.some((c) => c.code === initial.categoryCode)) {
      setValue('categoryCode', initial.categoryCode);
      categoryApplied.current = true;
    }
  }, [initial, categories, setValue]);

  useEffect(() => {
    if (!initial || subCategoryApplied.current) return;
    if (subCategories.some((s) => s.code === initial.subCategoryCode)) {
      setValue('subCategoryCode', initial.subCategoryCode);
      subCategoryApplied.current = true;
    }
  }, [initial, subCategories, setValue]);

  const checkDuplicate = async (upc: string): Promise<boolean> => {
    try {
      if (await upcExists(upc.trim(), initial?.id)) {
        setError('upcCode', { type: 'duplicate', message: 'El UPC ya existe' });
        return true;
      }
    } catch {
      // Si la verificación falla, la API responderá 409 al enviar.
    }
    return false;
  };

  const upcField = register('upcCode', {
    onBlur: async (e) => {
      const value = String(e.target.value).trim();
      if (UPC_FORMAT.test(value)) await checkDuplicate(value);
    },
  });

  const categoryField = register('categoryCode', {
    onChange: (e) => {
      subCategoryApplied.current = true; // evita reaplicar la subcategoría inicial
      setValue('subCategoryCode', '');
      void loadSubCategories(String(e.target.value));
    },
  });

  const submit = handleSubmit(async (values) => {
    setSubmitError(null);
    setSubmitting(true);
    try {
      if (await checkDuplicate(values.upcCode)) return;
      const description = values.upcDescription.trim();
      await onSubmit({
        upcCode: values.upcCode.trim(),
        ...(description ? { upcDescription: description } : {}),
        categoryCode: values.categoryCode,
        subCategoryCode: values.subCategoryCode,
      });
    } catch (err) {
      const info = toErrorInfo(err);
      setSubmitError({ messages: info.messages, errorId: info.errorId });
    } finally {
      setSubmitting(false);
    }
  });

  return (
    <form className={styles.form} onSubmit={submit} noValidate>
      <h1 className={styles.title}>{mode === 'create' ? 'Nuevo producto' : 'Editar producto'}</h1>

      {catalogError && <Notice type="error" message={catalogError} />}
      {submitError && (
        <div className={styles.apiError} role="alert">
          {submitError.messages.map((m) => (
            <p key={m}>{m}</p>
          ))}
          {submitError.errorId && <p>errorId: {submitError.errorId}</p>}
        </div>
      )}

      <div className={styles.field}>
        <label htmlFor="upcCode">UPC</label>
        <input
          id="upcCode"
          type="text"
          inputMode="numeric"
          maxLength={20}
          aria-invalid={errors.upcCode ? 'true' : 'false'}
          aria-describedby={errors.upcCode ? 'upcCode-error' : undefined}
          {...upcField}
        />
        {errors.upcCode && (
          <span id="upcCode-error" className={styles.fieldError} role="alert">
            {errors.upcCode.message}
          </span>
        )}
      </div>

      <div className={styles.field}>
        <label htmlFor="upcDescription">Descripción (opcional)</label>
        <input
          id="upcDescription"
          type="text"
          aria-invalid={errors.upcDescription ? 'true' : 'false'}
          aria-describedby={errors.upcDescription ? 'upcDescription-error' : undefined}
          {...register('upcDescription')}
        />
        {errors.upcDescription && (
          <span id="upcDescription-error" className={styles.fieldError} role="alert">
            {errors.upcDescription.message}
          </span>
        )}
      </div>

      <div className={styles.field}>
        <label htmlFor="categoryCode">Categoría</label>
        <select
          id="categoryCode"
          disabled={loading}
          aria-invalid={errors.categoryCode ? 'true' : 'false'}
          aria-describedby={errors.categoryCode ? 'categoryCode-error' : undefined}
          {...categoryField}
        >
          <option value="">Seleccione una categoría</option>
          {categories.map((c) => (
            <option key={c.code} value={c.code}>
              {c.code}
            </option>
          ))}
        </select>
        {errors.categoryCode && (
          <span id="categoryCode-error" className={styles.fieldError} role="alert">
            {errors.categoryCode.message}
          </span>
        )}
      </div>

      <div className={styles.field}>
        <label htmlFor="subCategoryCode">SubCategoría</label>
        <select
          id="subCategoryCode"
          disabled={!categoryCode}
          aria-invalid={errors.subCategoryCode ? 'true' : 'false'}
          aria-describedby={errors.subCategoryCode ? 'subCategoryCode-error' : undefined}
          {...register('subCategoryCode')}
        >
          <option value="">Seleccione una subcategoría</option>
          {subCategories.map((s) => (
            <option key={s.code} value={s.code}>
              {s.code}
            </option>
          ))}
        </select>
        {errors.subCategoryCode && (
          <span id="subCategoryCode-error" className={styles.fieldError} role="alert">
            {errors.subCategoryCode.message}
          </span>
        )}
      </div>

      {mode === 'edit' && initial && (
        <dl className={styles.audit} aria-label="Auditoría">
          <dt>Fecha de alta</dt>
          <dd>{formatUtc(initial.dateAdded)}</dd>
          <dt>Creado por</dt>
          <dd>{initial.addedBy}</dd>
          <dt>Fecha de modificación</dt>
          <dd>{formatUtc(initial.updatedDate)}</dd>
          <dt>Modificado por</dt>
          <dd>{initial.modifiedBy}</dd>
        </dl>
      )}

      <div className={styles.actions}>
        <Link href="/products" className={styles.cancel}>
          Cancelar
        </Link>
        <button type="submit" className={styles.submit} disabled={submitting}>
          {submitting ? 'Guardando…' : 'Guardar'}
        </button>
      </div>
    </form>
  );
}
