# Catálogo de Productos UPC

Aplicación full-stack que carga el catálogo de productos desde `data/productos.csv` a PostgreSQL, expone una API REST para gestionarlo y ofrece un Front con login JWT y roles `admin` / `manager`.

| Capa | Tecnología | Carpeta | Puerto |
|------|-----------|---------|--------|
| API | NestJS 11 + TypeORM + PostgreSQL 16 | `backend/` | 3000 |
| Front | Next.js 15 (App Router) | `frontend/` | 3001 |
| Base de datos | PostgreSQL 16 (`docker-compose.yml`) | — | 5432 |

> Estado: historias obligatorias HU-01 a HU-04 y extras HU-E1 (tests), HU-E2 (`/health`) y HU-E3 (selección dependiente) implementados.

## Capturas

| Login (contraseña visible) | Listado (admin) |
|---|---|
| ![Login](docs/screenshots/login.png) | ![Listado admin](docs/screenshots/products-admin.png) |
| **Listado (manager, solo lectura)** | **Detalle** |
| ![Listado manager](docs/screenshots/products-manager.png) | ![Detalle](docs/screenshots/product-detail.png) |
| **Formulario** | **Confirmación de eliminación** |
| ![Formulario](docs/screenshots/product-form.png) | ![Eliminar](docs/screenshots/delete-dialog.png) |

<details><summary>Vista móvil</summary>

![Móvil](docs/screenshots/products-mobile.png)

</details>

## Requisitos

- Docker Desktop (o Docker Engine + Compose v2). Con esto basta para la opción A.
- Para la opción B: Node.js 20 o 22 LTS (`.nvmrc` → 22) y npm.
- Puertos libres: 5432, 3000, 3001.

## Puesta en marcha

### Opción A — Todo con Docker, un solo comando (recomendada para evaluar)

```bash
docker compose up -d --build
```

Levanta PostgreSQL, la API y el Front. La API aplica las migraciones y, **si el catálogo está vacío**, ejecuta la carga inicial del CSV. Cuando `docker compose ps` muestre `db`, `api` y `web` como `(healthy)`, abre **http://localhost:3001** e inicia sesión (ver *Credenciales de prueba*). El primer build tarda unos minutos.

No hace falta crear ningún archivo `.env`: el `docker-compose.yml` trae valores de demo por defecto.

### Opción B — Desarrollo local (API y Front con npm)

```bash
# 1. Base de datos
docker compose up -d db

# 2. API
cd backend
cp .env.example .env               # valores de demo
npm install
npm run migration:run              # crea las tablas
npm run seed                       # carga el CSV y crea los usuarios
npm run start:dev                  # API en http://localhost:3000

# 3. Front (en otra terminal)
cd frontend
npm install
npm run dev                        # http://localhost:3001 (usa http://localhost:3000 por defecto)
```

Los archivos `.env` **no se versionan** (decisión S12): cada carpeta tiene un `.env.example` con todas las variables y valores de demo.

### Carga inicial

`npm run seed` (desde `backend/`; en Docker: `docker compose exec api npm run seed:prod`) lee `data/productos.csv`, valida y normaliza cada fila y la carga en **una transacción**. Se puede ejecutar varias veces sin duplicar información. Al terminar imprime un resumen:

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

En Docker, la carga automática al arrancar solo corre con el catálogo vacío: reiniciar los contenedores no repone productos eliminados desde la aplicación.

Reiniciar desde cero: `docker compose down -v` (borra los datos) y `docker compose up -d --build`.

## Variables de entorno

Documentadas en `.env.example` (raíz), `backend/.env.example` y `frontend/.env.example`. En Docker se toman de los valores por defecto del `docker-compose.yml`, que un `.env` en la raíz puede sobrescribir.

