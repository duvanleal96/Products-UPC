---
id: SPEC-003
status: IMPLEMENTED
feature: gestion-productos
created: 2026-12-04
updated: 2026-12-04
author: spec-generator
version: "1.0"
related-specs: [SPEC-001, SPEC-002]
source: .github/requirements/hu-02-crud-productos.md, .github/requirements/hu-04-consulta-manager.md, .github/requirements/hu-extras.md (HU-E3)
---

# Spec: Gestión de productos — CRUD, vista manager y selección dependiente (HU-02, HU-04, HU-E3)

> **Estado:** `DRAFT` → aprobar con `status: APPROVED` antes de iniciar implementación.
> **Ciclo de vida:** DRAFT → APPROVED → IN_PROGRESS → IMPLEMENTED → DEPRECATED
> **Stack:** NestJS 11 + TypeORM + PostgreSQL 16 (API :3000) · Next.js 15 App Router (Front :3001) · Jest

---

## 1. REQUERIMIENTOS

### Descripción
Agrega los endpoints REST de Productos (listar, detalle, crear, editar, eliminar) y los de consulta de Categorías y SubCategorías, protegidos por la autenticación y los roles de SPEC-002. En el Front agrega las pantallas de listado, detalle, formulario de creación y edición, y la confirmación de eliminación. El `admin` opera todo; el `manager` solo consulta y no ve acciones de escritura. Las tres historias se unen en una spec porque comparten endpoints y pantallas.

### Requerimiento de Negocio
- **HU-02:** **Como** administrador del catálogo, **quiero** consultar, registrar, editar y eliminar productos desde una pantalla, **para** mantener el catálogo actualizado y confiable.
- **HU-04:** **Como** manager, **quiero** ver los productos del catálogo, **para** revisar la información sin riesgo de modificarla por error.
- **HU-E3:** **Como** administrador del catálogo, **quiero** que al elegir una Categoría solo se muestren sus SubCategorías, **para** evitar errores de clasificación.

### Historias de Usuario

#### HU-02: Gestión de productos (CRUD)

```
Como:        Administrador (rol admin)
Quiero:      consultar, registrar, editar y eliminar Productos desde una pantalla
Para:        mantener el catálogo actualizado y confiable

Prioridad:   Must
Estimación:  L
Dependencias: SPEC-001 (modelo y datos), SPEC-002 (autenticación y roles)
Capa:        Ambas
```

#### HU-04: Consulta de productos (rol manager)

```
Como:        Manager (rol manager)
Quiero:      ver el listado y el detalle de los Productos
Para:        revisar el catálogo sin riesgo de modificarlo

Prioridad:   Must
Estimación:  S
Dependencias: HU-02
Capa:        Ambas
```

#### HU-E3: Selección dependiente Categoría → SubCategoría

```
Como:        Administrador
Quiero:      que al elegir una Categoría solo se listen sus SubCategorías
Para:        evitar errores de clasificación

Prioridad:   Extra
Estimación:  XS
Dependencias: HU-02
Capa:        Frontend (+ endpoint de SubCategorías)
```

#### Criterios de Aceptación

