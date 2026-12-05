import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import type { AuthenticatedUser } from '../auth/authenticated-user';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { Role } from '../users/role.enum';
import { CreateProductDto } from './dto/create-product.dto';
import { ProductQueryDto } from './dto/product-query.dto';
import { ProductResponseDto } from './dto/product-response.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { ProductsService } from './products.service';

@Controller('products')
@Roles(Role.Admin, Role.Manager)
export class ProductsController {
  constructor(private readonly products: ProductsService) {}

  @Get()
  async findAll(
    @Query() query: ProductQueryDto,
  ): Promise<ProductResponseDto[]> {
    const items = await this.products.findAll(query.upcCode);
    return items.map((p) => ProductResponseDto.from(p));
  }

  @Get(':id')
  async findOne(
    @Param('id', ParseIntPipe) id: number,
  ): Promise<ProductResponseDto> {
    return ProductResponseDto.from(await this.products.findOne(id));
  }

  @Post()
  @Roles(Role.Admin)
  async create(
    @Body() dto: CreateProductDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<ProductResponseDto> {
    return ProductResponseDto.from(
      await this.products.create(dto, user.username),
    );
  }

  @Put(':id')
  @Roles(Role.Admin)
  async update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateProductDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<ProductResponseDto> {
    return ProductResponseDto.from(
      await this.products.update(id, dto, user.username),
    );
  }

  // PATCH shares the PUT semantics (full replacement, the three codes required).
  @Patch(':id')
  @Roles(Role.Admin)
  patch(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateProductDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<ProductResponseDto> {
    return this.update(id, dto, user);
  }

  @Delete(':id')
  @Roles(Role.Admin)
  @HttpCode(HttpStatus.NO_CONTENT)
  async remove(@Param('id', ParseIntPipe) id: number): Promise<void> {
    await this.products.remove(id);
  }

  // Compatibility alias required by the brief (decision S7): not used by the UI.
  @Get(':id/delete')
  @Roles(Role.Admin)
  @HttpCode(HttpStatus.NO_CONTENT)
  async removeAlias(@Param('id', ParseIntPipe) id: number): Promise<void> {
    await this.products.remove(id);
  }
}