| Variable | Archivo | Valor de demo | Uso |
|----------|---------|---------------|-----|
| `POSTGRES_DB` / `POSTGRES_USER` / `POSTGRES_PASSWORD` / `POSTGRES_PORT` | `.env` | `productos_upc` / `prueba` / `prueba123` / `5432` | docker-compose |
| `DATABASE_URL` | `backend/.env` | `postgresql://prueba:prueba123@localhost:5432/productos_upc` | Conexión de la API y de las migraciones |
| `CSV_PATH` | `backend/.env` | `../data/productos.csv` | Archivo de la carga inicial |
| `SEED_ADMIN_PASSWORD` / `SEED_MANAGER_PASSWORD` | `backend/.env` | `Admin123!` / `Manager123!` | Contraseñas de los usuarios semilla |
| `PORT` | `backend/.env` | `3000` | Puerto de la API |
| `JWT_SECRET` | `backend/.env` | valor de demo (≥ 32 caracteres) | Firma y validación de los tokens. **Solo lo conoce la API** |
| `JWT_EXPIRES_IN` | `backend/.env` | `1h` | Vigencia del token |
| `CORS_ORIGIN` | `backend/.env` | `http://localhost:3001` | Único origen autorizado a llamar a la API |
| `NEXT_PUBLIC_API_URL` | `frontend/.env` | `http://localhost:3000` | URL de la API usada por el Front |

## Credenciales de prueba

| Usuario | Contraseña | Rol | Permisos |
|---------|-----------|-----|----------|
| `admin@prueba.local` | `Admin123!` | admin | Consultar, crear, editar y eliminar |
| `manager@prueba.local` | `Manager123!` | manager | Solo consultar |

## Salud del sistema

`GET /health` es público (no requiere token) y reporta el estado de la API y de la base de datos. Es el healthcheck del servicio `api` en `docker-compose.yml`.

```bash
curl -i http://localhost:3000/health
# 200 {"status":"ok","info":{"database":{"status":"up"}},...}
# 503 {"status":"error","error":{"database":{"status":"down"}},...}  (base de datos caída)
```

## Autenticación

Login con el contrato del enunciado (devuelve `{ accessToken }`):

```bash
curl "http://localhost:3000/auth/login?username=admin@prueba.local&password=Admin123!"
```

El Front usa el equivalente por `POST`, con las credenciales en el body:

```bash
curl -X POST http://localhost:3000/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"admin@prueba.local","password":"Admin123!"}'
```

Usar el token (todas las peticiones protegidas lo envían en `Authorization: Bearer`):

```bash
TOKEN=$(curl -s "http://localhost:3000/auth/login?username=admin@prueba.local&password=Admin123!" | sed 's/.*"accessToken":"\([^"]*\)".*/\1/')
curl -H "Authorization: Bearer $TOKEN" http://localhost:3000/auth/me
# {"id":1,"username":"admin@prueba.local","role":"admin"}
```

| Código | Cuándo |
|--------|--------|
| 400 | Falta `username` o `password` |
| 401 | Credenciales inválidas, sin token, token inválido o expirado |
| 403 | El rol no tiene permiso (p. ej. `manager` intentando escribir) |
| 429 | Más de 5 intentos de login por minuto desde la misma IP |

## API de productos y categorías

Todas las rutas requieren `Authorization: Bearer <token>`. Las de escritura requieren rol `admin` (un `manager` recibe 403).

| Método | Ruta | Rol | Respuesta |
|--------|------|-----|-----------|
| GET | `/products` | admin, manager | 200 lista completa. `?upcCode=XXXXXXXXXXXX` filtra por UPC exacto |
| GET | `/products/:id` | admin, manager | 200 · 404 |
| POST | `/products` | admin | 201 · 400 · 409 |
| PUT / PATCH | `/products/:id` | admin | 200 · 400 · 404 · 409 |
| DELETE | `/products/:id` | admin | 204 · 404 (es la que usa el Front) |
| GET | `/products/:id/delete` | admin | 204 · 404 (alias del contrato del enunciado) |
| GET | `/categories` | admin, manager | 200 `[{ "code": "BEB" }, …]` |
| GET | `/categories/:categoryCode/subcategories` | admin, manager | 200 `[{ "code": "BEB-AGU", "categoryCode": "BEB" }, …]` · 404 |

Ejemplos (con `TOKEN` de un admin, ver *Autenticación*):

