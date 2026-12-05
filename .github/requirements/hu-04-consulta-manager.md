# Requerimiento: HU-04 · Consulta de productos (rol manager)

> Contexto global obligatorio: `00-contexto-prueba.md`. Depende de HU-02 y HU-03.
**Prioridad:** Must · **Valor:** gerencia revisa el catálogo sin riesgo de modificarlo por error.

## Historia
**Como** manager, **quiero** ver los productos del catálogo, **para** revisar la información sin riesgo de modificarla por error.

## Criterios de aceptación
| # | Dado | Cuando | Entonces |
|---|---|---|---|
| 1 | sesión con rol manager | abro la pantalla de productos | veo el listado con UpcDescription, UpcCode, Categoría, SubCategoría, fecha de alta y de modificación |
| 2 | un producto existente | consulto su detalle | veo toda su información |
| 3 | en la pantalla de productos como manager | reviso las opciones | no veo crear, editar ni eliminar |
| 4 | usuario manager | intenta crear/editar/eliminar directo en la API | 403 |

## Definition of Done
- Listado y detalle accesibles con rol manager.
- Permisos por rol aplicados **en la API**, no solo en el Front.

## Notas técnicas
- El manager usa los mismos endpoints GET que el admin.
- El Front obtiene el rol decodificando el JWT (o de un `GET /auth/me`) solo para ocultar UI; la autorización real es el `RolesGuard` de NestJS.
