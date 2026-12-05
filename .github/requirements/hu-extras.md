# Requerimiento: Extras (HU-E1 a HU-E3) — solo si HU-01..HU-04 están completas

> Contexto global: `00-contexto-prueba.md`. Valen 10% en total. Orden sugerido por el enunciado.

## HU-E1 · Pruebas automatizadas
**Como** dueño del producto, **quiero** pruebas unitarias de las reglas de negocio de productos y de la autenticación, **para** reducir errores en cambios futuros.
- Pruebas con **Jest** ejecutables con un comando documentado.
- Cubren al menos: campos obligatorios, UPC único, login y permisos por rol.
- Sugerido añadir: parser/validador de filas del CSV (casos de §11) e idempotencia de la carga.

## HU-E2 · Monitoreo de salud
**Como** operador del sistema, **quiero** un endpoint que indique el estado de la API y de la base de datos, **para** detectar fallas rápidamente.
- `GET /health` reporta estado de la API y de la conexión a la DB (p. ej. `@nestjs/terminus`).
- Usado como `healthcheck` en `docker-compose` (implica dockerizar la API).

## HU-E3 · Selección dependiente Categoría → SubCategoría
**Como** administrador del catálogo, **quiero** que al elegir una Categoría solo se muestren sus SubCategorías, **para** evitar errores de clasificación.
- Al cambiar la Categoría se recargan las SubCategorías (`GET /categories/:code/subcategories`) y se limpia la selección anterior.
