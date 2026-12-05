# Catálogo de Productos UPC

Aplicación full-stack que carga el catálogo de productos desde `data/productos.csv` a PostgreSQL, expone una API REST para gestionarlo y ofrece un Front con login JWT y roles `admin` / `manager`.

| Capa | Tecnología | Carpeta | Puerto |
|------|-----------|---------|--------|
| API | NestJS 11 + TypeORM + PostgreSQL 16 | `backend/` | 3000 |
| Front | Next.js 15 (App Router) | `frontend/` | 3001 |
| Base de datos | PostgreSQL 16 (`docker-compose.yml`) | — | 5432 |

> Estado: HU-01 (modelo y carga inicial) implementada. HU-02 a HU-04 en curso.

## Requisitos

- Node.js 20 o 22 LTS (`.nvmrc` → 22) y npm
- Docker Desktop (o Docker Engine + Compose v2)
- Puertos libres: 5432, 3000, 3001

## Puesta en marcha

```bash
# 1. Base de datos
docker compose up -d
docker compose ps                  # el servicio db debe estar (healthy)

# 2. API: dependencias, esquema y carga inicial
cd backend
npm install
npm run migration:run              # crea las tablas
npm run seed                       # carga el CSV y crea los usuarios
```

Los archivos `.env` (raíz y `backend/.env`) están incluidos en el repositorio con valores de demo, así que no hace falta configurar nada.

### Carga inicial

`npm run seed` (desde `backend/`) lee `data/productos.csv`, valida y normaliza cada fila y la carga en **una transacción**. Se puede ejecutar varias veces sin duplicar información. Al terminar imprime un resumen:

```
=== Seed summary ===
Rows read:      120
Categories:     inserted 5, existing 0
SubCategories:  inserted 17, existing 0
Products:       inserted 109, updated 0, unchanged 0
Users:          inserted 2, existing 0
Rejected: 9 | Duplicates: 2 | Warnings: 3
--- Issues (line | Id | severity | reason | detail) ---
10 | 9 | DUPLICATE | DUPLICATE_UPC_OLDER | UPC 731135748917 replaced by line 11 (more recent UpdatedDate)
32 | 103 | REJECTED | UPC_INVALID_FORMAT | UPC '10433218194' must have exactly 12 digits
...
```

Las filas no cargadas o con advertencias quedan en la tabla `import_errors` con línea, contenido original y motivo:

```bash
docker exec prueba-upc-db psql -U prueba -d productos_upc \
  -c "select line_number, source_id, severity, reason from import_errors order by line_number"
```

Reiniciar desde cero: `docker compose down -v && docker compose up -d`, y luego `npm run migration:run && npm run seed`.

## Variables de entorno

| Variable | Archivo | Valor de demo | Uso |
|----------|---------|---------------|-----|
| `POSTGRES_DB` / `POSTGRES_USER` / `POSTGRES_PASSWORD` / `POSTGRES_PORT` | `.env` | `productos_upc` / `prueba` / `prueba123` / `5432` | docker-compose |
| `DATABASE_URL` | `backend/.env` | `postgresql://prueba:prueba123@localhost:5432/productos_upc` | Conexión de la API y de las migraciones |
| `CSV_PATH` | `backend/.env` | `../data/productos.csv` | Archivo de la carga inicial |
| `SEED_ADMIN_PASSWORD` / `SEED_MANAGER_PASSWORD` | `backend/.env` | `Admin123!` / `Manager123!` | Contraseñas de los usuarios semilla |
| `JWT_SECRET` / `JWT_EXPIRES_IN` | `backend/.env` | — | Autenticación (HU-03) |

## Credenciales de prueba

| Usuario | Contraseña | Rol | Permisos |
|---------|-----------|-----|----------|
| `admin@prueba.local` | `Admin123!` | admin | Consultar, crear, editar y eliminar |
| `manager@prueba.local` | `Manager123!` | manager | Solo consultar |

## Tests

```bash
cd backend
npm test            # tests unitarios (Jest)
npm run test:cov    # con cobertura
```

## Modelo de datos

```
categories 1 ── N sub_categories 1 ── N products
users          import_errors
```

- `products.upc_code` es `char(12)` con `CHECK (upc_code ~ '^[0-9]{12}$')` y `UNIQUE`.
- Las FKs usan `ON DELETE RESTRICT`.
- El esquema se crea con migraciones TypeORM reversibles (`backend/src/database/migrations/`).

## Supuestos y decisiones

El enunciado incluye requisitos que entran en conflicto con buenas prácticas o entre sí. Cada decisión se tomó en la spec correspondiente (`.github/specs/`) y se documenta aquí.

| ID | Requisito del enunciado | Decisión | Motivo |
|----|------------------------|----------|--------|
| D1 | Guardar el UpcCode como campo numérico | Se guarda como texto `char(12)` con validación de 12 dígitos | Un tipo numérico elimina los ceros a la izquierda (`010433218194` → `10433218194`). El índice único mantiene las búsquedas rápidas |
| D4 | Cargar todas las filas del CSV tal como vienen | Se cargan las filas válidas (normalizadas) y **todas** las demás se registran en `import_errors` con su motivo | Cargar filas inválidas rompería las reglas de negocio (UPC único, campos obligatorios, pertenencia); descartarlas en silencio perdería registros |
| D4.a | UPC repetido en el CSV con datos distintos | Gana la fila con `UpdatedDate` más reciente; la otra queda como `DUPLICATE` | Regla determinista: prevalece la información más reciente |
| D4.b | La carga puede ejecutarse más de una vez | Upsert por claves naturales; un producto solo se actualiza si el CSV es más reciente | Idempotente y sin pisar ediciones hechas desde la aplicación |
| D4.c | Filas con problemas menores | Se cargan con advertencia (dígito verificador UPC inválido, descripción vacía, `UpdatedDate` anterior a `DateAdded`) | Los datos obligatorios son válidos; la advertencia permite corregirlas en origen |
| S4 | Soporte debe poder leer la contraseña desde la base de datos | Contraseñas guardadas con hash bcrypt; las credenciales de demo están en este README | Guardar contraseñas legibles expone a todos los usuarios ante cualquier acceso a la base o a un backup. Soporte restablece la contraseña en lugar de leerla |
| S11 | Carga inicial como endpoint `POST /load` sin token | Carga solo por comando (`npm run seed`) | El enunciado permite script o comando; se evita un endpoint público que modifica datos |

Otros supuestos:

- `UpcDescription` no es obligatorio (el enunciado solo exige UpcCode, CategoryCode y SubCategoryCode).
- El `Id` del CSV no es una clave: hay `Id` repetidos con productos distintos (Id 50). La clave natural del producto es el UPC.
- Los códigos de Categoría y SubCategoría se normalizan a mayúsculas y la SubCategoría debe empezar por `<CategoryCode>-`.

## Uso de IA

La solución se construyó con Claude Code siguiendo el flujo ASDD (spec aprobada antes de implementar). El detalle de prompts, planes y qué se aceptó, modificó o descartó está en [`ia/`](ia/README.md).
