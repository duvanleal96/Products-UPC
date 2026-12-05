# Escenarios Gherkin: Gestión de productos (SPEC-003 / HU-02, HU-04, HU-E3)

Fuente: `.github/specs/gestion-productos.spec.md`. Datos sintéticos.

## Flujos críticos identificados

| Flujo | Impacto | Etiqueta |
|-------|---------|----------|
| Listar, crear, editar y eliminar como administrador | Alto | `@smoke @critico` |
| Manager solo consulta | Alto | `@smoke @seguridad` |
| UPC duplicado, formato y pertenencia subcategoría | Alto | `@error-path` |
| Auditoría controlada por el servidor | Alto | `@seguridad @critico` |
| Error inesperado sin fuga técnica | Medio | `@seguridad @error-path` |
| UPC con ceros y normalización | Medio | `@edge-case` |

```gherkin
#language: es
Característica: Gestión de productos del catálogo
  Como administrador del catálogo
  Quiero consultar, registrar, editar y eliminar productos
  Para mantener el catálogo actualizado y confiable

  @smoke @critico
  Escenario: Listado completo de productos
    Dado que inicié sesión como administrador
    Cuando abro el listado de productos
    Entonces veo una tabla con descripción, UPC, categoría, subcategoría, fecha de alta y fecha de modificación
    Y puedo filtrar por texto y por categoría

  @critico
  Escenario: Filtrar el listado por texto y categoría
    Dado que el listado muestra los productos
    Cuando escribo parte de una descripción y elijo la categoría "BEB"
    Entonces solo veo los productos que cumplen ambos filtros

  @smoke
  Escenario: Detalle de un producto con su auditoría
    Dado que existe el producto "Agua Mineral 1.5L"
    Cuando abro su detalle
    Entonces veo toda su información
    Y veo quién y cuándo lo creó y lo modificó, con fechas en UTC

  @smoke @critico
  Escenario: Crear un producto
    Dado que soy administrador y completo UPC, categoría y subcategoría válidos
    Cuando guardo el formulario
    Entonces el producto queda creado
    Y su fecha de alta y de modificación son la fecha y hora actuales en UTC
    Y su autor es mi usuario
    Y veo una confirmación y el listado actualizado

  @smoke @critico
  Escenario: Editar un producto
    Dado que soy administrador y modifico un producto existente
    Cuando guardo el formulario
    Entonces su fecha de modificación pasa a ser la actual y su modificador es mi usuario
    Y la fecha de alta y el autor original no cambian
    Y veo una confirmación y el listado actualizado

  @smoke @critico
  Escenario: Eliminar un producto con confirmación
    Dado que soy administrador y pulso "Eliminar" en un producto
    Cuando confirmo en el diálogo
    Entonces el producto desaparece del listado

  @edge-case
  Escenario: Cancelar la eliminación
    Dado que soy administrador y pulso "Eliminar" en un producto
    Cuando cancelo en el diálogo
    Entonces el producto sigue en el listado

  @critico
  Escenario: Las subcategorías dependen de la categoría elegida
    Dado que abro el formulario de producto
    Cuando elijo la categoría "BEB"
    Entonces la lista de subcategorías muestra solo las de "BEB"

  @edge-case
  Escenario: Cambiar de categoría limpia la subcategoría elegida
    Dado que elegí la categoría "BEB" y la subcategoría "BEB-AGU"
    Cuando cambio la categoría a "LAC"
    Entonces la subcategoría seleccionada se limpia
    Y se muestran solo las subcategorías de "LAC"

  @smoke @seguridad
  Escenario: El manager consulta sin poder modificar
    Dado que inicié sesión como manager
    Cuando abro el listado y el detalle de un producto
    Entonces veo la misma información que el administrador
    Y no veo los botones de crear, editar ni eliminar

  @seguridad @edge-case
  Escenario: El manager abre directamente una pantalla de edición
    Dado que inicié sesión como manager
    Cuando abro directamente la pantalla de nuevo producto o de edición
    Entonces veo el mensaje "No tiene permisos"

  @seguridad @error-path
  Esquema del escenario: El manager intenta escribir mediante la API
    Dado que tengo un token de manager
    Cuando intento "<operacion>" un producto
    Entonces recibo el mensaje "No tiene permisos para esta operación"
    Y el catálogo no cambia

    Ejemplos:
      | operacion                              |
      | crear                                  |
      | reemplazar                             |
      | modificar parcialmente                 |
      | eliminar                               |
      | eliminar mediante el enlace tipo consulta |

  @error-path
  Escenario: Producto inexistente
    Dado que no existe el producto 999999
    Cuando lo consulto, lo edito o lo elimino
    Entonces veo el mensaje "El producto con id 999999 no existe"

  @error-path
  Escenario: Campos obligatorios vacíos
    Dado que dejo vacíos UPC, categoría y subcategoría
    Cuando intento guardar
    Entonces el formulario marca cada campo faltante y no envía la petición
    Y si la petición llega al servidor, este responde con un mensaje por campo

  @error-path
  Esquema del escenario: Formato del UPC
    Dado que ingreso el UPC "<upc>"
    Cuando intento guardar
    Entonces veo "upcCode debe tener exactamente 12 dígitos"

    Ejemplos:
      | upc            |
      | 12345678901    |
      | 1234567890123  |
      | 12345678901A   |
      | 4.24E+11       |

  @error-path @critico
  Escenario: UPC duplicado
    Dado que el UPC "123456789012" ya pertenece a otro producto
    Cuando intento crear o editar un producto con ese UPC
    Entonces el formulario avisa "El UPC ya existe" antes de enviar
    Y si la petición llega igualmente, el servidor la rechaza indicando que el UPC ya existe

  @error-path
  Escenario: Subcategoría que no pertenece a la categoría
    Dado que elijo la categoría "BEB" y la subcategoría "LAC-LEC"
    Cuando guardo
    Entonces veo "La subcategoría LAC-LEC no pertenece a la categoría BEB"
    Y el producto no se guarda

  @error-path @seguridad
  Escenario: Error inesperado sin fuga de información técnica
    Dado que la base de datos deja de responder
    Cuando realizo cualquier operación
    Entonces veo "Error interno del servidor" y un código de incidente
    Y no veo trazas, consultas SQL ni nombres de tablas
    Y soporte puede localizar el detalle con ese código

  @edge-case
  Escenario: UPC con ceros a la izquierda
    Dado que creo un producto con UPC "000000000017"
    Cuando lo consulto
    Entonces el UPC se muestra como "000000000017"

  @edge-case
  Escenario: Normalización de espacios y mayúsculas
    Dado que ingreso el UPC " 123456789012 " y la categoría "beb"
    Cuando guardo
    Entonces se guardan "123456789012" y "BEB"

  @edge-case
  Escenario: Editar conservando el propio UPC
    Dado que edito un producto y mantengo su UPC
    Cuando guardo
    Entonces no se considera duplicado y el cambio se guarda

  @seguridad @edge-case @critico
  Escenario: Los datos de auditoría enviados por el cliente se ignoran
    Dado que un cliente envía fecha de alta, autor, fecha de modificación y modificador falsos
    Cuando crea un producto
    Entonces el sistema ignora esos valores sin dar error
    Y asigna la fecha actual del servidor y el usuario autenticado

  @edge-case
  Escenario: Identificador con formato inválido
    Dado que pido el producto "abc"
    Cuando el sistema procesa la petición
    Entonces se me indica que el identificador debe ser numérico

  @error-path
  Escenario: Categoría inexistente al pedir subcategorías
    Dado que la categoría "XXX" no existe
    Cuando pido sus subcategorías
    Entonces veo "La categoría XXX no existe"

  @edge-case @critico
  Escenario: Dos altas simultáneas con el mismo UPC
    Dado que dos administradores crean al mismo tiempo un producto con el UPC "555555555555"
    Cuando ambas peticiones se procesan
    Entonces solo una crea el producto
    Y la otra recibe el aviso de que el UPC ya existe
```

