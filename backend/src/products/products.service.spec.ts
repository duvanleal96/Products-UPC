import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { QueryFailedError } from 'typeorm';
import { CatalogService } from '../catalog/catalog.service';
import { Category } from '../catalog/category.entity';
import { SubCategory } from '../catalog/sub-category.entity';
import { CreateProductDto } from './dto/create-product.dto';
import { Product } from './product.entity';
import { ProductsService } from './products.service';

const NOW = new Date('2026-03-05T10:00:00.000Z');
const BEFORE = new Date('2025-11-07T14:51:29.000Z');

describe('ProductsService', () => {
  let service: ProductsService;
  const repo = {
    find: jest.fn(),
    findOne: jest.fn(),
    create: jest.fn(),
    save: jest.fn(),
    remove: jest.fn(),
  };
  const catalog = { findSubCategoryInCategory: jest.fn() };

  const category = { id: 1, code: 'BEB' } as Category;
  const subCategory = { id: 2, code: 'BEB-JUG', category } as SubCategory;
  const dto: CreateProductDto = {
    upcCode: '012345678905',
    upcDescription: 'Jugo',
    categoryCode: 'BEB',
    subCategoryCode: 'BEB-JUG',
  };

  const makeExisting = (): Product => ({
    id: 5,
    upcCode: '731135748917',
    upcDescription: 'Old',
    subCategory,
    dateAdded: BEFORE,
    updatedDate: BEFORE,
    addedBy: 'mrivera',
    modifiedBy: 'mrivera',
  });

  const uniqueViolation = (constraint: string): QueryFailedError =>
    new QueryFailedError('INSERT', [], {
      code: '23505',
      constraint,
    } as unknown as Error);

  beforeEach(async () => {
    jest.resetAllMocks();
    jest.useFakeTimers().setSystemTime(NOW);
    repo.create.mockImplementation((data: Partial<Product>) => data);
    repo.save.mockImplementation((p: Product) => Promise.resolve(p));
    catalog.findSubCategoryInCategory.mockResolvedValue(subCategory);
    const moduleRef = await Test.createTestingModule({
      providers: [
        ProductsService,
        { provide: getRepositoryToken(Product), useValue: repo },
        { provide: CatalogService, useValue: catalog },
      ],
    }).compile();
    service = moduleRef.get(ProductsService);
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  describe('create', () => {
    it('should assign server audit fields from the current time and user', async () => {
      // GIVEN
      repo.findOne.mockResolvedValue(null);

      // WHEN
      const result = await service.create(dto, 'admin@prueba.local');

      // THEN
      expect(result.dateAdded).toEqual(NOW);
      expect(result.updatedDate).toEqual(NOW);
      expect(result.addedBy).toBe('admin@prueba.local');
      expect(result.modifiedBy).toBe('admin@prueba.local');
      expect(result.subCategory).toBe(subCategory);
    });

    it('should keep the leading zero of the upcCode', async () => {
      // GIVEN
      repo.findOne.mockResolvedValue(null);

      // WHEN
      const result = await service.create(dto, 'admin');

      // THEN
      expect(result.upcCode).toBe('012345678905');
      expect(typeof result.upcCode).toBe('string');
    });

    it('should store a null description when none is given', async () => {
      // GIVEN
      repo.findOne.mockResolvedValue(null);
      const withoutDescription: CreateProductDto = {
        upcCode: dto.upcCode,
        categoryCode: dto.categoryCode,
        subCategoryCode: dto.subCategoryCode,
      };

      // WHEN
      const result = await service.create(withoutDescription, 'admin');

      // THEN
      expect(result.upcDescription).toBeNull();
    });

    it('should throw ConflictException when the upcCode already exists', async () => {
      // GIVEN
      repo.findOne.mockResolvedValue({ id: 99 });

      // WHEN
      const act = service.create(dto, 'admin');

      // THEN
      await expect(act).rejects.toThrow(ConflictException);
      await expect(act).rejects.toThrow(
        'El upcCode 012345678905 ya existe en el catálogo',
      );
      expect(repo.save).not.toHaveBeenCalled();
    });

    it('should throw BadRequestException when the subcategory is not in the category', async () => {
      // GIVEN
      catalog.findSubCategoryInCategory.mockResolvedValue(null);

      // WHEN
      const act = service.create({ ...dto, categoryCode: 'LIM' }, 'admin');

      // THEN
      await expect(act).rejects.toThrow(BadRequestException);
      await expect(act).rejects.toThrow(
        'La subcategoría BEB-JUG no pertenece a la categoría LIM',
      );
      expect(repo.save).not.toHaveBeenCalled();
    });

    it('should throw ConflictException when the DB reports the unique violation on save', async () => {
      // GIVEN
      repo.findOne.mockResolvedValue(null);
      repo.save.mockRejectedValue(uniqueViolation('UQ_products_upc_code'));

      // WHEN
      const act = service.create(dto, 'admin');

      // THEN
      await expect(act).rejects.toThrow(ConflictException);
    });

    it('should rethrow a unique violation on a different constraint', async () => {
      // GIVEN
      repo.findOne.mockResolvedValue(null);
      const error = uniqueViolation('UQ_other');
      repo.save.mockRejectedValue(error);

      // WHEN
      const act = service.create(dto, 'admin');

      // THEN
      await expect(act).rejects.toBe(error);
    });

    it('should rethrow any other database error', async () => {
      // GIVEN
      repo.findOne.mockResolvedValue(null);
      const error = new Error('connection lost');
      repo.save.mockRejectedValue(error);

      // WHEN
      const act = service.create(dto, 'admin');

      // THEN
      await expect(act).rejects.toBe(error);
    });
  });

  describe('update', () => {
    it('should keep dateAdded and addedBy and set updatedDate and modifiedBy', async () => {
      // GIVEN
      const existing = makeExisting();
      repo.findOne.mockResolvedValueOnce(existing).mockResolvedValueOnce(null);

      // WHEN
      const result = await service.update(5, dto, 'other@prueba.local');

      // THEN
      expect(result.dateAdded).toEqual(BEFORE);
      expect(result.addedBy).toBe('mrivera');
      expect(result.updatedDate).toEqual(NOW);
      expect(result.modifiedBy).toBe('other@prueba.local');
      expect(result.upcCode).toBe('012345678905');
    });

    it('should accept the product keeping its own upcCode', async () => {
      // GIVEN
      const existing = makeExisting();
      repo.findOne
        .mockResolvedValueOnce(existing)
        .mockResolvedValueOnce({ id: 5 });

      // WHEN
      const result = await service.update(
        5,
        { ...dto, upcCode: '731135748917' },
        'admin',
      );

      // THEN
      expect(result.upcCode).toBe('731135748917');
      expect(repo.save).toHaveBeenCalledWith(existing);
    });

    it('should throw ConflictException when the upcCode belongs to another product', async () => {
      // GIVEN
      repo.findOne
        .mockResolvedValueOnce(makeExisting())
        .mockResolvedValueOnce({ id: 8 });

      // WHEN
      const act = service.update(5, dto, 'admin');

      // THEN
      await expect(act).rejects.toThrow(ConflictException);
      expect(repo.save).not.toHaveBeenCalled();
    });

    it('should throw NotFoundException when the product does not exist', async () => {
      // GIVEN
      repo.findOne.mockResolvedValue(null);

      // WHEN
      const act = service.update(42, dto, 'admin');

      // THEN
      await expect(act).rejects.toThrow(NotFoundException);
      await expect(act).rejects.toThrow('El producto con id 42 no existe');
    });

    it('should throw BadRequestException when the subcategory is not in the category', async () => {
      // GIVEN
      repo.findOne.mockResolvedValue(makeExisting());
      catalog.findSubCategoryInCategory.mockResolvedValue(null);

      // WHEN
      const act = service.update(5, dto, 'admin');

      // THEN
      await expect(act).rejects.toThrow(BadRequestException);
    });
  });

  describe('findOne', () => {
    it('should return the product with its relations', async () => {
      // GIVEN
      const existing = makeExisting();
      repo.findOne.mockResolvedValue(existing);

      // WHEN
      const result = await service.findOne(5);

      // THEN
      expect(result).toBe(existing);
      expect(repo.findOne).toHaveBeenCalledWith({
        where: { id: 5 },
        relations: { subCategory: { category: true } },
      });
    });

    it('should throw NotFoundException when the product does not exist', async () => {
      // GIVEN
      repo.findOne.mockResolvedValue(null);

      // WHEN
      const act = service.findOne(7);

      // THEN
      await expect(act).rejects.toThrow(NotFoundException);
      await expect(act).rejects.toThrow('El producto con id 7 no existe');
    });
  });

  describe('findAll', () => {
    it('should list all products ordered by id without filter', async () => {
      // GIVEN
      repo.find.mockResolvedValue([]);

      // WHEN
      await service.findAll();

      // THEN
      expect(repo.find).toHaveBeenCalledWith({
        where: undefined,
        relations: { subCategory: { category: true } },
        order: { id: 'ASC' },
      });
    });

    it('should filter by exact upcCode', async () => {
      // GIVEN
      repo.find.mockResolvedValue([]);

      // WHEN
      await service.findAll('012345678905');

      // THEN
      expect(repo.find).toHaveBeenCalledWith(
        expect.objectContaining({ where: { upcCode: '012345678905' } }),
      );
    });
  });

  describe('remove', () => {
    it('should remove an existing product', async () => {
      // GIVEN
      const existing = makeExisting();
      repo.findOne.mockResolvedValue(existing);

      // WHEN
      await service.remove(5);

      // THEN
      expect(repo.remove).toHaveBeenCalledWith(existing);
    });

    it('should throw NotFoundException when the product does not exist', async () => {
      // GIVEN
      repo.findOne.mockResolvedValue(null);

      // WHEN
      const act = service.remove(11);

      // THEN
      await expect(act).rejects.toThrow('El producto con id 11 no existe');
      expect(repo.remove).not.toHaveBeenCalled();
    });
  });
});
