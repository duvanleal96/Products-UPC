'use client';

import { useRouter } from 'next/navigation';
import { Navbar } from '@/components/Navbar';
import { ProductForm } from '@/components/ProductForm';
import { RequireAuth } from '@/components/RequireAuth';
import { useProductActions } from '@/hooks/useProductActions';
import type { ProductInput } from '@/types/product';
import styles from '../ProductsPage.module.css';

export default function NewProductPage() {
  return (
    <RequireAuth roles={['admin']}>
      <Navbar />
      <NewProductView />
    </RequireAuth>
  );
}

function NewProductView() {
  const router = useRouter();
  const { create } = useProductActions();

  const handleSubmit = async (data: ProductInput) => {
    await create(data);
    router.push('/products?notice=created');
  };

  return (
    <main className={styles.container}>
      <ProductForm mode="create" onSubmit={handleSubmit} />
    </main>
  );
}
