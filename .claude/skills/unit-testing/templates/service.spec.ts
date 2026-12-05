// Plantilla — backend/src/products/products.service.spec.ts (Jest + @nestjs/testing)
import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';
import { ProductsService } from './products.service';
import { Product } from './product.entity';
import { CatalogService } from '../catalog/catalog.service';

describe('ProductsService', () => {
  let service: ProductsService;
  const repo = { exist: jest.fn(), findOne: jest.fn(), find: jest.fn(), create: jest.fn((x) => x), save: jest.fn() };
  const catalog = { findSubCategoryInCategory: jest.fn() };
  const admin = { id: 1, username: 'admin@prueba.local', role: 'admin' };
  const dto = { upcCode: '010433218194', categoryCode: 'BEB', subCategoryCode: 'BEB-AGU', upcDescription: 'Agua' };

  beforeEach(async () => {
    jest.resetAllMocks();
    repo.create.mockImplementation((x) => x);
    const moduleRef = await Test.createTestingModule({
      providers: [
        ProductsService,
        { provide: getRepositoryToken(Product), useValue: repo },
        { provide: CatalogService, useValue: catalog },
      ],
    }).compile();
    service = moduleRef.get(ProductsService);
  });

  describe('create', () => {
    it('should save the product keeping leading zeros in upcCode', async () => {
      // GIVEN
      repo.exist.mockResolvedValue(false);
      catalog.findSubCategoryInCategory.mockResolvedValue({ code: 'BEB-AGU', category: { code: 'BEB' } });
      repo.save.mockImplementation(async (p) => ({ id: 1, ...p }));
      // WHEN
      const result = await service.create(dto, admin as never);
      // THEN
      expect(result.upcCode).toBe('010433218194');
    });

    it('should throw ConflictException when upcCode already exists', async () => {
      // GIVEN
      repo.exist.mockResolvedValue(true);
      // WHEN
      const act = service.create(dto, admin as never);
      // THEN
      await expect(act).rejects.toBeInstanceOf(ConflictException);
    });

    it('should throw BadRequestException when subCategory does not belong to category', async () => {
      // GIVEN
      repo.exist.mockResolvedValue(false);
      catalog.findSubCategoryInCategory.mockResolvedValue(null);
      // WHEN
      const act = service.create({ ...dto, subCategoryCode: 'LAC-LEC' }, admin as never);
      // THEN
      await expect(act).rejects.toBeInstanceOf(BadRequestException);
    });
  });

  describe('findOne', () => {
    it('should throw NotFoundException when id does not exist', async () => {
      // GIVEN
      repo.findOne.mockResolvedValue(null);
      // WHEN
      const act = service.findOne(999);
      // THEN
      await expect(act).rejects.toBeInstanceOf(NotFoundException);
    });
  });
});
