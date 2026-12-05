import {
  Column,
  Entity,
  OneToMany,
  PrimaryGeneratedColumn,
  Unique,
} from 'typeorm';
import { SubCategory } from './sub-category.entity';

@Entity({ name: 'categories' })
@Unique('UQ_categories_code', ['code'])
export class Category {
  @PrimaryGeneratedColumn({ primaryKeyConstraintName: 'PK_categories' })
  id!: number;

  @Column({ name: 'code', type: 'varchar', length: 20 })
  code!: string;

  @OneToMany(() => SubCategory, (subCategory) => subCategory.category)
  subCategories!: SubCategory[];
}
