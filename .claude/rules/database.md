---
description: Reglas de datos del proyecto (PostgreSQL 16 + TypeORM, migraciones y carga del CSV).
paths:
  - "backend/src/**/*.entity.ts"
  - "backend/src/database/**"
  - "backend/src/seed/**"
  - "**/migrations/**"
---

# Reglas de Base de Datos — PostgreSQL 16 + TypeORM

## Stack aprobado

- **PostgreSQL 16** levantado con el `docker-compose.yml` del reto (`prueba-upc-db`, `productos_upc`, usuario `prueba`).
- **TypeORM** con **migraciones** (`npm run migration:generate|run|revert`). `synchronize: false`.
- Conexión desde `DATABASE_URL` (`postgresql://prueba:prueba123@localhost:5432/productos_upc`).

**Prohibido:** MongoDB/NoSQL, SQLite, `synchronize: true` en la base real, SQL concatenado con input del usuario.

## Modelo (Categoría 1─N SubCategoría 1─N Producto)

| Tabla | Columnas clave | Restricciones |
|-------|----------------|---------------|
| `categories` | `id`, `code` | `code` UNIQUE, mayúsculas |
| `sub_categories` | `id`, `code`, `category_id` | `code` UNIQUE, FK → `categories` |
| `products` | `id`, `upc_code`, `upc_description`, `sub_category_id`, `date_added`, `updated_date`, `added_by`, `modified_by` | `upc_code` UNIQUE, FK → `sub_categories`, `CHECK (upc_code ~ '^[0-9]{12}$')` |
| `users` | `id`, `username`, `password_hash`, `role` | `username` UNIQUE, `role IN ('admin','manager')` |
| `import_errors` (si la spec lo aprueba) | `id`, `source_row`, `raw_line`, `reason`, `imported_at` | Registro de filas rechazadas del CSV |

- El producto guarda solo `sub_category_id`; la categoría se obtiene por la relación (evita inconsistencias SubCategoría ∉ Categoría).
- **UPC como `char(12)`/`varchar(12)`**, no numérico: un tipo numérico pierde ceros a la izquierda (`010433218194`). Desviación documentada respecto al enunciado (trampa D1).
- El `Id` del CSV **no** es clave (hay `Id` repetidos); la clave natural del producto es `upc_code`.
- Fechas en `timestamptz` (UTC). Auditoría (`date_added`, `updated_date`, `added_by`, `modified_by`) según decisión de la spec (trampa D2).

## Carga inicial (CSV → DB)

- Parser `csv-parse` (RFC 4180): soporta comillas, comas y comillas escapadas en descripciones.
- Normalizar: `trim` en todos los campos, códigos de categoría/subcategoría en mayúsculas.
- Validar cada fila (UPC 12 dígitos, campos obligatorios, SubCategoría con prefijo de su Categoría, fechas ISO válidas, número de columnas) — ver tabla §11 del contexto.
- **Idempotente**: `INSERT ... ON CONFLICT (code|upc_code) DO UPDATE/NOTHING` dentro de **una transacción**.
- Usuarios semilla `admin@prueba.local` y `manager@prueba.local` creados por la misma carga (upsert).
- Devuelve/imprime un **resumen**: categorías, subcategorías y productos cargados + filas rechazadas con motivo.
- El archivo `data/productos.csv` es fuente oficial: **nunca modificarlo** para "arreglar" datos.

## Reglas de diseño

- Índices solo con caso de uso (UNIQUE de códigos y UPC; FKs indexadas).
- Contraseñas con hash (bcrypt) salvo decisión registrada en la spec (trampa S4).
- Migraciones reversibles (`up` y `down`) y versionadas en `backend/src/database/migrations/`.
- Entidades sin lógica de negocio; relaciones con `@ManyToOne`/`@OneToMany` y `onDelete: 'RESTRICT'`.

## Anti-patrones prohibidos

- Queries N+1 (iterar consultas en bucle durante la carga o el listado).
- Insertar fila por fila fuera de una transacción en la carga.
- Exponer `password_hash` en cualquier respuesta.
- Columnas numéricas para el UPC.
- Lógica de negocio en entidades o migraciones.
