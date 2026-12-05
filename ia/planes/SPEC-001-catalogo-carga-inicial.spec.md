---
id: SPEC-001
status: IN_PROGRESS
feature: catalogo-carga-inicial
created: 2026-12-04
updated: 2026-12-04
author: spec-generator
version: "1.0"
related-specs: []
source: .github/requirements/hu-01-catalogo-carga-inicial.md
---

# Spec: Estructura del catálogo y carga inicial (HU-01)

> **Estado:** `DRAFT` → aprobar con `status: APPROVED` antes de iniciar implementación.
> **Ciclo de vida:** DRAFT → APPROVED → IN_PROGRESS → IMPLEMENTED → DEPRECATED
> **Stack:** NestJS 11 + TypeORM + PostgreSQL 16 (API :3000) · Next.js 15 App Router (Front :3001) · Jest

---

## 1. REQUERIMIENTOS

### Descripción
Crea el proyecto backend (NestJS + TypeORM), el modelo relacional Categoría → SubCategoría → Producto y la tabla de usuarios mediante migraciones, y un comando de **carga inicial** que importa `data/productos.csv` de forma validada, normalizada e idempotente. La carga crea los usuarios `admin` y `manager` e imprime un resumen. Es la base de todas las demás HU; no incluye pantallas.

### Requerimiento de Negocio
**Como** dueño del catálogo de productos, **quiero** que los productos estén organizados en Categorías y SubCategorías y que se carguen desde el archivo CSV existente, **para** arrancar el sistema con la información actual, ordenada y sin capturarla manualmente.

### Historias de Usuario

#### HU-01: Estructura del catálogo y carga inicial

```
Como:        Dueño del catálogo
Quiero:      el catálogo modelado en Categoría → SubCategoría → Producto y cargado desde el CSV
Para:        arrancar el sistema con la información actual sin capturarla a mano

Prioridad:   Must
Estimación:  L
Dependencias: Ninguna (habilita HU-02, HU-03, HU-04)
Capa:        Backend + DB
```

#### Criterios de Aceptación — HU-01

**Happy Path**
```gherkin
CRITERIO-1.1: Relaciones del catálogo navegables
  Dado que:  la carga inicial terminó
  Cuando:    consulto una Categoría (p. ej. BEB)
  Entonces:  obtengo todas sus SubCategorías (BEB-AGU, BEB-ENE, BEB-GAS, BEB-JUG)
  Y:         desde una SubCategoría obtengo todos sus Productos y la Categoría a la que pertenece

CRITERIO-1.2: Un Producto pertenece a una sola SubCategoría
  Dado que:  existe un Producto
  Cuando:    reviso su clasificación
  Entonces:  tiene exactamente una SubCategoría (FK NOT NULL) y, a través de ella, una Categoría

CRITERIO-1.3: Carga de todas las filas válidas del CSV
  Dado que:  la base está vacía y existe data/productos.csv (120 filas de datos)
  Cuando:    ejecuto `npm run seed`
  Entonces:  se cargan 5 Categorías, 17 SubCategorías y 109 Productos
  Y:         ninguna fila se pierde en silencio: las 11 filas no cargadas quedan registradas con su motivo

CRITERIO-1.4: Resumen de la carga
  Dado que:  la carga finalizó
  Cuando:    reviso la salida del comando
  Entonces:  veo un resumen con: filas leídas, Categorías / SubCategorías / Productos insertados, actualizados y sin cambios,
             filas rechazadas, duplicadas y con advertencia (con número de línea, Id y motivo)

CRITERIO-1.5: Usuarios semilla
  Dado que:  la carga inicial terminó
  Cuando:    consulto la tabla users
  Entonces:  existen admin@prueba.local (rol admin) y manager@prueba.local (rol manager) listos para iniciar sesión (HU-03)
```