Total: 25 escenarios (el esquema de manager aporta 5 filas, el de UPC 4).

## Datos de prueba

| Escenario | Campo | Válido | Inválido | Borde |
|-----------|-------|--------|----------|-------|
| Crear/editar | upcCode | `123456789012` | `12345678901`, `1234567890123`, `12345678901A`, `4.24E+11` | `000000000017`, ` 123456789012 ` (espacios), `999999999999` |
| Crear/editar | upcDescription | `Producto nuevo` | texto de 256 caracteres | vacío / ausente (opcional); 255 caracteres |
| Crear/editar | categoryCode | `BEB`, `LAC` | vacío; `XXX` | `beb` (minúscula) |
| Crear/editar | subCategoryCode | `BEB-AGU` | vacío; `LAC-LEC` con `BEB` | `beb-agu` |
| Duplicado | UPC | `111111111111` (libre) | UPC existente `123456789012` | edición con su propio UPC; dos altas simultáneas |
| Auditoría | body | sin campos de auditoría | `dateAdded: 1999-01-01T00:00:00Z`, `addedBy: hacker`, `token: injected` | `updatedDate` futuro |
| Detalle | id | 1 | 999999 | `abc`, `0`, `-1`, `1.5` |
| Subcategorías | categoryCode | `BEB` | `XXX` | ` beb ` |
| Roles | usuario | admin | manager en escritura | token manager en `GET /products/:id/delete` |
| Error 500 | causa | n/a | base de datos caída | mensaje de error con SQL en el log |

## Cobertura automatizada

