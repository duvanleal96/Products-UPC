import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  Unique,
} from 'typeorm';
import { Category } from './category.entity';
import { Product } from '../products/product.entity';

@Entity({ name: 'sub_categories' })
@Unique('UQ_sub_categories_code', ['code'])
export class SubCategory {
  @PrimaryGeneratedColumn({ primaryKeyConstraintName: 'PK_sub_categories' })
  id!: number;

  @Column({ name: 'code', type: 'varchar', length: 30 })
  code!: string;

  @Index('IDX_sub_categories_category_id')
  @ManyToOne(() => Category, (category) => category.subCategories, {
    nullable: false,
    onDelete: 'RESTRICT',
  })
  @JoinColumn({
    name: 'category_id',
    foreignKeyConstraintName: 'FK_sub_categories_category',
  })
  category!: Category;

  @OneToMany(() => Product, (product) => product.subCategory)
  products!: Product[];
}