**Happy Path**
```gherkin
CRITERIO-2.1: Listado completo
  Dado que:  inicié sesión (admin o manager)
  Cuando:    abro /products
  Entonces:  veo una tabla con los 109 Productos con UpcDescription, UpcCode, Categoría, SubCategoría,
             fecha de alta y fecha de modificación
  Y:         puedo filtrar por texto (UPC o descripción) y por Categoría en el propio Front

CRITERIO-2.2: Detalle
  Dado que:  existe el Producto con id N
  Cuando:    abro /products/N (o GET /products/N)
  Entonces:  veo toda su información, incluida la auditoría (alta, modificación, creado por, modificado por)

CRITERIO-2.3: Crear
  Dado que:  soy admin y completo UPC, Categoría y SubCategoría válidos
  Cuando:    guardo el formulario
  Entonces:  la API responde 201 con el Producto creado
  Y:         dateAdded y updatedDate son la fecha y hora actual en UTC, addedBy y modifiedBy son mi usuario
  Y:         veo una confirmación y el listado actualizado

CRITERIO-2.4: Editar
  Dado que:  soy admin y modifico un Producto existente
  Cuando:    guardo el formulario
  Entonces:  la API responde 200, updatedDate pasa a ser la fecha y hora actual y modifiedBy mi usuario
  Y:         dateAdded y addedBy no cambian
  Y:         veo una confirmación y el listado actualizado

CRITERIO-2.5: Eliminar con confirmación
  Dado que:  soy admin y pulso "Eliminar" en un Producto
  Cuando:    confirmo en el diálogo
  Entonces:  la API responde 204 y el Producto desaparece del listado
  Y:         si cancelo, no se elimina nada

CRITERIO-2.6: Listas de Categoría y SubCategoría
  Dado que:  abro el formulario
  Cuando:    despliego Categoría
  Entonces:  veo las Categorías existentes (GET /categories)
  Y:         al elegir una, SubCategoría muestra solo las suyas (GET /categories/:categoryCode/subcategories)
  Y:         al cambiar de Categoría se recargan las SubCategorías y se limpia la selección anterior (HU-E3)

CRITERIO-4.1: Manager consulta
  Dado que:  inicié sesión como manager
  Cuando:    abro el listado y el detalle
  Entonces:  veo la misma información que el admin
  Y:         no veo los botones de crear, editar ni eliminar
  Y:         si abro /products/new o /products/N/edit directamente, veo "No tiene permisos"
```

**Error Path**
```gherkin
CRITERIO-2.7: Producto inexistente
  Dado que:  no existe un Producto con id 999999
  Cuando:    lo consulto, edito o elimino
  Entonces:  recibo 404 "El producto con id 999999 no existe" y el Front muestra ese mensaje

CRITERIO-2.8: Campos obligatorios
  Dado que:  envío el formulario sin upcCode, categoryCode o subCategoryCode
  Cuando:    intento guardar
  Entonces:  el Front no envía la petición y marca cada campo faltante
  Y:         si la petición llega a la API, responde 400 con un mensaje por campo ("upcCode es obligatorio", …)

CRITERIO-2.9: Formato del UPC
  Dado que:  el UPC no tiene exactamente 12 dígitos
  Cuando:    intento guardar
  Entonces:  el Front y la API (400) indican "upcCode debe tener exactamente 12 dígitos"

CRITERIO-2.10: UPC duplicado
  Dado que:  el UPC ya pertenece a otro Producto
  Cuando:    intento crear o editar con ese UPC
  Entonces:  el Front avisa "El UPC ya existe" antes de enviar (verificación con la API)
  Y:         si la petición llega igualmente, la API responde 409 "El upcCode XXXXXXXXXXXX ya existe en el catálogo"

CRITERIO-2.11: SubCategoría que no pertenece a la Categoría
  Dado que:  envío categoryCode BEB y subCategoryCode LAC-LEC (o códigos inexistentes)
  Cuando:    la API procesa la petición
  Entonces:  responde 400 "La subcategoría LAC-LEC no pertenece a la categoría BEB"

CRITERIO-4.2: Manager intenta escribir en la API
  Dado que:  tengo un token de manager
  Cuando:    envío POST /products, PUT /products/N, DELETE /products/N o GET /products/N/delete
  Entonces:  recibo 403 "No tiene permisos para esta operación"

CRITERIO-2.12: Error inesperado
  Dado que:  ocurre un error no controlado (p. ej. la base de datos se cae)
  Cuando:    la API responde
  Entonces:  devuelve 500 con { statusCode, message: "Error interno del servidor", errorId }
  Y:         el detalle técnico completo (stack, SQL) queda en el log del servidor asociado a errorId
  Y:         el Front muestra el mensaje y el errorId para reportarlo a soporte
```

