import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { QueryFailedError, Repository } from 'typeorm';
import { CatalogService } from '../catalog/catalog.service';
import { SubCategory } from '../catalog/sub-category.entity';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { Product } from './product.entity';

const UNIQUE_VIOLATION = '23505';
const RELATIONS = { subCategory: { category: true } } as const;

@Injectable()
export class ProductsService {
  constructor(
    @InjectRepository(Product) private readonly products: Repository<Product>,
    private readonly catalog: CatalogService,
  ) {}

  findAll(upcCode?: string): Promise<Product[]> {
    return this.products.find({
      where: upcCode ? { upcCode } : undefined,
      relations: RELATIONS,
      order: { id: 'ASC' },
    });
  }

  async findOne(id: number): Promise<Product> {
    const product = await this.products.findOne({
      where: { id },
      relations: RELATIONS,
    });
    if (!product) {
      throw new NotFoundException(`El producto con id ${id} no existe`);
    }
    return product;
  }

  async create(dto: CreateProductDto, username: string): Promise<Product> {
    const subCategory = await this.resolveSubCategory(dto);
    await this.assertUpcAvailable(dto.upcCode);
    const now = new Date();
    const product = this.products.create({
      upcCode: dto.upcCode,
      upcDescription: dto.upcDescription ?? null,
      subCategory,
      dateAdded: now,
      updatedDate: now,
      addedBy: username,
      modifiedBy: username,
    });
    return this.save(product, dto.upcCode);
  }

  async update(
    id: number,
    dto: UpdateProductDto,
    username: string,
  ): Promise<Product> {
    const product = await this.findOne(id);
    const subCategory = await this.resolveSubCategory(dto);
    await this.assertUpcAvailable(dto.upcCode, id);
    product.upcCode = dto.upcCode;
    product.upcDescription = dto.upcDescription ?? null;
    product.subCategory = subCategory;
    product.updatedDate = new Date();
    product.modifiedBy = username;
    return this.save(product, dto.upcCode);
  }

  async remove(id: number): Promise<void> {
    const product = await this.findOne(id);
    await this.products.remove(product);
  }

  private async resolveSubCategory(
    dto: CreateProductDto,
  ): Promise<SubCategory> {
    const subCategory = await this.catalog.findSubCategoryInCategory(
      dto.categoryCode,
      dto.subCategoryCode,
    );
    if (!subCategory) {
      throw new BadRequestException(
        `La subcategoría ${dto.subCategoryCode} no pertenece a la categoría ${dto.categoryCode}`,
      );
    }
    return subCategory;
  }

  private async assertUpcAvailable(
    upcCode: string,
    excludeId?: number,
  ): Promise<void> {
    const existing = await this.products.findOne({
      where: { upcCode },
      select: { id: true },
    });
    if (existing && existing.id !== excludeId) {
      throw this.duplicateUpc(upcCode);
    }
  }

  private async save(product: Product, upcCode: string): Promise<Product> {
    try {
      return await this.products.save(product);
    } catch (error) {
      if (
        error instanceof QueryFailedError &&
        (error.driverError as { code?: string }).code === UNIQUE_VIOLATION &&
        (error.driverError as { constraint?: string }).constraint ===
          'UQ_products_upc_code'
      ) {
        throw this.duplicateUpc(upcCode);
      }
      throw error;
    }
  }

  private duplicateUpc(upcCode: string): ConflictException {
    return new ConflictException(
      `El upcCode ${upcCode} ya existe en el catálogo`,
    );
  }
}
