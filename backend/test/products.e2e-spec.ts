import {
  ConflictException,
  INestApplication,
  Logger,
  NotFoundException,
  ValidationPipe,
} from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import request from 'supertest';
import type { App } from 'supertest/types';
import { AuthModule } from '../src/auth/auth.module';
import { CatalogService } from '../src/catalog/catalog.service';
import { CategoriesController } from '../src/catalog/categories.controller';
import { Category } from '../src/catalog/category.entity';
import { SubCategory } from '../src/catalog/sub-category.entity';
import { AllExceptionsFilter } from '../src/common/filters/all-exceptions.filter';
import { CreateProductDto } from '../src/products/dto/create-product.dto';
import { Product } from '../src/products/product.entity';
import { ProductsController } from '../src/products/products.controller';
import { ProductsService } from '../src/products/products.service';
import { Role } from '../src/users/role.enum';
import { User } from '../src/users/user.entity';

const JWT_SECRET = 'e2e-secret-'.padEnd(40, 'x');
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

const sampleProduct = (): Product =>
  ({
    id: 1,
    upcCode: '012345678905',
    upcDescription: 'Jugo',
    subCategory: {
      id: 2,
      code: 'BEB-JUG',
      category: { id: 1, code: 'BEB' },
    },
    dateAdded: new Date('2026-03-05T10:00:00.123Z'),
    updatedDate: new Date('2026-03-05T10:00:00.123Z'),
    addedBy: 'admin@prueba.local',
    modifiedBy: 'admin@prueba.local',
  }) as Product;