**Error Path**
```gherkin
CRITERIO-1.6: Filas inválidas no se cargan pero se registran
  Dado que:  el CSV contiene filas que violan las reglas de negocio
  Cuando:    ejecuto la carga
  Entonces:  esas filas no crean Productos
  Y:         quedan en import_errors con severidad REJECTED, línea, Id, contenido original y motivo:
             | Línea | Id  | Motivo                         |
             | 32    | 103 | UPC_INVALID_FORMAT (11 dígitos) |
             | 39    | 104 | UPC_INVALID_FORMAT (4.24E+11)   |
             | 45    | 105 | UPC_INVALID_FORMAT (letra O)    |
             | 81    | 112 | SUBCATEGORY_CATEGORY_MISMATCH   |
             | 86    | 113 | CATEGORY_REQUIRED               |
             | 91    | 114 | SUBCATEGORY_REQUIRED            |
             | 101   | 115 | INVALID_DATE_ADDED (30-feb)     |
             | 106   | 116 | INVALID_DATE_ADDED (dd/mm/yyyy) |
             | 116   | 118 | INVALID_COLUMN_COUNT            |

CRITERIO-1.7: Fallo de la carga no deja datos a medias
  Dado que:  ocurre un error inesperado (p. ej. CSV inexistente o base caída)
  Cuando:    ejecuto la carga
  Entonces:  la transacción se revierte, el comando termina con código de salida ≠ 0 y un mensaje claro
```

**Edge Case**
```gherkin
CRITERIO-1.8: Idempotencia
  Dado que:  la carga ya se ejecutó
  Cuando:    la ejecuto nuevamente
  Entonces:  no se duplican Categorías, SubCategorías, Productos ni usuarios (siguen 5 / 17 / 109 / 2)
  Y:         el resumen reporta 0 insertados

CRITERIO-1.9: UPC con ceros a la izquierda y espacios
  Dado que:  el CSV contiene "010433218194" (Id 102) y " 863794026546 " (Id 107)
  Cuando:    ejecuto la carga
  Entonces:  se guardan como "010433218194" y "863794026546" (12 caracteres, sin perder el cero)

CRITERIO-1.10: Normalización y CSV con comillas
  Dado que:  el CSV contiene códigos en minúscula (Id 108: lac / lac-yog) y descripciones con comas y comillas (Id 109, 110)
  Cuando:    ejecuto la carga
  Entonces:  los códigos se guardan en mayúsculas (LAC / LAC-YOG) y las descripciones completas, sin desplazar columnas

CRITERIO-1.11: UPC duplicado en el CSV
  Dado que:  la fila Id 2 aparece dos veces idéntica y el UPC 731135748917 aparece en Id 9 y Id 101 con datos distintos
  Cuando:    ejecuto la carga
  Entonces:  se guarda un solo Producto por UPC; para Id 9/101 gana el de UpdatedDate más reciente (Id 101)
  Y:         la fila descartada queda en import_errors con severidad DUPLICATE

CRITERIO-1.12: Advertencias de calidad de datos
  Dado que:  Id 106 tiene dígito verificador UPC-A inválido, Id 111 no tiene descripción e Id 117 tiene UpdatedDate < DateAdded
  Cuando:    ejecuto la carga
  Entonces:  esos Productos se cargan y se registran en import_errors con severidad WARNING

CRITERIO-1.13: Re-carga no pisa ediciones más recientes
  Dado que:  un Producto cargado fue editado desde la aplicación (updated_date posterior al del CSV)
  Cuando:    ejecuto la carga de nuevo
  Entonces:  el Producto conserva la edición; solo se actualiza si el UpdatedDate del CSV es más reciente
```

#### Trazabilidad con el PDF
| Criterio PDF | CRITERIO spec | Cubierto por |
|--------------|---------------|--------------|
| HU-01 #1 | CRITERIO-1.1 | Entidades + relaciones TypeORM · test de repositorio / consulta SQL |
| HU-01 #2 | CRITERIO-1.2 | FK `sub_category_id NOT NULL` · migración |
| HU-01 #3 | CRITERIO-1.3, 1.6, 1.9–1.12 | `SeedService` + `CsvRowValidator` · tests unitarios |
| HU-01 #4 | CRITERIO-1.4 | Resumen impreso por `npm run seed` |
| HU-01 #5 | CRITERIO-1.8, 1.13 | Upserts `ON CONFLICT` · test de idempotencia |
| HU-01 #6 | CRITERIO-1.5 | Upsert de usuarios en la misma transacción |
| DoD: modelo reproducible | Migraciones TypeORM | `npm run migration:run` |
| DoD: comando documentado | `npm run seed` | README |
| DoD: relaciones en DB | FKs `ON DELETE RESTRICT` | Migración |