**Edge Case**
```gherkin
CRITERIO-2.13: UPC con ceros a la izquierda
  Dado que:  creo un Producto con UPC 000000000017
  Cuando:    lo consulto
  Entonces:  el UPC se devuelve y se muestra como "000000000017"

CRITERIO-2.14: Normalización
  Dado que:  envío " 123456789012 " y categoryCode "beb"
  Cuando:    la API procesa la petición
  Entonces:  guarda "123456789012" y "BEB"

CRITERIO-2.15: Editar sin cambiar el UPC
  Dado que:  edito un Producto y mantengo su propio UPC
  Cuando:    guardo
  Entonces:  no se considera duplicado (200)

CRITERIO-2.16: Campos de auditoría o token enviados por el cliente
  Dado que:  el cliente envía dateAdded, addedBy, updatedDate, modifiedBy o token en el body
  Cuando:    la API procesa la petición
  Entonces:  esos campos se ignoran (no producen error) y la auditoría la asigna el servidor

CRITERIO-2.17: Id con formato inválido
  Dado que:  pido /products/abc
  Cuando:    la API procesa la petición
  Entonces:  responde 400 indicando que el id debe ser numérico

CRITERIO-2.18: Categoría inexistente en subcategorías
  Dado que:  pido GET /categories/XXX/subcategories
  Cuando:    la Categoría no existe
  Entonces:  recibo 404 "La categoría XXX no existe"
```

#### Trazabilidad con el PDF
| Criterio PDF | CRITERIO spec | Cubierto por |
|--------------|---------------|--------------|
| HU-02 #1 | CRITERIO-2.1 | `GET /products` · `ProductTable` |
| HU-02 #2 | CRITERIO-2.2 | `GET /products/:id` · `/products/[id]` |
| HU-02 #3 | CRITERIO-2.7 | `NotFoundException` · test e2e |
| HU-02 #4 | CRITERIO-2.8, 2.9 | DTO class-validator + esquema zod |
| HU-02 #5 | CRITERIO-2.10 | `GET /products?upcCode=` + 409 · **decisión D3** |
| HU-02 #6 | CRITERIO-2.6 | Endpoints de catálogo + selects dependientes |
| HU-02 #7 | CRITERIO-2.3, 2.4, 2.16 | Auditoría asignada por el servidor · **decisión D2** |
| HU-02 #8 | CRITERIO-2.5 | `ConfirmDialog` + `DELETE /products/:id` · **decisión S7** |
| HU-02 #9 | CRITERIO-2.16 | Token en `Authorization: Bearer` · **decisión S6** (SPEC-002) |
| HU-02 #10 | CRITERIO-2.12 | `AllExceptionsFilter` · **decisión S8** |
| HU-04 #1, #2 | CRITERIO-4.1 | Mismas pantallas con rol manager |
| HU-04 #3 | CRITERIO-4.1 | `useAuth().isAdmin` oculta acciones |
| HU-04 #4 | CRITERIO-4.2 | `@Roles(Role.Admin)` + `RolesGuard` |
| HU-E3 | CRITERIO-2.6 | `ProductForm` con selects dependientes |
| DoD: fechas UTC ISO 8601 | CRITERIO-2.2, 2.3 | `toIsoUtc()` en el response DTO |

### Reglas de Negocio
1. `upcCode`, `categoryCode` y `subCategoryCode` son obligatorios al crear y al editar; `upcDescription` es opcional (máx. 255).
2. `upcCode`: tras `trim`, exactamente 12 dígitos; se guarda y devuelve como texto.
3. `upcCode` es único en todo el catálogo (409 si pertenece a otro Producto).
4. La SubCategoría debe existir y pertenecer a la Categoría indicada (400 en caso contrario). Los códigos se normalizan a mayúsculas.
5. Solo `admin` crea, edita y elimina; `admin` y `manager` consultan.
6. La auditoría la asigna el servidor: alta → `dateAdded = updatedDate = ahora (UTC)`, `addedBy = modifiedBy = username del JWT`; edición → `updatedDate = ahora`, `modifiedBy = username del JWT`.
7. Fechas en la API con formato exacto `YYYY-MM-DDTHH:mm:ssZ`.

---

## 2. DISEÑO

### Modelos de Datos (PostgreSQL + TypeORM)

#### Tablas afectadas
| Entidad | Tabla | Cambios | Descripción |
|---------|-------|---------|-------------|
| `Product` | `products` | sin cambios | Modelo de SPEC-001 |
| `Category`, `SubCategory` | `categories`, `sub_categories` | sin cambios | Solo lectura |