describe('Products and catalog (e2e)', () => {
  let app: INestApplication;
  let adminToken: string;
  let managerToken: string;
  const productsService = {
    findAll: jest.fn(),
    findOne: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    remove: jest.fn(),
  };
  const catalogService = {
    findCategories: jest.fn(),
    findSubCategories: jest.fn(),
  };

  const sign = (role: Role, username: string): string =>
    new JwtService({
      secret: JWT_SECRET,
      signOptions: { expiresIn: '1h' },
    }).sign({ sub: 1, username, role });

  beforeAll(() => {
    adminToken = sign(Role.Admin, 'admin@prueba.local');
    managerToken = sign(Role.Manager, 'manager@prueba.local');
  });

  beforeEach(async () => {
    jest.resetAllMocks();
    // The filter logs every 500 on purpose; keep test output clean.
    jest.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
    productsService.findAll.mockResolvedValue([sampleProduct()]);
    productsService.findOne.mockResolvedValue(sampleProduct());
    productsService.create.mockResolvedValue(sampleProduct());
    productsService.update.mockResolvedValue(sampleProduct());
    productsService.remove.mockResolvedValue(undefined);

    const moduleRef = await Test.createTestingModule({
      imports: [
        ConfigModule.forRoot({
          isGlobal: true,
          ignoreEnvFile: true,
          load: [() => ({ JWT_SECRET, JWT_EXPIRES_IN: '1h' })],
        }),
        AuthModule,
      ],
      controllers: [ProductsController, CategoriesController],
      providers: [
        { provide: ProductsService, useValue: productsService },
        { provide: CatalogService, useValue: catalogService },
      ],
    })
      .overrideProvider(getRepositoryToken(User))
      .useValue({})
      .overrideProvider(getRepositoryToken(Category))
      .useValue({})
      .overrideProvider(getRepositoryToken(SubCategory))
      .useValue({})
      .compile();
    app = moduleRef.createNestApplication();
    // Same options and filter as main.ts
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: false,
        transform: true,
        stopAtFirstError: true,
      }),
    );
    app.useGlobalFilters(new AllExceptionsFilter());
    await app.init();
  });

  afterEach(async () => {
    await app.close();
  });

  const http = (): App => app.getHttpServer() as App;
  const asAdmin = (req: request.Test): request.Test =>
    req.set('Authorization', `Bearer ${adminToken}`);
  const asManager = (req: request.Test): request.Test =>
    req.set('Authorization', `Bearer ${managerToken}`);

  const validBody = {
    upcCode: '012345678905',
    upcDescription: 'Jugo',
    categoryCode: 'BEB',
    subCategoryCode: 'BEB-JUG',
  };

  describe('authentication', () => {
    it('should return 401 on GET /products without a token', async () => {
      // GIVEN / WHEN
      const res = await request(http()).get('/products');

      // THEN
      expect(res.status).toBe(401);
      expect(productsService.findAll).not.toHaveBeenCalled();
    });

    it('should return 401 on GET /products with an invalid token', async () => {
      // GIVEN / WHEN
      const res = await request(http())
        .get('/products')
        .set('Authorization', 'Bearer not-a-token');

      // THEN
      expect(res.status).toBe(401);
    });
  });

  describe('manager role', () => {
    it('should return 200 with ISO dates on GET /products', async () => {
      // GIVEN / WHEN
      const res = await asManager(request(http()).get('/products'));

      // THEN
      expect(res.status).toBe(200);
      expect(res.body).toEqual([
        {
          id: 1,
          upcCode: '012345678905',
          upcDescription: 'Jugo',
          categoryCode: 'BEB',
          subCategoryCode: 'BEB-JUG',
          dateAdded: '2026-03-05T10:00:00Z',
          updatedDate: '2026-03-05T10:00:00Z',
          addedBy: 'admin@prueba.local',
          modifiedBy: 'admin@prueba.local',
        },
      ]);
    });

    it('should return 200 on GET /products/1', async () => {
      // GIVEN / WHEN
      const res = await asManager(request(http()).get('/products/1'));

      // THEN
      expect(res.status).toBe(200);
      expect(productsService.findOne).toHaveBeenCalledWith(1);
    });

    it('should return 200 on GET /categories', async () => {
      // GIVEN
      catalogService.findCategories.mockResolvedValue([{ id: 1, code: 'BEB' }]);

      // WHEN
      const res = await asManager(request(http()).get('/categories'));

      // THEN
      expect(res.status).toBe(200);
      expect(res.body).toEqual([{ code: 'BEB' }]);
    });

    it.each([
      ['POST', '/products'],
      ['PUT', '/products/1'],
      ['PATCH', '/products/1'],
      ['DELETE', '/products/1'],
      ['GET', '/products/1/delete'],
    ])('should return 403 on %s %s', async (method, path) => {
      // GIVEN
      const req =
        request(http())[
          method.toLowerCase() as 'get' | 'post' | 'put' | 'patch' | 'delete'
        ](path);

      // WHEN
      const res = await asManager(req).send(validBody);

      // THEN
      expect(res.status).toBe(403);
      expect(productsService.create).not.toHaveBeenCalled();
      expect(productsService.update).not.toHaveBeenCalled();
      expect(productsService.remove).not.toHaveBeenCalled();
    });
  });

  describe('POST /products (admin)', () => {
    it('should return 400 listing every required field for an empty body', async () => {
      // GIVEN / WHEN
      const res = await asAdmin(request(http()).post('/products').send({}));

      // THEN
      const body = res.body as { message: string[] };
      expect(res.status).toBe(400);
      expect(body.message).toEqual(
        expect.arrayContaining([
          'upcCode es obligatorio',
          'categoryCode es obligatorio',
          'subCategoryCode es obligatorio',
        ]),
      );
    });

    it('should return 400 when upcCode does not have 12 digits', async () => {
      // GIVEN
      const body = { ...validBody, upcCode: '123' };

      // WHEN
      const res = await asAdmin(request(http()).post('/products').send(body));

      // THEN
      expect(res.status).toBe(400);
      expect((res.body as { message: string[] }).message).toEqual([
        'upcCode debe tener exactamente 12 dígitos',
      ]);
    });

    it('should return 400 when upcCode is a number instead of text', async () => {
      // GIVEN
      const body = { ...validBody, upcCode: 12345678905 };

      // WHEN
      const res = await asAdmin(request(http()).post('/products').send(body));

      // THEN
      expect(res.status).toBe(400);
    });

    it('should return 201 and pass a sanitized DTO plus the username to the service', async () => {
      // GIVEN
      const body = {
        upcCode: ' 012345678905 ',
        upcDescription: ' Jugo ',
        categoryCode: ' beb ',
        subCategoryCode: ' beb-jug ',
        token: 'injected',
        dateAdded: '1999-01-01T00:00:00Z',
        addedBy: 'hacker',
      };

      // WHEN
      const res = await asAdmin(request(http()).post('/products').send(body));

      // THEN
      expect(res.status).toBe(201);
      const [dto, username] = productsService.create.mock.calls[0] as [
        CreateProductDto,
        string,
      ];
      expect(dto).toEqual({
        upcCode: '012345678905',
        upcDescription: 'Jugo',
        categoryCode: 'BEB',
        subCategoryCode: 'BEB-JUG',
      });
      expect(dto).not.toHaveProperty('token');
      expect(dto).not.toHaveProperty('dateAdded');
      expect(dto).not.toHaveProperty('addedBy');
      expect(username).toBe('admin@prueba.local');
      expect((res.body as { upcCode: string }).upcCode).toBe('012345678905');
    });

    it('should return 409 when the service reports a duplicated upcCode', async () => {
      // GIVEN
      productsService.create.mockRejectedValue(
        new ConflictException(
          'El upcCode 012345678905 ya existe en el catálogo',
        ),
      );

      // WHEN
      const res = await asAdmin(
        request(http()).post('/products').send(validBody),
      );

      // THEN
      expect(res.status).toBe(409);
      expect((res.body as { message: string }).message).toBe(
        'El upcCode 012345678905 ya existe en el catálogo',
      );
    });
  });

  describe('PUT, DELETE and aliases (admin)', () => {
    it('should return 200 on PUT /products/1 and pass id, DTO and username', async () => {
      // GIVEN / WHEN
      const res = await asAdmin(
        request(http()).put('/products/1').send(validBody),
      );

      // THEN
      expect(res.status).toBe(200);
      expect(productsService.update).toHaveBeenCalledWith(
        1,
        validBody,
        'admin@prueba.local',
      );
    });

    it('should return 404 on PUT when the service throws NotFoundException', async () => {
      // GIVEN
      productsService.update.mockRejectedValue(
        new NotFoundException('El producto con id 1 no existe'),
      );

      // WHEN
      const res = await asAdmin(
        request(http()).put('/products/1').send(validBody),
      );

      // THEN
      expect(res.status).toBe(404);
    });

    it('should return 204 on DELETE /products/1', async () => {
      // GIVEN / WHEN
      const res = await asAdmin(request(http()).delete('/products/1'));

      // THEN
      expect(res.status).toBe(204);
      expect(productsService.remove).toHaveBeenCalledWith(1);
    });

    it('should return 204 on GET /products/1/delete', async () => {
      // GIVEN / WHEN
      const res = await asAdmin(request(http()).get('/products/1/delete'));

      // THEN
      expect(res.status).toBe(204);
      expect(productsService.remove).toHaveBeenCalledWith(1);
    });
  });

  describe('query and params validation', () => {
    it('should return 400 on GET /products/abc', async () => {
      // GIVEN / WHEN
      const res = await asAdmin(request(http()).get('/products/abc'));

      // THEN
      expect(res.status).toBe(400);
      expect(productsService.findOne).not.toHaveBeenCalled();
    });

    it('should return 400 on GET /products?upcCode=123', async () => {
      // GIVEN / WHEN
      const res = await asAdmin(request(http()).get('/products?upcCode=123'));

      // THEN
      expect(res.status).toBe(400);
      expect(productsService.findAll).not.toHaveBeenCalled();
    });

    it('should pass a valid upcCode filter to the service', async () => {
      // GIVEN / WHEN
      const res = await asAdmin(
        request(http()).get('/products?upcCode=012345678905'),
      );

      // THEN
      expect(res.status).toBe(200);
      expect(productsService.findAll).toHaveBeenCalledWith('012345678905');
    });
  });

  describe('error handling', () => {
    it('should return a generic 500 with errorId and no technical detail', async () => {
      // GIVEN
      const secret = 'relation "products" does not exist';
      productsService.findAll.mockRejectedValue(new Error(secret));

      // WHEN
      const res = await asAdmin(request(http()).get('/products'));

      // THEN
      const body = res.body as {
        statusCode: number;
        message: string;
        errorId: string;
      };
      expect(res.status).toBe(500);
      expect(body.statusCode).toBe(500);
      expect(body.message).toBe('Error interno del servidor');
      expect(body.errorId).toMatch(UUID);
      expect(JSON.stringify(body)).not.toContain(secret);
    });
  });

  describe('GET /categories/:categoryCode/subcategories', () => {
    it('should return 200 with the subcategories', async () => {
      // GIVEN
      catalogService.findSubCategories.mockResolvedValue([
        { id: 2, code: 'BEB-JUG', category: { id: 1, code: 'BEB' } },
      ]);

      // WHEN
      const res = await asManager(
        request(http()).get('/categories/BEB/subcategories'),
      );

      // THEN
      expect(res.status).toBe(200);
      expect(res.body).toEqual([{ code: 'BEB-JUG', categoryCode: 'BEB' }]);
    });

    it('should return 404 when the category does not exist', async () => {
      // GIVEN
      catalogService.findSubCategories.mockRejectedValue(
        new NotFoundException('La categoría XXX no existe'),
      );

      // WHEN
      const res = await asAdmin(
        request(http()).get('/categories/XXX/subcategories'),
      );

      // THEN
      expect(res.status).toBe(404);
      expect((res.body as { message: string }).message).toBe(
        'La categoría XXX no existe',
      );
    });

    it('should return 401 without a token', async () => {
      // GIVEN / WHEN
      const res = await request(http()).get('/categories/BEB/subcategories');

      // THEN
      expect(res.status).toBe(401);
    });
  });
});
