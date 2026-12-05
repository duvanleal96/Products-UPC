import { join } from 'path';
import { DataSourceOptions } from 'typeorm';
import { Category } from '../catalog/category.entity';
import { SubCategory } from '../catalog/sub-category.entity';
import { Product } from '../products/product.entity';
import { User } from '../users/user.entity';
import { ImportError } from '../seed/import-error.entity';

/** Single source of truth for TypeORM options (used by the app and by the migrations CLI). */
export function buildTypeOrmOptions(databaseUrl: string): DataSourceOptions {
  return {
    type: 'postgres',
    url: databaseUrl,
    entities: [Category, SubCategory, Product, User, ImportError],
    migrations: [join(__dirname, '..', 'database', 'migrations', '*.{ts,js}')],
    synchronize: false,
  };
}
