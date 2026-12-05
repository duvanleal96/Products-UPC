# CLAUDE.md — Catálogo de Productos UPC

Prueba técnica full-stack: cargar `data/productos.csv` a PostgreSQL, exponer una API NestJS para gestionar productos y un Front Next.js con login JWT y roles `admin` / `manager`.

- **Contexto completo del reto:** `.github/requirements/00-contexto-prueba.md` (leer antes de cualquier spec o código).
- **Historias:** `.github/requirements/hu-*.md` → specs en `.github/specs/<feature>.spec.md`.
- **Framework de trabajo:** ASDD (`.claude/README.md`). Sin spec `APPROVED` no se escribe código.

## Stack (obligatorio, no negociable)

| Capa | Tecnología | Carpeta | Puerto |
|------|-----------|---------|--------|
| API | Node 22 + NestJS 11 + TypeORM + class-validator + JWT HS256 | `backend/` | 3000 |
| Front | Next.js 15 (App Router) + React 19 + TypeScript + CSS Modules | `frontend/` | 3001 |
| DB | PostgreSQL 16 vía `docker-compose.yml` del reto | — | 5432 |
| Tests | Jest (+ supertest, + React Testing Library) | — | — |

Detalle en `.claude/rules/{backend,frontend,database,testing}.md`.

## Precedencia

1. Enunciado del reto (contexto) — contrato HTTP, rutas, nombres de campos, puertos.
2. Spec `APPROVED` (incluida su sección **Decisiones sobre requisitos en conflicto**).
3. Este archivo.
4. `.claude/rules/*`.
5. `.claude/docs/lineamientos/*` (genéricos).

## Diccionario de dominio

| Término | En código / API | Definición | Sinónimos rechazados |
|---------|----------------|-----------|----------------------|
| **Categoría** | `Category`, `categoryCode` | Agrupador de primer nivel (`BEB`, `LAC`, `SNK`, `LIM`, `PAN`) | Familia, tipo |
| **SubCategoría** | `SubCategory`, `subCategoryCode` | Pertenece a una sola Categoría; código `<CAT>-XXX` (`BEB-AGU`) | Subtipo, línea |
| **Producto** | `Product` | Artículo identificado por un UPC; pertenece a una sola SubCategoría | Item, artículo |
| **UPC** | `upcCode` | Código de 12 dígitos, único en el catálogo; texto (conserva ceros a la izquierda) | SKU, código de barras, id |
| **Descripción** | `upcDescription` | Nombre del producto (columna CSV `UpcDescription`) | name, nombre, title |
| **Fecha de alta** | `dateAdded` | UTC ISO 8601 `YYYY-MM-DDTHH:mm:ssZ` | createdAt, created_at |
| **Fecha de modificación** | `updatedDate` | UTC ISO 8601 `YYYY-MM-DDTHH:mm:ssZ` | updatedAt, updated_at |
| **Creado por / Modificado por** | `addedBy` / `modifiedBy` | Usuario de auditoría | createdBy, owner |
| **Carga inicial** | `seed` / `POST /load` | Importación idempotente del CSV + usuarios semilla | Migración, import manual |
| **Fila rechazada** | `import_errors` | Fila del CSV que no cumple reglas, registrada con motivo | Fila perdida |
| **Usuario** | `username` (email) | `admin@prueba.local`, `manager@prueba.local` | Cliente, cuenta |
| **Rol** | `role`: `admin` \| `manager` | admin: CRUD; manager: solo GET | Perfil, permiso |
| **Token** | `accessToken` | JWT HS256 con el rol | Sesión, idToken |

## Definition of Ready (para generar/aprobar una spec)

- [ ] Historia Como / Quiero / Para con los términos del diccionario.
- [ ] Criterios del PDF mapeados a criterios Gherkin (happy, error, edge).
- [ ] Contrato HTTP exacto del reto (ruta, método, headers, body, códigos).
- [ ] Trampas aplicables (S1–S11, D1–D4) con **decisión** registrada.
- [ ] Dependencias entre HU identificadas.

## Definition of Done (por feature)

- [ ] Código en `backend/` y/o `frontend/` siguiendo las rules; `npm run build` y lint sin errores.
- [ ] Migraciones reversibles aplicadas sobre la base del docker-compose.
- [ ] Validaciones en API (400 por campo) **y** en Front.
- [ ] Permisos aplicados en la API (401/403), no solo ocultando botones.
- [ ] Tests Jest pasando; reglas del reto cubiertas (campos obligatorios, UPC único, login, roles).
- [ ] Probado manualmente: curl/Postman + navegador como admin y como manager.
- [ ] Decisiones copiadas a `README.md > Supuestos y decisiones`.
- [ ] Uso de IA registrado en `ia/`.
- [ ] Commit(s) Conventional Commits.

## Reglas del reto que afectan cómo trabaja la IA

- **Requisitos en conflicto:** el reto incluye requisitos inseguros o contradictorios a propósito (ver §10 del contexto). Nunca implementarlos ni descartarlos en silencio: proponer una decisión en la spec y esperar confirmación del usuario.
- **CSV:** `data/productos.csv` es la fuente oficial; jamás se edita. La carga valida, normaliza, registra rechazos y resume (ver §11 del contexto).
- **Commits incrementales** (se evalúan, 15%): un commit por paso lógico, Conventional Commits **siempre en inglés**, p. ej. `feat(products): add POST /products endpoint with required field validation`. Nunca un commit con todo. No hacer `git push` sin que el usuario lo pida.
- **Carpeta `ia/` obligatoria** (se evalúa, 15%):
  - `ia/README.md` — herramientas (Claude Code + ASDD), flujo usado y tabla de **aceptado / modificado / descartado y por qué**.
  - `ia/prompts/NN-<tema>.md` — prompts relevantes usados (incluido el de cada `/generate-spec` e implementación).
  - `ia/planes/` — planes y diseños generados (las specs de `.github/specs/` se referencian o copian aquí).
  - Al cerrar cada fase ASDD, añadir la entrada correspondiente.
- **README raíz:** levantar DB/API/Front, comando de carga, variables de entorno (el `.env` se incluye en el repo con valores de demo), credenciales y ejemplo de login, sección *Supuestos y decisiones*.
- **Defensa técnica en vivo:** preferir código simple y explicable sobre abstracciones innecesarias.

## Comandos (se completan al crear los proyectos)

```bash
docker compose up -d                 # PostgreSQL 16 (prueba-upc-db)
cd backend && npm run migration:run  # esquema
cd backend && npm run seed           # carga inicial del CSV + usuarios
cd backend && npm run start:dev      # API :3000
cd frontend && npm run dev           # Front :3001
cd backend && npm test               # tests API
```
