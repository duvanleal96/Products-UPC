# Requerimiento: HU-01 · Estructura del catálogo y carga inicial

> Contexto global obligatorio: `00-contexto-prueba.md` (§3 modelo, §10 D1/D4, §11 análisis del CSV).
**Prioridad:** Must · **Valor:** sin catálogo cargado no hay nada que consultar ni gestionar.

## Historia
**Como** dueño del catálogo de productos, **quiero** que los productos estén organizados en Categorías y SubCategorías y que se carguen desde el archivo CSV existente, **para** arrancar el sistema con la información actual, ordenada y sin capturarla manualmente.

## Criterios de aceptación
| # | Dado | Cuando | Entonces |
|---|---|---|---|
| 1 | el modelo del catálogo | consulto una Categoría | puedo conocer todas sus SubCategorías; y desde una SubCategoría, todos sus productos y la Categoría a la que pertenece |
| 2 | un producto | reviso su clasificación | pertenece a una sola SubCategoría |
| 3 | el archivo `data/productos.csv` | ejecuto la carga inicial | se cargan todas las filas del archivo tal como vienen (fuente oficial, no perder registros) |
| 4 | la carga finalizada | reviso el resultado | obtengo un resumen con la cantidad de registros cargados (categorías, subcategorías y productos) |
| 5 | la carga ya ejecutada | la ejecuto nuevamente | la información no se duplica |
| 6 | la carga inicial | termina | existen `admin@prueba.local` y `manager@prueba.local` listos para iniciar sesión |

## Definition of Done
- Modelo en PostgreSQL reproducible (migraciones del ORM).
- Carga ejecutable con un comando documentado en el README.
- Relaciones Categoría → SubCategoría → Producto respetadas con FKs.

## Notas técnicas del enunciado
- Usar el `docker-compose.yml` entregado.
- "UpcCode siempre es número de 12 dígitos; guárdalo numérico" → **ver trampa D1** (ceros a la izquierda).
- Mecanismo de carga libre (script/comando/endpoint). Si es endpoint: `POST /load` sin token (ver S11).

## Decisiones a tomar en la spec
- [ ] Tipo de columna para UPC (D1).
- [ ] Política para filas inválidas del CSV (§11) y dónde se registran (tabla `import_errors` / reporte en el resumen).
- [ ] Política ante UPC duplicado con distinto contenido (Id 9 vs 101).
- [ ] Clave de idempotencia (UPC, no `Id` del CSV — Id 50 duplicado).
- [ ] Normalización: `trim`, mayúsculas en códigos, parser CSV RFC 4180.
- [ ] Almacenamiento de contraseñas de usuarios semilla (S4).
- [ ] Comando vs endpoint de carga.