| Escenario | Cobertura |
|-----------|-----------|
| Listado completo | `frontend/src/__tests__/components/ProductTable.test.tsx` > "should render the data columns"; `products.e2e-spec.ts` > "manager role should return 200 with ISO dates on GET /products"; `products.service.spec.ts` > `findAll`. Los 109 registros reales: manual |
| Filtrar listado | `frontend/src/__tests__/lib/filterProducts.test.ts` (varios); `app/products-page.test.tsx` > "should filter the list by text typed in the search box" |
| Detalle | `products.service.spec.ts` > "findOne should return the product with its relations"; e2e > "should return 200 on GET /products/1"; pantalla `/products/[id]`: manual |
| Crear | `products.service.spec.ts` > "create should assign server audit fields from the current time and user"; e2e > "should return 201 and pass a sanitized DTO plus the username to the service"; confirmación y navegación en Front: manual |
| Editar | `products.service.spec.ts` > "update should keep dateAdded and addedBy and set updatedDate and modifiedBy"; e2e > "should return 200 on PUT /products/1..."; pantalla de edición: manual |
| Eliminar con confirmación | `products-page.test.tsx` > "should delete a product after the admin confirms the dialog"; `products.service.spec.ts` > "remove should remove an existing product"; e2e > "should return 204 on DELETE /products/1" |
| Cancelar eliminación | `ConfirmDialog.test.tsx` > "should call onCancel when cancel is clicked"; integración en la página: manual |
| Subcategorías dependientes | `ProductForm.test.tsx` > "should load the subcategories of the selected category"; `catalog.service.spec.ts` > "should return the subcategories of a category ignoring case and spaces" |
| Cambiar categoría limpia | `ProductForm.test.tsx` > "should clear the selected subcategory when the category changes" |
| Manager consulta | `products-page.test.tsx` > "should show products but no write actions to a manager"; `ProductTable.test.tsx` > "should hide Editar and Eliminar when canEdit is false" |
| Manager abre pantalla de edición | `RequireAuth.test.tsx` > "should show a permission message when the role is not allowed"; las páginas `/new` y `/edit` reales: manual |
| Manager escribe por API | `products.e2e-spec.ts` > "should return 403 on %s %s" (POST, PUT, PATCH, DELETE, GET delete) |
| Producto inexistente | `products.service.spec.ts` > "should throw NotFoundException when the product does not exist" (update, findOne, remove); e2e > "should return 404 on PUT..."; mensaje en Front: manual |
| Campos obligatorios | `ProductForm.test.tsx` > "should show the three required messages and not submit when the form is empty"; e2e > "should return 400 listing every required field for an empty body" |
| Formato UPC | `ProductForm.test.tsx` > "should show the 12-digit message when the UPC has 11 digits"; e2e > "should return 400 when upcCode does not have 12 digits", "...is a number instead of text". Casos `4.24E+11` y letra: manual |
| UPC duplicado | `ProductForm.test.tsx` > "should show 'El UPC ya existe' on blur...", "should not call onSubmit when the UPC is duplicated"; `products.service.spec.ts` > "should throw ConflictException when the upcCode already exists"; e2e > "should return 409 when the service reports a duplicated upcCode" |
| Subcategoría no pertenece | `products.service.spec.ts` > "should throw BadRequestException when the subcategory is not in the category" (create y update); `catalog.service.spec.ts` > "should return null when the subcategory does not belong to the category" |
| Error inesperado | `all-exceptions.filter.spec.ts` > "should return a generic 500 with a UUID errorId for a generic Error", "should log the errorId, path and stack..."; e2e > "should return a generic 500 with errorId and no technical detail"; el Front mostrando el errorId: manual |
| UPC con ceros | `products.service.spec.ts` > "create should keep the leading zero of the upcCode"; `ProductTable.test.tsx` > "should show the UPC with its leading zero and dates formatted in UTC" |
| Normalización | manual (los `@Transform` de trim/mayúsculas del DTO no tienen test; e2e usa el DTO real solo para el caso válido de sanitización) |
| Editar con su propio UPC | `products.service.spec.ts` > "should accept the product keeping its own upcCode"; `ProductForm.test.tsx` > "should not flag the own UPC as duplicate in edit mode" |
| Auditoría del cliente ignorada | `products.e2e-spec.ts` > "should return 201 and pass a sanitized DTO..." (verifica que `dateAdded`/`addedBy`/`token` no llegan al servicio) |
| Id inválido | `products.e2e-spec.ts` > "should return 400 on GET /products/abc" |
| Categoría inexistente | `catalog.service.spec.ts` > "should throw NotFoundException when the category does not exist"; e2e > "should return 404 when the category does not exist" |
| Altas simultáneas | parcial: `products.service.spec.ts` > "should throw ConflictException when the DB reports the unique violation on save"; concurrencia real contra PostgreSQL: manual |