Sin migraciones nuevas. El índice UNIQUE de `upc_code` resuelve la búsqueda por UPC; si dos altas concurrentes chocan, el error `23505` de PostgreSQL se traduce a 409.

### API Endpoints (rutas exactas del reto, sin prefijo)

Todas requieren `Authorization: Bearer <token>`.

#### Representación de un Producto (`ProductResponseDto`)
```json
{
  "id": 102,
  "upcCode": "010433218194",
  "upcDescription": "Agua Mineral 1.5L",
  "categoryCode": "BEB",
  "subCategoryCode": "BEB-AGU",
  "dateAdded": "2026-03-10T15:20:00Z",
  "updatedDate": "2026-04-02T18:45:00Z",
  "addedBy": "mrivera",
  "modifiedBy": "mrivera"
}
```

#### GET /products
- **Descripción**: lista todos los Productos ordenados por `id`. Con `?upcCode=XXXXXXXXXXXX` filtra por UPC exacto (para la verificación de duplicados del Front).
- **Rol**: admin, manager
- **Response 200**: `ProductResponseDto[]` (con `?upcCode` → arreglo de 0 o 1 elemento)
- **Errores**: 400 (`upcCode` del query con formato inválido), 401

#### GET /products/:id
- **Rol**: admin, manager
- **Response 200**: `ProductResponseDto`
- **Errores**: 400 (id no numérico), 401, 404

#### POST /products
- **Rol**: admin
- **Request**:
  ```json
  { "upcCode": "123456789012", "upcDescription": "Producto nuevo", "categoryCode": "BEB", "subCategoryCode": "BEB-AGU" }
  ```
- **Response 201**: `ProductResponseDto`
- **Errores**: 400 (campos obligatorios, formato, SubCategoría ∉ Categoría), 401, 403, 409

#### PUT /products/:id
- **Rol**: admin — reemplazo completo, mismas validaciones que POST (los tres campos obligatorios también al editar)
- **Response 200**: `ProductResponseDto`
- **Errores**: 400, 401, 403, 404, 409

#### PATCH /products/:id
- **Rol**: admin — mismo handler que PUT (el enunciado acepta PUT o PATCH y exige los tres campos al editar)

#### DELETE /products/:id
- **Rol**: admin — usado por el Front
- **Response 204**
- **Errores**: 400, 401, 403, 404

#### GET /products/:id/delete
- **Rol**: admin — alias del contrato del enunciado (decisión S7); mismo comportamiento que DELETE (204)

#### GET /categories
- **Rol**: admin, manager
- **Response 200**: `[{ "code": "BEB" }, { "code": "LAC" }, …]` ordenadas por `code`

#### GET /categories/:categoryCode/subcategories
- **Rol**: admin, manager — `categoryCode` sin distinguir mayúsculas
- **Response 200**: `[{ "code": "BEB-AGU", "categoryCode": "BEB" }, …]` ordenadas por `code`
- **Errores**: 401, 404 (Categoría inexistente)

#### Errores inesperados (todas las rutas)
- **Response 500**: `{ "statusCode": 500, "message": "Error interno del servidor", "errorId": "<uuid>" }` (decisión S8)

### Componentes backend

