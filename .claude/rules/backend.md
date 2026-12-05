---
description: Reglas de backend del proyecto (NestJS + TypeORM + PostgreSQL). Se aplica automáticamente a archivos del backend.
paths:
  - "backend/**"
---

# Reglas de Backend — NestJS + TypeORM + PostgreSQL

> Precedencia: **enunciado del reto** (`.github/requirements/00-contexto-prueba.md`) > spec APPROVED > este archivo > lineamientos genéricos.

## Stack aprobado

- **Node.js 22 LTS** (compatible 20) + **TypeScript** (`strict: true`)
- **NestJS 11** (`@nestjs/core`, `@nestjs/common`, `@nestjs/config`)
- **TypeORM** + `@nestjs/typeorm` + driver `pg` — PostgreSQL 16 del `docker-compose.yml` entregado
- **class-validator** + **class-transformer** — validación de DTOs con `ValidationPipe` global
- **@nestjs/jwt** + **@nestjs/passport** + `passport-jwt` — JWT **HS256**
- **bcrypt** — hash de contraseñas (salvo decisión distinta registrada en la spec)
- **csv-parse** — parser CSV RFC 4180 para la carga inicial (nunca `split(',')`)
- **nest-commander** o script `ts-node` — comando de carga (`npm run seed`)
- **@nestjs/terminus** — `/health` (extra HU-E2)
- **Jest** + **supertest** — tests (ver `rules/testing.md`)

**Prohibido:** Express/Fastify "a mano" fuera de Nest, Prisma/Sequelize/Mongoose (el ORM elegido es TypeORM), `synchronize: true` fuera de tests, SQL concatenado, JavaScript sin tipos.

## Estructura (módulos por feature)

```
backend/
├── src/
│   ├── main.ts                      ← bootstrap: CORS, ValidationPipe global, filtro global, puerto 3000
│   ├── app.module.ts
│   ├── config/                      ← env.validation.ts, typeorm.config.ts
│   ├── database/
│   │   ├── data-source.ts           ← DataSource para CLI de migraciones
│   │   └── migrations/              ← <timestamp>-<Nombre>.ts
│   ├── common/
│   │   ├── decorators/              ← @Public(), @Roles(), @CurrentUser()
│   │   ├── guards/                  ← JwtAuthGuard (global), RolesGuard (global)
│   │   ├── filters/                 ← AllExceptionsFilter
│   │   └── utils/                   ← iso-date.ts (formato YYYY-MM-DDTHH:mm:ssZ)
│   ├── auth/                        ← auth.module/controller/service, jwt.strategy, dto/
│   ├── users/                       ← user.entity, users.service, role.enum
│   ├── catalog/                     ← category.entity, subcategory.entity, categories.controller/service
│   ├── products/                    ← product.entity, dto/, products.controller/service/repository
│   ├── seed/                        ← csv-row.validator.ts, seed.service.ts, seed.command.ts
│   └── health/                      ← health.controller (extra)
└── test/                            ← *.e2e-spec.ts (supertest)
```

## Arquitectura en capas

```
controller → service → repository (TypeORM Repository<Entity>) → PostgreSQL
```

| Capa | Responsabilidad | Prohibido |
|------|----------------|-----------|
| `*.controller.ts` | Rutas, decoradores (`@Roles`, `@Public`), recibir DTOs, mapear a response DTO | Lógica de negocio, acceso a repositorios |
| `*.service.ts` | Reglas de negocio (UPC único, SubCategoría ∈ Categoría, auditoría), lanzar excepciones HTTP de Nest (`NotFoundException`, `ConflictException`, `BadRequestException`) | Queries SQL/QueryBuilder directos complejos |
| `*.repository.ts` / `Repository<T>` | Acceso a datos vía `@InjectRepository`; queries con relaciones/`QueryBuilder` parametrizado | Lógica de negocio, excepciones HTTP |
| `dto/*.dto.ts` | `Create*Dto`, `Update*Dto` (`PartialType`), `*ResponseDto` con decoradores class-validator | Lógica |
| `*.entity.ts` | Mapeo TypeORM: columnas, FKs, índices, `CHECK` | Lógica de negocio |

## Inyección de dependencias (obligatorio)

```ts
@Injectable()
export class ProductsService {
  constructor(
    @InjectRepository(Product) private readonly products: Repository<Product>,
    private readonly catalog: CatalogService,
  ) {}
}
```
Siempre DI por constructor de Nest. NUNCA `new Service()` ni singletons manuales. Cada feature es un `@Module` que exporta solo lo que otros módulos usan.

## Contrato HTTP (fijado por el reto)

- **Sin prefijo global** (`/api/v1` NO): rutas exactas del enunciado — `/auth/login`, `/products`, `/products/:id`, `/products/:id/delete`, `/categories`, `/categories/:categoryCode/subcategories`, `/load`, `/health`.
- JSON en **camelCase**: `upcDescription`, `upcCode`, `categoryCode`, `subCategoryCode`, `dateAdded`, `updatedDate`, `addedBy`, `modifiedBy`.
- Fechas: columnas `timestamptz`; en la API **exactamente** `YYYY-MM-DDTHH:mm:ssZ` (UTC, sin milisegundos) — usar `common/utils/iso-date.ts`; validar entrada con regex + fecha real.
- Login responde exactamente `{ "accessToken": "<jwt>" }` (sin envelope `{success,data}`).
- Códigos: 200 / 201 / 204, **400** validación (indicar campo), **401** sin token / token inválido / credenciales, **403** rol sin permiso, **404** no existe, **409** UPC duplicado (o el que decida la spec).
- Formato de error: el de Nest `{ statusCode, message, error }`; `message` con el detalle de validación por campo. El nivel de detalle técnico expuesto lo define la spec (trampa S8).
- Autenticación: `JwtAuthGuard` y `RolesGuard` registrados globalmente (`APP_GUARD`); rutas públicas con `@Public()`; escritura con `@Roles(Role.Admin)`.
- CORS y origen/uso del `JWT_SECRET`: según decisión registrada en la spec (trampas S2, S9).

## Convenciones de código

- Archivos kebab-case con sufijo Nest: `products.controller.ts`, `create-product.dto.ts`, `product.entity.ts`.
- Clases PascalCase; métodos/variables camelCase; tablas/columnas `snake_case` plural (`products`, `sub_categories`, `upc_code`) usando `name:` en `@Column`/`@Entity`.
- Configuración solo vía `ConfigService` (validada al arrancar); nunca `process.env` disperso.
- `async/await` siempre; sin `any` (usar tipos o `unknown`).
- Logging con `Logger` de Nest; nunca `console.log`.
- Nunca loguear contraseñas, tokens ni la query string de `/auth/login`.

## Anti-patrones prohibidos

- Lógica de negocio en controllers o entities.
- Validar solo en el Front: toda regla del reto se valida en la API.
- Confiar en datos de auditoría o rol enviados por el cliente sin decisión explícita en la spec.
- `synchronize: true` contra la base real (usar migraciones).
- Queries N+1 al listar productos (usar `relations`/`leftJoinAndSelect`).
- Credenciales o secretos hardcodeados en código.

## Lineamientos complementarios

`.claude/docs/lineamientos/dev-guidelines.md` — Clean Code, SOLID, API REST, Seguridad, Observabilidad.