### Reglas de Negocio
1. **Campos obligatorios por fila:** `UpcCode`, `CategoryCode`, `SubCategoryCode`, `DateAdded`, `UpdatedDate`, `AddedBy`, `ModifiedBy`. `UpcDescription` es opcional (el reto no lo exige).
2. **UPC:** tras `trim`, exactamente 12 dígitos (`^[0-9]{12}$`); se guarda como texto. Sin autocorrección (no se rellenan ceros, no se convierte notación científica, no se reemplaza `O` por `0`).
3. **Pertenencia:** `SubCategoryCode` debe empezar por `<CategoryCode>-` (convención del CSV) y, si la SubCategoría ya existe, debe pertenecer a esa Categoría.
4. **Fechas:** formato estricto `YYYY-MM-DDTHH:mm:ssZ` y fecha calendario real.
5. **Unicidad:** un Producto por UPC; ante UPC repetido con datos distintos gana el `UpdatedDate` más reciente (empate: primera aparición).
6. **Idempotencia:** claves naturales `categories.code`, `sub_categories.code`, `products.upc_code`, `users.username`. El `Id` del CSV no es clave (Id 50 está repetido con productos distintos; ambos se cargan).
7. **Normalización:** `trim` en todos los campos; códigos de Categoría/SubCategoría en mayúsculas.
8. **Atomicidad:** toda la carga corre en una transacción; `import_errors` se reemplaza en cada ejecución (refleja la última carga).
9. **Fuente oficial:** `data/productos.csv` nunca se modifica.

---

## 2. DISEÑO

### Modelos de Datos (PostgreSQL + TypeORM)

#### Tablas afectadas
| Entidad | Tabla | Cambios | Descripción |
|---------|-------|---------|-------------|
| `Category` | `categories` | nueva | Categoría (solo código; el CSV no trae nombre) |
| `SubCategory` | `sub_categories` | nueva | SubCategoría de una Categoría |
| `Product` | `products` | nueva | Producto del catálogo con auditoría |
| `User` | `users` | nueva | Usuarios de la aplicación (semilla) |
| `ImportError` | `import_errors` | nueva | Filas rechazadas / duplicadas / con advertencia de la última carga |

#### Columnas — `categories`
| Columna (DB) | Propiedad (API) | Tipo PG | Nulo | Restricción | Descripción |
|--------------|-----------------|---------|------|-------------|-------------|
| `id` | `id` | `serial` | no | PK | Identificador |
| `code` | `code` | `varchar(20)` | no | UNIQUE | `BEB`, `LAC`, … |

#### Columnas — `sub_categories`
| Columna (DB) | Propiedad (API) | Tipo PG | Nulo | Restricción | Descripción |
|--------------|-----------------|---------|------|-------------|-------------|
| `id` | `id` | `serial` | no | PK | Identificador |
| `code` | `code` | `varchar(30)` | no | UNIQUE | `BEB-AGU`, … |
| `category_id` | `category` | `int` | no | FK → `categories(id)` ON DELETE RESTRICT, índice | Categoría dueña |

#### Columnas — `products`
| Columna (DB) | Propiedad (API) | Tipo PG | Nulo | Restricción | Descripción |
|--------------|-----------------|---------|------|-------------|-------------|
| `id` | `id` | `serial` | no | PK | Identificador interno |
| `upc_code` | `upcCode` | `char(12)` | no | UNIQUE, CHECK `upc_code ~ '^[0-9]{12}$'` | Código UPC |
| `upc_description` | `upcDescription` | `varchar(255)` | sí | — | Nombre del producto |
| `sub_category_id` | `subCategory` | `int` | no | FK → `sub_categories(id)` ON DELETE RESTRICT, índice | Clasificación |
| `date_added` | `dateAdded` | `timestamptz` | no | — | Alta (UTC) |
| `updated_date` | `updatedDate` | `timestamptz` | no | — | Última modificación (UTC) |
| `added_by` | `addedBy` | `varchar(100)` | no | — | Usuario de alta |
| `modified_by` | `modifiedBy` | `varchar(100)` | no | — | Usuario de modificación |