| Elemento | Archivo | Responsabilidad |
|----------|---------|-----------------|
| `CreateProductDto` | `products/dto/create-product.dto.ts` | class-validator + `@Transform` (trim, mayúsculas) con mensajes en español |
| `UpdateProductDto` | `products/dto/update-product.dto.ts` | Igual que el de creación (reemplazo completo) |
| `ProductQueryDto` | `products/dto/product-query.dto.ts` | `upcCode` opcional (12 dígitos) |
| `ProductResponseDto` | `products/dto/product-response.dto.ts` | `from(product)` con fechas vía `toIsoUtc` |
| `ProductsService` | `products/products.service.ts` | `findAll(upcCode?)`, `findOne`, `create`, `update`, `remove`; reglas 1–6; traduce `23505` a 409 |
| `ProductsController` | `products/products.controller.ts` | Rutas de arriba; `@Roles(Role.Admin)` en escritura; `ParseIntPipe` en `:id` |
| `CatalogService` | `catalog/catalog.service.ts` | `findCategories`, `findSubCategories(categoryCode)`, `findSubCategoryInCategory(categoryCode, subCategoryCode)` |
| `CategoriesController` | `catalog/categories.controller.ts` | `GET /categories`, `GET /categories/:categoryCode/subcategories` |
| `AllExceptionsFilter` | `common/filters/all-exceptions.filter.ts` | `HttpException` → respuesta normal de Nest; cualquier otro error → 500 genérico + `errorId` (UUID), registrando el stack con `Logger` |
| `toIsoUtc` | `common/utils/iso-date.ts` | `Date` → `YYYY-MM-DDTHH:mm:ssZ` |
| `main.ts` | — | Registrar `AllExceptionsFilter`; `ValidationPipe` con `forbidNonWhitelisted: false` (decisión D2/S6) |

### Diseño Frontend (Next.js App Router)

#### Rutas / páginas
| Ruta | Archivo | Roles | Descripción |
|------|---------|-------|-------------|
| `/products` | `app/products/page.tsx` | admin, manager | Listado con filtros; botón "Nuevo producto" y acciones solo para admin |
| `/products/new` | `app/products/new/page.tsx` | admin | Formulario de alta |
| `/products/[id]` | `app/products/[id]/page.tsx` | admin, manager | Detalle completo; "Editar" y "Eliminar" solo para admin |
| `/products/[id]/edit` | `app/products/[id]/edit/page.tsx` | admin | Formulario de edición precargado |

#### Componentes
| Componente | Archivo | Props | Descripción |
|------------|---------|-------|-------------|
| `ProductTable` | `components/ProductTable.tsx` | `items, canEdit, onDelete` | Tabla con UPC, descripción, Categoría, SubCategoría, alta y modificación; enlace al detalle; acciones si `canEdit` |
| `ProductFilters` | `components/ProductFilters.tsx` | `value, categories, onChange` | Búsqueda por texto y por Categoría (en el cliente) |
| `ProductForm` | `components/ProductForm.tsx` | `initial?, mode, onSubmit` | react-hook-form + zod; selects dependientes; verificación de UPC; muestra la auditoría en solo lectura al editar |
| `ConfirmDialog` | `components/ConfirmDialog.tsx` | `open, title, message, onConfirm, onCancel` | Diálogo accesible (`role="dialog"`, foco y Escape) |
| `Notice` | `components/Notice.tsx` | `type, message` | Mensajes de éxito y error (`role="status"` / `role="alert"`) |

#### Hooks
| Hook | Archivo | Retorna |
|------|---------|---------|
| `useProducts` | `hooks/useProducts.ts` | `{ items, loading, error, reload, remove }` |
| `useProduct` | `hooks/useProduct.ts` | `{ product, loading, error }` |
| `useCategories` | `hooks/useCategories.ts` | `{ categories, subCategories, loadSubCategories, loading }` |

#### Services
| Función | Archivo | Endpoint |
|---------|---------|----------|
| `productsService.list()` | `services/products.service.ts` | `GET /products` |
| `productsService.findByUpc(upc)` | `services/products.service.ts` | `GET /products?upcCode=` |
| `productsService.get(id)` | `services/products.service.ts` | `GET /products/:id` |
| `productsService.create(data)` | `services/products.service.ts` | `POST /products` |
| `productsService.update(id, data)` | `services/products.service.ts` | `PUT /products/:id` |
| `productsService.remove(id)` | `services/products.service.ts` | `DELETE /products/:id` |
| `categoriesService.list()` | `services/categories.service.ts` | `GET /categories` |
| `categoriesService.subCategories(code)` | `services/categories.service.ts` | `GET /categories/:code/subcategories` |