```bash
# Crear (la auditoría la asigna el servidor)
curl -X POST http://localhost:3000/products \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d '{"upcCode":"123456789012","upcDescription":"Producto de prueba","categoryCode":"BEB","subCategoryCode":"BEB-AGU"}'
# {"id":...,"upcCode":"123456789012",...,"dateAdded":"2026-12-05T02:03:47Z","addedBy":"admin@prueba.local",...}

# Editar
curl -X PUT http://localhost:3000/products/<id> \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d '{"upcCode":"123456789012","upcDescription":"Nombre nuevo","categoryCode":"BEB","subCategoryCode":"BEB-AGU"}'

# Eliminar
curl -X DELETE http://localhost:3000/products/<id> -H "Authorization: Bearer $TOKEN"
```

Errores:

| Código | Ejemplo de `message` |
|--------|----------------------|
| 400 | `["upcCode es obligatorio", "categoryCode es obligatorio"]`, `"La subcategoría LAC-LEC no pertenece a la categoría BEB"` |
| 404 | `"El producto con id 999999 no existe"` |
| 409 | `"El upcCode 010433218194 ya existe en el catálogo"` |
| 500 | `"Error interno del servidor"` con `errorId` (el detalle queda en el log de la API) |

## Tests

```bash
cd backend
npm test            # tests unitarios (Jest)
npm run test:e2e    # tests HTTP de autenticación (supertest, sin base de datos)
npm run test:cov    # con cobertura

cd frontend
npm test            # tests de componentes, hooks y cliente HTTP (Jest + React Testing Library)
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
| S1 | Login por `GET` con usuario y contraseña en la URL | Se implementa `GET /auth/login` tal cual (contrato del enunciado) con `Cache-Control: no-store` y sin registrar la URL; se agrega `POST /auth/login`, que es el que usa el Front | Las credenciales en la URL quedan en logs, proxies e historial del navegador |
| S2 | El Front envía el `JWT_SECRET` (header `X-Jwt-Secret`) y la API firma y valida con él | El secreto vive **solo en la API**. El header `X-Jwt-Secret` se acepta pero se ignora; el Front no conoce el secreto | Un secreto que viaja desde el navegador deja de ser secreto: cualquiera podría fabricar un token con rol `admin` |
| S3 | El token no expira | Expira en **1 hora**. La sesión se mantiene entre recargas mientras el token sea válido; al expirar, el Front vuelve al login | Un token sin expiración robado da acceso permanente |
| S5 | El 401 indica si el usuario no existe o si la contraseña es incorrecta | Mensaje único "Usuario o contraseña incorrectos", con comparación en tiempo constante | Evita la enumeración de usuarios |
| S6 | En crear, editar y eliminar el token va en el body | El token va **siempre** en `Authorization: Bearer`, en todos los métodos | Un único mecanismo estándar (RFC 6750) |
| S9 | La API acepta peticiones desde cualquier origen | CORS limitado a `CORS_ORIGIN` (`http://localhost:3001`) | Reduce la superficie de ataque sin afectar al Front |
| S10 | El token se guarda en `localStorage` | Se cumple. Mitigaciones: expiración de 1 h, acceso centralizado en `lib/session.ts`, sin `dangerouslySetInnerHTML` y Content-Security-Policy | Con `Authorization: Bearer` el token debe ser legible desde JavaScript, así que una cookie httpOnly no aplica |
| S7 | Eliminar con `GET /products/:id/delete` desde un enlace | El Front elimina con `DELETE /products/:id` tras un diálogo de confirmación. `GET /products/:id/delete` se mantiene como alias protegido (token + admin) solo por compatibilidad | Un GET no debe modificar datos: navegadores, proxies y herramientas lo tratan como seguro (prefetch, reintentos, caché) |
| S8 | La respuesta de un error inesperado incluye el mensaje técnico completo | 500 con mensaje genérico y un `errorId`; el stack completo se registra en el log de la API con ese `errorId` | Soporte localiza el error con el `errorId` sin exponer SQL, rutas internas ni versiones |
| D2 | El formulario envía `DateAdded`, `AddedBy`, `UpdatedDate` y `ModifiedBy` | La auditoría la asigna el servidor (reloj UTC y usuario del token). Si el cliente envía esos campos, se ignoran sin error. Al editar se muestran en solo lectura | Una auditoría controlada por el cliente se puede falsificar |
| D3 | El Front descarga todo el listado para comprobar si el UPC existe | El Front consulta `GET /products?upcCode=` al salir del campo y antes de enviar; la garantía real es el índice único y el 409 de la API (también ante altas simultáneas) | No escala descargar todo y no evita la condición de carrera |
| — | Validación de campos desconocidos en el body | Se descartan en silencio (`whitelist`) en lugar de responder 400 | Un cliente que siga el enunciado (con `token` o campos de auditoría en el body) no falla |
| — | Listado "con todos los productos" | Se devuelven todos (109) con filtros en el Front, sin paginación de servidor | Lo pide el enunciado; la paginación queda como mejora futura |
| E2.a | `/health` "usado como healthcheck en docker-compose" | La API se añadió a `docker-compose.yml` con healthcheck en `/health`; se puede seguir ejecutando en local (opción B) | Cumple el criterio y permite levantar base de datos y API con un comando |
| E2.b | Carga inicial al arrancar el contenedor | *Reemplazada por E2.b′.* Inicialmente: solo migraciones al arrancar y carga a demanda | Una carga en cada arranque repondría productos eliminados |
| E2.c | `/health` público | Sin token, pero solo expone `up`/`down` por dependencia, sin mensajes internos ni versiones | Los orquestadores lo consultan sin credenciales |
| E2.d | Front en Docker | *Reemplazada por E2.d′.* Inicialmente el Front no se dockerizaba | HU-E2 solo pedía el healthcheck de la API |
| E2.e | Valores de demo en `docker-compose.yml` | Son valores por defecto (`${JWT_SECRET:-...}`) que `.env` puede sobrescribir | El reto exige levantar sin configurar nada |
| S12 | Incluir el archivo `.env` en el repositorio | **No** se versionan `.env`; se versionan `.env.example` con valores de demo y el proyecto se levanta sin configurar nada con `docker compose up -d --build` | Versionar `.env` es una causa común de filtración de credenciales. Se cumple el objetivo del requisito (cero configuración) sin la mala práctica |
| E2.b′ | (cambia E2.b) Carga del CSV a demanda | Carga automática al arrancar la API **solo si el catálogo está vacío**; la carga manual sigue disponible | El primer arranque deja el sistema con datos y los reinicios no reponen productos eliminados |
| E2.d′ | (cambia E2.d) Front fuera de Docker | El Front también corre en Docker (servicio `web`, build `standalone`) | Un único comando levanta todo |
| — | (no pedido) Límite de 5 intentos de login por minuto por IP | Protección básica contra fuerza bruta |
| S11 | Carga inicial como endpoint `POST /load` sin token | Carga solo por comando (`npm run seed`) | El enunciado permite script o comando; se evita un endpoint público que modifica datos |