#### Columnas — `users`
| Columna (DB) | Propiedad | Tipo PG | Nulo | Restricción | Descripción |
|--------------|-----------|---------|------|-------------|-------------|
| `id` | `id` | `serial` | no | PK | Identificador |
| `username` | `username` | `varchar(150)` | no | UNIQUE | Email de login |
| `password_hash` | `passwordHash` | `varchar(100)` | no | — | bcrypt (cost 10) — ver S4 |
| `role` | `role` | `varchar(20)` | no | CHECK `role IN ('admin','manager')` | Rol |

#### Columnas — `import_errors`
| Columna (DB) | Tipo PG | Nulo | Descripción |
|--------------|---------|------|-------------|
| `id` | `serial` | no | PK |
| `line_number` | `int` | no | Línea del CSV (encabezado = 1) |
| `source_id` | `varchar(50)` | sí | Valor de la columna `Id` |
| `severity` | `varchar(20)` | no | `REJECTED` \| `DUPLICATE` \| `WARNING` |
| `reason` | `varchar(60)` | no | Código del motivo (tabla abajo) |
| `detail` | `text` | sí | Explicación legible |
| `raw_line` | `text` | no | Línea original sin modificar |
| `created_at` | `timestamptz` | no | Momento de la carga |

#### Motivos (`reason`)
| Código | Severidad | Condición |
|--------|-----------|-----------|
| `INVALID_COLUMN_COUNT` | REJECTED | La fila no tiene 9 columnas |
| `UPC_REQUIRED` | REJECTED | UPC vacío |
| `UPC_INVALID_FORMAT` | REJECTED | UPC no es `^[0-9]{12}$` tras `trim` |
| `CATEGORY_REQUIRED` | REJECTED | CategoryCode vacío |
| `SUBCATEGORY_REQUIRED` | REJECTED | SubCategoryCode vacío |
| `SUBCATEGORY_CATEGORY_MISMATCH` | REJECTED | SubCategoría no pertenece a la Categoría |
| `INVALID_DATE_ADDED` / `INVALID_UPDATED_DATE` | REJECTED | Formato no ISO estricto o fecha inexistente |
| `AUDIT_USER_REQUIRED` | REJECTED | AddedBy o ModifiedBy vacío |
| `DUPLICATE_ROW_IDENTICAL` | DUPLICATE | Fila idéntica a otra ya procesada |
| `DUPLICATE_UPC_OLDER` | DUPLICATE | Mismo UPC con datos distintos y UpdatedDate menor |
| `UPC_CHECK_DIGIT_INVALID` | WARNING | Dígito verificador UPC-A incorrecto |
| `DESCRIPTION_EMPTY` | WARNING | UpcDescription vacío |
| `UPDATED_BEFORE_ADDED` | WARNING | UpdatedDate < DateAdded |

#### Resultado esperado con el CSV entregado
| Concepto | Valor |
|----------|-------|
| Filas de datos leídas | 120 |
| Categorías | 5 (BEB, LAC, LIM, PAN, SNK) |
| SubCategorías | 17 |
| Productos | 109 |
| Rechazadas | 9 (Id 103, 104, 105, 112, 113, 114, 115, 116, 118) |
| Duplicadas | 2 (Id 2 idéntica, Id 9 reemplazada por Id 101) |
| Advertencias | 3 (Id 106, 111, 117) |
| Usuarios | 2 |

#### Índices / Constraints / Migración
- UNIQUE en `categories.code`, `sub_categories.code`, `products.upc_code`, `users.username` (claves naturales de upsert y búsquedas).
- Índices en `sub_categories.category_id` y `products.sub_category_id` (joins del listado).
- Migraciones: `<timestamp>-CreateCatalog.ts` (categories, sub_categories, products), `<timestamp>-CreateUsers.ts`, `<timestamp>-CreateImportErrors.ts`; todas con `down`.

### Mecanismo de carga

