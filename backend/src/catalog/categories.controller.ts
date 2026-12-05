import { Controller, Get, Param } from '@nestjs/common';
import { Roles } from '../common/decorators/roles.decorator';
import { Role } from '../users/role.enum';
import { CatalogService } from './catalog.service';

@Controller('categories')
@Roles(Role.Admin, Role.Manager)
export class CategoriesController {
  constructor(private readonly catalog: CatalogService) {}

  @Get()
  async findAll(): Promise<{ code: string }[]> {
    const categories = await this.catalog.findCategories();
    return categories.map(({ code }) => ({ code }));
  }

  @Get(':categoryCode/subcategories')
  async findSubCategories(
    @Param('categoryCode') categoryCode: string,
  ): Promise<{ code: string; categoryCode: string }[]> {
    const subs = await this.catalog.findSubCategories(categoryCode);
    return subs.map((s) => ({ code: s.code, categoryCode: s.category.code }));
  }
}
