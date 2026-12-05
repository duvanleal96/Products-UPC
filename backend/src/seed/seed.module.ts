import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CatalogModule } from '../catalog/catalog.module';
import { ProductsModule } from '../products/products.module';
import { UsersModule } from '../users/users.module';
import { CsvRowValidator } from './csv-row.validator';
import { ImportError } from './import-error.entity';
import { SeedService } from './seed.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([ImportError]),
    CatalogModule,
    ProductsModule,
    UsersModule,
  ],
  providers: [CsvRowValidator, SeedService],
  exports: [SeedService],
})
export class SeedModule {}