- **Comando:** `npm run seed` (en `backend/`) → `ts-node src/seed/seed.command.ts` que crea un `NestApplicationContext` y ejecuta `SeedService.run()`. No se expone `POST /load` (ver decisión S11).
- **Ruta del CSV:** variable `CSV_PATH` (por defecto `../data/productos.csv` relativo a `backend/`).
- **Flujo de `SeedService.run()`:**
  1. Leer el archivo y parsear con `csv-parse` (`relax_column_count: true` para detectar columnas de más/menos, `trim: false` para conservar `raw_line`).
  2. Validar y normalizar cada fila con `CsvRowValidator` (función pura, testeable) → `valid | rejected` + `warnings[]`.
  3. Resolver duplicados por UPC en memoria (regla 5).
  4. En **una transacción**: upsert de Categorías y SubCategorías (`ON CONFLICT (code) DO NOTHING`), upsert de Productos en lote (`ON CONFLICT (upc_code) DO UPDATE ... WHERE products.updated_date < EXCLUDED.updated_date`), upsert de usuarios (`ON CONFLICT (username) DO NOTHING`), `DELETE FROM import_errors` + insert de los registros de esta corrida.
  5. Imprimir resumen (tabla en consola) y devolver `SeedSummary`.
- **`SeedSummary`:**
  ```json
  {
    "rowsRead": 120,
    "categories":    { "inserted": 5,   "existing": 0 },
    "subCategories": { "inserted": 17,  "existing": 0 },
    "products":      { "inserted": 109, "updated": 0, "unchanged": 0 },
    "users":         { "inserted": 2,   "existing": 0 },
    "rejected": 9, "duplicates": 2, "warnings": 3,
    "issues": [{ "line": 32, "sourceId": "103", "severity": "REJECTED", "reason": "UPC_INVALID_FORMAT", "detail": "UPC '10433218194' must have exactly 12 digits" }]
  }
  ```

### API Endpoints
Ninguno en esta HU. Los endpoints de lectura (`GET /categories`, `GET /categories/:categoryCode/subcategories`) se especifican en HU-02 porque requieren el guard de autenticación de HU-03.

### Diseño Frontend
No aplica en esta HU.

### Decisiones sobre requisitos en conflicto
> El usuario confirma estas decisiones al aprobar la spec. Se copian a `README.md > Supuestos y decisiones` y a `ia/README.md`.

| ID | Requisito literal del reto | Riesgo | Decisión propuesta | Justificación |
|----|----------------------------|--------|--------------------|---------------|
| D1 | "Guarda el UpcCode como campo numérico" | Un tipo numérico elimina ceros a la izquierda: `010433218194` → `10433218194`, que además colisiona con la fila Id 103 | `char(12)` + `CHECK ^[0-9]{12}$` + UNIQUE | Conserva el valor exacto del negocio. Con índice B-tree, buscar en un `char(12)` es comparable a un `bigint` y la diferencia de espacio (12 vs 8 bytes por fila) es despreciable |
| D4 | "Se cargan todas las filas tal como vienen" vs campos obligatorios, UPC único y pertenencia | Cargar filas inválidas rompe las reglas de negocio; descartarlas en silencio pierde registros | Cargar las filas válidas (normalizadas) y registrar **todas** las demás en `import_errors` con línea, contenido original y motivo; el resumen las lista | Ningún registro se pierde (queda trazado y corregible en origen) sin violar la integridad del catálogo |
| D4.a | UPC repetido con datos distintos (Id 9 vs 101) | Elegir uno pierde el otro | Gana el `UpdatedDate` más reciente; el otro queda como `DUPLICATE` | Regla determinista y explicable: la información más reciente prevalece |
| D4.b | Re-ejecución de la carga | Sobrescribir ediciones hechas en la app | Upsert que solo actualiza si el `UpdatedDate` del CSV es más reciente | Idempotente sin pisar cambios posteriores |
| D4.c | Filas con problemas menores (dígito verificador, descripción vacía, fechas invertidas) | Rechazarlas pierde productos con UPC válido | Cargarlas con severidad `WARNING` | Los datos obligatorios son válidos; la advertencia permite corregirlas |
| S4 | "Soporte necesita poder leer la contraseña desde la base de datos" | Contraseñas en texto plano: cualquier acceso a la DB o backup expone credenciales | Guardar **hash bcrypt**; las credenciales de demo se documentan en el README; para "olvidé mi contraseña" soporte la restablece (re-ejecutar seed o script `npm run user:reset-password`) | Práctica mínima de seguridad (OWASP ASVS 2.4). Se documenta como desviación consciente del enunciado |
| S11 | Carga como endpoint `POST /load` sin token | Cualquiera podría recargar o alterar datos | Carga **solo por comando** `npm run seed`; no se expone `/load` | El enunciado permite script o comando; elimina un endpoint público con efecto destructivo |

