import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Category } from './category.entity';
import { SubCategory } from './sub-category.entity';

@Injectable()
export class CatalogService {
  constructor(
    @InjectRepository(Category)
    private readonly categories: Repository<Category>,
    @InjectRepository(SubCategory)
    private readonly subCategories: Repository<SubCategory>,
  ) {}

  findCategories(): Promise<Category[]> {
    return this.categories.find({ order: { code: 'ASC' } });
  }

  async findSubCategories(categoryCode: string): Promise<SubCategory[]> {
    const code = categoryCode.trim().toUpperCase();
    const category = await this.categories.findOneBy({ code });
    if (!category) {
      throw new NotFoundException(`La categoría ${categoryCode} no existe`);
    }
    return this.subCategories.find({
      where: { category: { id: category.id } },
      relations: { category: true },
      order: { code: 'ASC' },
    });
  }

  /** Returns the SubCategory (with its Category) only if it belongs to the Category. */
  findSubCategoryInCategory(
    categoryCode: string,
    subCategoryCode: string,
  ): Promise<SubCategory | null> {
    return this.subCategories.findOne({
      where: {
        code: subCategoryCode.trim().toUpperCase(),
        category: { code: categoryCode.trim().toUpperCase() },
      },
      relations: { category: true },
    });
  }
}
