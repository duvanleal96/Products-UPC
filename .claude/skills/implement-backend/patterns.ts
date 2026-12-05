/**
 * patterns.ts — Patrones de referencia para el agente backend-developer (NestJS + TypeORM).
 * NO se compila ni se ejecuta: es una guía para generar código consistente.
 * Las decisiones marcadas con "DECISIÓN" dependen de la sección Decisiones de la spec.
 */

// ─── ENTITY ─────────────────────────────────────────────────────────────────
// src/products/product.entity.ts
import { Check, Column, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';

@Entity({ name: 'products' })
@Check(`"upc_code" ~ '^[0-9]{12}$'`)
export class Product {
  @PrimaryGeneratedColumn()
  id: number;

  // UPC como texto: un tipo numérico pierde ceros a la izquierda (trampa D1)
  @Index({ unique: true })
  @Column({ name: 'upc_code', type: 'char', length: 12 })
  upcCode: string;

  @Column({ name: 'upc_description', type: 'varchar', length: 255, nullable: true })
  upcDescription: string | null;

  @ManyToOne(() => SubCategory, (s) => s.products, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'sub_category_id' })
  subCategory: SubCategory;

  @Column({ name: 'date_added', type: 'timestamptz' })
  dateAdded: Date;

  @Column({ name: 'updated_date', type: 'timestamptz' })
  updatedDate: Date;

  @Column({ name: 'added_by', type: 'varchar', length: 100 })
  addedBy: string;

  @Column({ name: 'modified_by', type: 'varchar', length: 100 })
  modifiedBy: string;
}

// ─── DTOs ───────────────────────────────────────────────────────────────────
// src/products/dto/create-product.dto.ts
import { Transform } from 'class-transformer';
import { IsNotEmpty, IsOptional, IsString, Matches, MaxLength } from 'class-validator';
import { PartialType } from '@nestjs/mapped-types';

const trim = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);
const upper = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim().toUpperCase() : value);

export class CreateProductDto {
  @Transform(trim)
  @IsNotEmpty({ message: 'upcCode es obligatorio' })
  @Matches(/^\d{12}$/, { message: 'upcCode debe tener exactamente 12 dígitos' })
  upcCode: string;

  @Transform(trim)
  @IsOptional()
  @IsString()
  @MaxLength(255)
  upcDescription?: string;

  @Transform(upper)
  @IsNotEmpty({ message: 'categoryCode es obligatorio' })
  categoryCode: string;

  @Transform(upper)
  @IsNotEmpty({ message: 'subCategoryCode es obligatorio' })
  subCategoryCode: string;

  // DECISIÓN S6: si se tolera el token en el body, declararlo aquí como opcional
  // para que ValidationPipe({ whitelist, forbidNonWhitelisted }) no lo rechace.
  // DECISIÓN D2: dateAdded/addedBy/updatedDate/modifiedBy — declarar solo si la spec
  // decide aceptarlos del cliente; por defecto los asigna el servidor.
}

export class UpdateProductDto extends PartialType(CreateProductDto) {}

// src/products/dto/product-response.dto.ts
import { toIsoUtc } from '../common/utils/iso-date';

export class ProductResponseDto {
  id: number;
  upcCode: string;
  upcDescription: string | null;
  categoryCode: string;
  subCategoryCode: string;
  dateAdded: string; // 'YYYY-MM-DDTHH:mm:ssZ'
  updatedDate: string;
  addedBy: string;
  modifiedBy: string;

  static from(p: Product): ProductResponseDto {
    return {
      id: p.id,
      upcCode: p.upcCode,
      upcDescription: p.upcDescription,
      categoryCode: p.subCategory.category.code,
      subCategoryCode: p.subCategory.code,
      dateAdded: toIsoUtc(p.dateAdded),
      updatedDate: toIsoUtc(p.updatedDate),
      addedBy: p.addedBy,
      modifiedBy: p.modifiedBy,
    };
  }
}

// src/common/utils/iso-date.ts
export const toIsoUtc = (d: Date): string => d.toISOString().replace(/\.\d{3}Z$/, 'Z');

// ─── SERVICE ────────────────────────────────────────────────────────────────
// src/products/products.service.ts
import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

@Injectable()
export class ProductsService {
  constructor(
    @InjectRepository(Product) private readonly products: Repository<Product>,
    private readonly catalog: CatalogService,
  ) {}

  findAll(): Promise<Product[]> {
    return this.products.find({ relations: { subCategory: { category: true } }, order: { id: 'ASC' } });
  }

