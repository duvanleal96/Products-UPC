import {
  Check,
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  Unique,
} from 'typeorm';
import { SubCategory } from '../catalog/sub-category.entity';

@Entity({ name: 'products' })
@Unique('UQ_products_upc_code', ['upcCode'])
@Check('CHK_products_upc_code_format', `"upc_code" ~ '^[0-9]{12}$'`)
export class Product {
  @PrimaryGeneratedColumn({ primaryKeyConstraintName: 'PK_products' })
  id!: number;

  // Text, not numeric: keeps leading zeros (decision D1)
  @Column({ name: 'upc_code', type: 'char', length: 12 })
  upcCode!: string;

  @Column({
    name: 'upc_description',
    type: 'varchar',
    length: 255,
    nullable: true,
  })
  upcDescription!: string | null;

  @Index('IDX_products_sub_category_id')
  @ManyToOne(() => SubCategory, (subCategory) => subCategory.products, {
    nullable: false,
    onDelete: 'RESTRICT',
  })
  @JoinColumn({
    name: 'sub_category_id',
    foreignKeyConstraintName: 'FK_products_sub_category',
  })
  subCategory!: SubCategory;

  @Column({ name: 'date_added', type: 'timestamptz' })
  dateAdded!: Date;

  @Column({ name: 'updated_date', type: 'timestamptz' })
  updatedDate!: Date;

  @Column({ name: 'added_by', type: 'varchar', length: 100 })
  addedBy!: string;

  @Column({ name: 'modified_by', type: 'varchar', length: 100 })
  modifiedBy!: string;
}
