import { toIsoUtc } from '../../common/utils/iso-date';
import { Product } from '../product.entity';

export class ProductResponseDto {
  id!: number;
  upcCode!: string;
  upcDescription!: string | null;
  categoryCode!: string;
  subCategoryCode!: string;
  dateAdded!: string;
  updatedDate!: string;
  addedBy!: string;
  modifiedBy!: string;

  static from(product: Product): ProductResponseDto {
    return {
      id: product.id,
      upcCode: product.upcCode,
      upcDescription: product.upcDescription,
      categoryCode: product.subCategory.category.code,
      subCategoryCode: product.subCategory.code,
      dateAdded: toIsoUtc(product.dateAdded),
      updatedDate: toIsoUtc(product.updatedDate),
      addedBy: product.addedBy,
      modifiedBy: product.modifiedBy,
    };
  }
}
