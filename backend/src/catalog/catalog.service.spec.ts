import { NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { CatalogService } from './catalog.service';
import { Category } from './category.entity';
import { SubCategory } from './sub-category.entity';

describe('CatalogService', () => {
  let service: CatalogService;
  const categories = { find: jest.fn(), findOneBy: jest.fn() };
  const subCategories = { find: jest.fn(), findOne: jest.fn() };

  const category = { id: 7, code: 'BEB' } as Category;
  const subCategory = { id: 3, code: 'BEB-JUG', category } as SubCategory;

  beforeEach(async () => {
    jest.resetAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [
        CatalogService,
        { provide: getRepositoryToken(Category), useValue: categories },
        { provide: getRepositoryToken(SubCategory), useValue: subCategories },
      ],
    }).compile();
    service = moduleRef.get(CatalogService);
  });

  describe('findCategories', () => {
    it('should return the categories ordered by code', async () => {
      // GIVEN
      categories.find.mockResolvedValue([category]);

      // WHEN
      const result = await service.findCategories();

      // THEN
      expect(result).toEqual([category]);
      expect(categories.find).toHaveBeenCalledWith({ order: { code: 'ASC' } });
    });
  });

  describe('findSubCategories', () => {
    it('should return the subcategories of a category ignoring case and spaces', async () => {
      // GIVEN
      categories.findOneBy.mockResolvedValue(category);
      subCategories.find.mockResolvedValue([subCategory]);

      // WHEN
      const result = await service.findSubCategories('  beb ');

      // THEN
      expect(result).toEqual([subCategory]);
      expect(categories.findOneBy).toHaveBeenCalledWith({ code: 'BEB' });
      expect(subCategories.find).toHaveBeenCalledWith({
        where: { category: { id: 7 } },
        relations: { category: true },
        order: { code: 'ASC' },
      });
    });

    it('should throw NotFoundException when the category does not exist', async () => {
      // GIVEN
      categories.findOneBy.mockResolvedValue(null);

      // WHEN
      const act = service.findSubCategories('XXX');

      // THEN
      await expect(act).rejects.toThrow(NotFoundException);
      await expect(act).rejects.toThrow('La categoría XXX no existe');
      expect(subCategories.find).not.toHaveBeenCalled();
    });
  });

  describe('findSubCategoryInCategory', () => {
    it('should return the subcategory when it belongs to the category', async () => {
      // GIVEN
      subCategories.findOne.mockResolvedValue(subCategory);

      // WHEN
      const result = await service.findSubCategoryInCategory(
        ' beb',
        'beb-jug ',
      );

      // THEN
      expect(result).toBe(subCategory);
      expect(subCategories.findOne).toHaveBeenCalledWith({
        where: { code: 'BEB-JUG', category: { code: 'BEB' } },
        relations: { category: true },
      });
    });

    it('should return null when the subcategory does not belong to the category', async () => {
      // GIVEN
      subCategories.findOne.mockResolvedValue(null);

      // WHEN
      const result = await service.findSubCategoryInCategory('LIM', 'BEB-JUG');

      // THEN
      expect(result).toBeNull();
    });
  });
});