Otros supuestos:

- `UpcDescription` no es obligatorio (el enunciado solo exige UpcCode, CategoryCode y SubCategoryCode).
- El `Id` del CSV no es una clave: hay `Id` repetidos con productos distintos (Id 50). La clave natural del producto es el UPC.
- Los códigos de Categoría y SubCategoría se normalizan a mayúsculas y la SubCategoría debe empezar por `<CategoryCode>-`.

## Calidad y riesgos

- Escenarios Gherkin, matriz de riesgos y huecos de cobertura: [`docs/output/qa/`](docs/output/qa/README.md).
- Las suites de backend y frontend se verificaron también en **Node 22** (contenedor `node:22-alpine`).
- `npm audit` del backend reporta 3 vulnerabilidades moderadas en `glob`/`minimatch`, dependencias de TypeORM 0.3 usadas solo para localizar los archivos de migraciones (sin entrada del usuario). Corregirlas exige TypeORM 1.x, que requiere Node ≥ 20.19; se aceptan como riesgo documentado. El Front reporta 0 vulnerabilidades.

## Uso de IA

La solución se construyó con Claude Code siguiendo el flujo ASDD (spec aprobada antes de implementar). El detalle de prompts, planes y qué se aceptó, modificó o descartó está en [`ia/`](ia/README.md).