#### Comportamiento de la UI
- Fechas mostradas como `YYYY-MM-DD HH:mm UTC` (`lib/dates.ts`); el detalle muestra además el valor ISO.
- Tras crear o editar se navega a `/products` con un mensaje de confirmación ("Producto creado" / "Producto actualizado"), por ejemplo vía query `?notice=created`.
- Verificación de UPC duplicado: al salir del campo UPC (si tiene 12 dígitos) y antes de enviar se llama a `findByUpc`; si existe otro Producto con ese UPC, se marca el campo con "El UPC ya existe".
- Errores 400 de la API se muestran junto al formulario; 404 muestra "El producto no existe" con enlace al listado; 403 muestra "No tiene permisos".
- Las rutas `/new` y `/[id]/edit` usan `<RequireAuth roles={['admin']}>`.

### Decisiones sobre requisitos en conflicto
> El usuario confirma estas decisiones al aprobar la spec. Se copian a `README.md > Supuestos y decisiones` y a `ia/README.md`.

| ID | Requisito literal del reto | Riesgo | Decisión propuesta | Justificación |
|----|----------------------------|--------|--------------------|---------------|
| S7 | Eliminar con `GET /products/:id/delete` desde un enlace de la tabla | Un GET no debe modificar datos: los navegadores, proxies y herramientas lo consideran seguro (prefetch, reintentos, caché, logs) | El Front elimina con **`DELETE /products/:id`** tras confirmar en un diálogo. Se mantiene `GET /products/:id/delete` como alias protegido (token + rol admin) solo para cumplir el contrato del enunciado | Semántica HTTP correcta en la aplicación; el alias no se usa desde la UI y está documentado como compatibilidad |
| S8 | La respuesta de un error inesperado incluye el mensaje técnico completo | Expone stack traces, SQL, nombres de tablas y versiones a cualquier cliente | 500 con mensaje genérico y un **`errorId`**; el detalle completo se registra en el log del servidor con ese `errorId` | Soporte localiza el error al instante con el `errorId` sin filtrar información interna (OWASP: manejo de errores) |
| D2 | El formulario envía `DateAdded`, `AddedBy`, `UpdatedDate` y `ModifiedBy` "tal como el usuario los ve" | Cualquier cliente podría falsificar la auditoría (fechas y autor) | El **servidor** asigna la auditoría: fechas UTC del servidor y usuario del JWT. Si el cliente envía esos campos, se ignoran sin error. El formulario los muestra en solo lectura al editar | La auditoría solo tiene valor si no la controla quien es auditado |
| D3 | El Front descarga el listado completo para comprobar si el UPC existe | No escala y tiene condición de carrera (dos altas simultáneas) | El Front consulta **`GET /products?upcCode=`** (un registro como máximo) antes de enviar; la garantía real es el índice único y el 409 de la API | Aviso rápido al usuario sin descargar todo el catálogo; la integridad la asegura la base de datos |
| S6 | El token va en el body (campo `token`) en crear, editar y eliminar | (ya decidido en SPEC-002) | El token viaja solo en `Authorization: Bearer`; un campo `token` en el body se ignora sin error | Coherente con SPEC-002 y tolerante con clientes que sigan el enunciado al pie de la letra |
| — | `ValidationPipe` con `forbidNonWhitelisted: true` (SPEC-002) | Rechazaría con 400 los campos de D2 y S6 que envíe un cliente que siga el enunciado | Cambiar a `whitelist: true, forbidNonWhitelisted: false`: los campos desconocidos se descartan en silencio | Necesario para D2 y S6; los campos válidos siguen validándose igual |
| — | Listado "con todos los productos" | Sin paginación, no escalaría con miles de productos | Se devuelve el listado completo (109 Productos) con filtro y orden en el Front; sin paginación de servidor | El enunciado pide todos; la paginación se documenta como mejora futura |

### Arquitectura y Dependencias
- **Paquetes npm nuevos:** ninguno en el backend (`crypto.randomUUID` es nativo). En el frontend ninguno (zod y react-hook-form ya están).
- **Módulos Nest:** `ProductsModule` (controller y service, importa `CatalogModule`), `CatalogModule` (controller y service, exporta `CatalogService`), filtro global en `main.ts`.
- **Variables de entorno:** ninguna nueva.

