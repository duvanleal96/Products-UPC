# Requerimiento: HU-02 · Gestión de productos (CRUD)

> Contexto global obligatorio: `00-contexto-prueba.md` (§6 endpoints, §10 S6/S7/S8, D2/D3).
**Prioridad:** Must · **Valor:** operar el catálogo día a día sin depender del equipo técnico.

## Historia
**Como** administrador del catálogo, **quiero** consultar, registrar, editar y eliminar productos desde una pantalla, **para** mantener el catálogo actualizado y confiable.

## Criterios de aceptación
| # | Dado | Cuando | Entonces |
|---|---|---|---|
| 1 | que inicié sesión | abro la pantalla de productos | veo una tabla con todos los productos con UpcDescription, UpcCode, Categoría, SubCategoría, fecha de alta y fecha de modificación |
| 2 | un producto existente | consulto su detalle | veo toda su información |
| 3 | un Id que no existe | consulto, edito o elimino | mensaje claro de que no existe (404) |
| 4 | el formulario | guardo sin upcCode, categoryCode o subCategoryCode | no se guarda y se indica qué campo es obligatorio (Front y API con 400) |
| 5 | un upcCode existente | intento registrarlo de nuevo | no se guarda y se informa que ya existe. Enunciado: el Front obtiene el listado completo y revisa antes de enviar (ver D3) |
| 6 | el formulario | selecciono Categoría y SubCategoría | se eligen de listas con valores existentes; la SubCategoría pertenece a la Categoría elegida |
| 7 | un producto nuevo o editado | lo guardo | enunciado: el formulario envía DateAdded, AddedBy, UpdatedDate, ModifiedBy "tal como los ve" (ver D2); veo confirmación con el listado actualizado |
| 8 | un producto en el listado | lo elimino | se pide confirmación y al confirmar desaparece del listado |
| 9 | crear/editar/eliminar | el Front llama a la API | enunciado: el token va en el body (campo `token`) (ver S6) |
| 10 | un error inesperado en la API | ocurre | enunciado: la respuesta incluye el mensaje técnico completo (ver S8) |

## Definition of Done
- Endpoints REST de productos protegidos por auth (HU-03) y roles (HU-04).
- Pantallas de listado, formulario (crear/editar) y eliminación en el Front.
- Fechas UTC ISO 8601 (`2026-01-15T14:30:00Z`).

## Notas técnicas
- CRUD de Categorías/SubCategorías fuera de alcance: solo `GET /categories` y `GET /categories/:categoryCode/subcategories` para las listas.
- Nombre del campo en API: `upcDescription`.

## Decisiones a tomar en la spec
- [ ] UPC duplicado: código HTTP (409 vs 400) y formato del error.
- [ ] Auditoría asignada por servidor vs cliente (D2).
- [ ] Eliminar: `DELETE /products/:id` y/o alias `GET /products/:id/delete` (S7).
- [ ] Token en body vs header (S6).
- [ ] Formato de errores y nivel de detalle expuesto (S8).
- [ ] Paginación del listado (el enunciado pide "todos").
