// Plantilla — backend/test/products.e2e-spec.ts (Jest + supertest)
// Arranca la app real (guards, pipes, filtros) con repositorios mockeados o una base de test dedicada.
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { JwtService } from '@nestjs/jwt';
import request from 'supertest';
import { AppModule } from '../src/app.module';

describe('Products (e2e)', () => {
  let app: INestApplication;
  let adminToken: string;
  let managerToken: string;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      // .overrideProvider(getRepositoryToken(Product)).useValue(repoMock)
      .compile();
    app = moduleRef.createNestApplication();
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }));
    await app.init();

    const jwt = moduleRef.get(JwtService);
    adminToken = jwt.sign({ sub: 1, username: 'admin@prueba.local', role: 'admin' });
    managerToken = jwt.sign({ sub: 2, username: 'manager@prueba.local', role: 'manager' });
  });

  afterAll(() => app.close());

  it('GET /products without token returns 401', () =>
    request(app.getHttpServer()).get('/products').expect(401));

  it('GET /products as manager returns 200', () =>
    request(app.getHttpServer()).get('/products').set('Authorization', `Bearer ${managerToken}`).expect(200));

  it('POST /products as manager returns 403', () =>
    request(app.getHttpServer())
      .post('/products')
      .set('Authorization', `Bearer ${managerToken}`)
      .send({ upcCode: '123456789012', categoryCode: 'BEB', subCategoryCode: 'BEB-AGU' })
      .expect(403));

  it('POST /products without upcCode returns 400 naming the field', async () => {
    const res = await request(app.getHttpServer())
      .post('/products')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ categoryCode: 'BEB', subCategoryCode: 'BEB-AGU' })
      .expect(400);
    expect(JSON.stringify(res.body.message)).toContain('upcCode');
  });

  it('GET /products/:id with unknown id returns 404', () =>
    request(app.getHttpServer()).get('/products/999999').set('Authorization', `Bearer ${adminToken}`).expect(404));
});