### Notas de Implementación
- Cargar las relaciones en las consultas (`relations: { subCategory: { category: true } }`) para evitar N+1 en el listado.
- `create` y `update` deben comprobar el UPC duplicado en el servicio (409 con mensaje claro) **y** traducir el `23505` de PostgreSQL a 409 por si hay concurrencia.
- `update` verifica primero que el Producto exista (404) y excluye el propio id en la comprobación de UPC.
- El `AllExceptionsFilter` debe respetar las `HttpException` (incluidos los 429 del throttler y los 400 del `ValidationPipe`).
- Al cambiar `forbidNonWhitelisted`, actualizar `test/auth.e2e-spec.ts` si replica las opciones del `ValidationPipe`.
- Reutilizar `apiFetch`, `useAuth` y `RequireAuth` de SPEC-002. La página provisional de `/products` se reemplaza.

---

## 3. LISTA DE TAREAS

> Marcar `[x]` al completar. El Orchestrator monitorea este checklist.

### Base de datos
- [x] Sin cambios de esquema (verificar)

### Backend
- [x] `toIsoUtc` y `AllExceptionsFilter` (500 genérico + `errorId` en log)
- [x] `ValidationPipe` con `forbidNonWhitelisted: false`
- [x] `CatalogService` + `CategoriesController` (`GET /categories`, `GET /categories/:categoryCode/subcategories`)
- [x] DTOs de producto (create, update, query, response)
- [x] `ProductsService` (reglas 1–6, 404, 409, 23505)
- [x] `ProductsController` (GET lista con `?upcCode`, GET detalle, POST, PUT, PATCH, DELETE, GET `/:id/delete`)
- [x] Verificado con curl: admin CRUD completo; manager GET 200 y escritura 403; 400, 404, 409; 500 sin detalle técnico

### Tests Backend (Jest)
- [x] `products.service.spec.ts`: crear (auditoría del servidor, UPC con cero inicial), UPC duplicado → 409, SubCategoría ∉ Categoría → 400, editar manteniendo su UPC, editar con UPC ajeno → 409, 404 en detalle, edición y borrado
- [x] `catalog.service.spec.ts`: subcategorías de una Categoría, Categoría inexistente → 404
- [x] `all-exceptions.filter.spec.ts`: HttpException se respeta; error genérico → 500 sin detalle y con `errorId`
- [x] `test/products.e2e-spec.ts`: 401 sin token, manager 200 en GET y 403 en POST/PUT/DELETE/GET delete, admin 400 por campo, campos de auditoría y `token` ignorados

### Frontend
- [x] `types/product.ts`, `types/category.ts`, `lib/dates.ts`
- [x] `services/products.service.ts`, `services/categories.service.ts`
- [x] `useProducts`, `useProduct`, `useCategories`
- [x] `ProductTable`, `ProductFilters`, `ProductForm`, `ConfirmDialog`, `Notice` + CSS Modules
- [x] Páginas `/products`, `/products/new`, `/products/[id]`, `/products/[id]/edit`
- [x] Verificado en el navegador como admin (crear, editar, eliminar, UPC duplicado, selects dependientes) y como manager (sin acciones, acceso directo a /new bloqueado)

### Tests Frontend (Jest + RTL)
- [x] `ProductForm`: campos obligatorios; UPC de 12 dígitos; UPC duplicado; cambiar Categoría limpia la SubCategoría
- [x] `ProductTable`: muestra columnas y UPC con cero inicial; sin acciones cuando `canEdit` es false
- [x] `ConfirmDialog`: confirmar y cancelar
- [x] Página de listado: manager no ve "Nuevo producto"

### QA y entrega
- [x] `/gherkin-case-generator`
- [x] `/risk-identifier`
- [x] Decisiones S7, S8, D2, D3, S6 y el cambio del `ValidationPipe` copiadas a `README.md > Supuestos y decisiones`
- [x] README: endpoints de productos y categorías con ejemplos curl
- [x] Prompt/plan registrado en `ia/` (aceptado / modificado / descartado)
- [x] Commit(s) Conventional Commits en inglés
- [x] Actualizar estado spec: `status: IMPLEMENTED`