### Arquitectura y Dependencias
- **Paquetes npm nuevos (backend):** `@nestjs/typeorm`, `typeorm`, `pg`, `@nestjs/config`, `class-validator`, `class-transformer`, `csv-parse`, `bcrypt`, `@types/bcrypt` (dev), `ts-node` (dev).
- **Módulos Nest:** `ConfigModule` (global, validación de env), `TypeOrmModule.forRootAsync`, `CatalogModule` (entidades Category/SubCategory), `ProductsModule` (entidad Product), `UsersModule` (entidad User), `SeedModule` (SeedService, CsvRowValidator, ImportError).
- **Variables de entorno (`backend/.env`, también en `.env.example`):** `DATABASE_URL`, `CSV_PATH`, `SEED_ADMIN_PASSWORD=Admin123!`, `SEED_MANAGER_PASSWORD=Manager123!`.
- **Raíz del repo:** copiar del paquete del reto `docker-compose.yml`, `data/productos.csv` (sin cambios) y `.env.example`.
- **Scripts `backend/package.json`:** `migration:generate`, `migration:run`, `migration:revert`, `seed`.

### Notas de Implementación
- Usar el `DataSource` de `src/database/data-source.ts` tanto para la CLI de migraciones como para la app (misma config).
- `CsvRowValidator` debe ser una clase/función **pura** (sin DB) para poder testear cada caso de la tabla de motivos.
- Las fechas se parsean con validación de calendario real (no aceptar `2026-02-30`): comparar `Date` reconstruida contra el texto original.
- Insertar Productos en lote (un `INSERT ... VALUES (...), (...)` o `createQueryBuilder().insert().orUpdate()`), nunca en bucle fila a fila.
- `raw_line` es la línea original del archivo (por índice de línea), no la reconstrucción del parser.
- No usar `synchronize: true`.

---

## 3. LISTA DE TAREAS

> Marcar `[x]` al completar. El Orchestrator monitorea este checklist.

### Base de proyecto
- [x] Copiar a la raíz `docker-compose.yml`, `data/productos.csv` y `.env.example` del paquete del reto
- [x] Crear proyecto NestJS en `backend/` (TypeScript strict, ESLint, Prettier, Jest)
- [x] `ConfigModule` global con validación de variables
- [x] `TypeOrmModule` + `src/database/data-source.ts` + scripts de migración

### Base de datos
- [x] Entidades `Category`, `SubCategory`, `Product`, `User`, `ImportError`
- [x] Migraciones reversibles generadas y aplicadas sobre el PostgreSQL del docker-compose

### Backend (carga)
- [x] `CsvRowValidator` — validación + normalización + motivos
- [x] `SeedService.run()` — parseo, resolución de duplicados, upserts transaccionales, `import_errors`, resumen
- [x] `seed.command.ts` + script `npm run seed`
- [x] Verificado: primera carga 5 / 17 / 109 / 2 usuarios; segunda carga 0 insertados

### Tests Backend (Jest)
- [x] `csv-row.validator.spec.ts` — cada motivo de la tabla (filas 102, 103, 104, 105, 107, 108, 109, 110, 112–118)
- [x] `seed.service.spec.ts` — resolución de duplicados (Id 2, Id 9/101) y armado del resumen con repositorios mockeados
- [x] Test de idempotencia (segunda corrida no inserta) con base de test o mocks

### Frontend
- [ ] No aplica

### Tests Frontend (Jest + RTL)
- [ ] No aplica

### QA y entrega
- [ ] `/gherkin-case-generator`
- [ ] `/risk-identifier`
- [ ] Decisiones D1, D4, S4, S11 copiadas a `README.md > Supuestos y decisiones`
- [ ] README: cómo levantar la DB, aplicar migraciones y ejecutar `npm run seed` (con ejemplo de resumen)
- [x] Prompt/plan registrado en `ia/` (aceptado / modificado / descartado)
- [x] Commit(s) Conventional Commits en inglés
- [ ] Actualizar estado spec: `status: IMPLEMENTED`