  async findOne(id: number): Promise<Product> {
    const product = await this.products.findOne({ where: { id }, relations: { subCategory: { category: true } } });
    if (!product) throw new NotFoundException(`El producto con id ${id} no existe`);
    return product;
  }

  async create(dto: CreateProductDto, user: AuthUser): Promise<Product> {
    if (await this.products.exist({ where: { upcCode: dto.upcCode } })) {
      throw new ConflictException(`El upcCode ${dto.upcCode} ya existe en el catálogo`);
    }
    const subCategory = await this.catalog.findSubCategoryInCategory(dto.categoryCode, dto.subCategoryCode);
    if (!subCategory) {
      throw new BadRequestException(
        `La subcategoría ${dto.subCategoryCode} no pertenece a la categoría ${dto.categoryCode}`,
      );
    }
    const now = new Date();
    return this.products.save(
      this.products.create({
        upcCode: dto.upcCode,
        upcDescription: dto.upcDescription ?? null,
        subCategory,
        dateAdded: now, // DECISIÓN D2
        updatedDate: now,
        addedBy: user.username,
        modifiedBy: user.username,
      }),
    );
  }
}

// ─── CONTROLLER ─────────────────────────────────────────────────────────────
// src/products/products.controller.ts
import { Body, Controller, Get, HttpCode, Param, ParseIntPipe, Post, Put } from '@nestjs/common';

@Controller('products') // sin prefijo global: rutas exactas del reto
export class ProductsController {
  constructor(private readonly service: ProductsService) {}

  @Get()
  async findAll(): Promise<ProductResponseDto[]> {
    return (await this.service.findAll()).map(ProductResponseDto.from);
  }

  @Get(':id')
  async findOne(@Param('id', ParseIntPipe) id: number): Promise<ProductResponseDto> {
    return ProductResponseDto.from(await this.service.findOne(id));
  }

  @Post()
  @Roles(Role.Admin)
  async create(@Body() dto: CreateProductDto, @CurrentUser() user: AuthUser): Promise<ProductResponseDto> {
    return ProductResponseDto.from(await this.service.create(dto, user));
  }

  @Put(':id')
  @Roles(Role.Admin)
  async update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateProductDto,
    @CurrentUser() user: AuthUser,
  ): Promise<ProductResponseDto> {
    return ProductResponseDto.from(await this.service.update(id, dto, user));
  }

  // DECISIÓN S7: GET /products/:id/delete (literal del reto) y/o @Delete(':id')
  @Get(':id/delete')
  @Roles(Role.Admin)
  @HttpCode(204)
  remove(@Param('id', ParseIntPipe) id: number): Promise<void> {
    return this.service.remove(id);
  }
}

// ─── GUARDS / DECORADORES ───────────────────────────────────────────────────
// src/common/decorators/public.decorator.ts
import { SetMetadata, createParamDecorator, ExecutionContext, CanActivate } from '@nestjs/common';
export const IS_PUBLIC_KEY = 'isPublic';
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);

// src/common/decorators/roles.decorator.ts
export enum Role { Admin = 'admin', Manager = 'manager' }
export const ROLES_KEY = 'roles';
export const Roles = (...roles: Role[]) => SetMetadata(ROLES_KEY, roles);

export const CurrentUser = createParamDecorator((_: unknown, ctx: ExecutionContext) => ctx.switchToHttp().getRequest().user);

// src/common/guards/roles.guard.ts — registrado como APP_GUARD después de JwtAuthGuard
import { Reflector } from '@nestjs/core';
import { ForbiddenException } from '@nestjs/common';

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}
  canActivate(ctx: ExecutionContext): boolean {
    const required = this.reflector.getAllAndOverride<Role[]>(ROLES_KEY, [ctx.getHandler(), ctx.getClass()]);
    if (!required?.length) return true;
    const { user } = ctx.switchToHttp().getRequest();
    if (!required.includes(user?.role)) throw new ForbiddenException('No tiene permisos para esta operación');
    return true;
  }
}

// ─── MAIN ───────────────────────────────────────────────────────────────────
// src/main.ts
import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.enableCors({ origin: process.env.CORS_ORIGIN ?? 'http://localhost:3001' }); // DECISIÓN S9
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }));
  app.useGlobalFilters(new AllExceptionsFilter()); // DECISIÓN S8: detalle expuesto
  await app.listen(3000);
}

// Tipos usados arriba (definidos en sus módulos reales)
declare class SubCategory { code: string; category: { code: string }; products: Product[] }
declare class CatalogService { findSubCategoryInCategory(c: string, s: string): Promise<SubCategory | null> }
declare class AppModule {}
declare class AllExceptionsFilter {}
interface AuthUser { id: number; username: string; role: Role }
