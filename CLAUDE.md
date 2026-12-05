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
| **Carga inicial** | `seed` (`npm run seed`, `seed:prod`, `--if-empty`) | Importación idempotente y transaccional del CSV + usuarios semilla. No existe `POST /load` (decisión S11) | Migración, import manual |
| **Incidencia de carga** | `import_errors` (`REJECTED` \| `DUPLICATE` \| `WARNING`) | Fila del CSV rechazada, duplicada o cargada con advertencia, registrada con línea, contenido y motivo | Fila perdida |
| **Usuario** | `username` (email) | `admin@prueba.local`, `manager@prueba.local` | Cliente, cuenta |
| **Rol** | `role`: `admin` \| `manager` | admin: CRUD; manager: solo GET | Perfil, permiso |
| **Token** | `accessToken` | JWT HS256 con el rol, firmado solo con el `JWT_SECRET` de la API, expira en 1 h; siempre en `Authorization: Bearer` | Sesión, idToken |
| **Identificador de error** | `errorId` | UUID devuelto en un 500 para localizar el detalle en el log de la API (decisión S8) | Stack, detalle técnico |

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
- **README raíz:** arranque con un comando (Docker) y local, carga inicial, variables de entorno, credenciales y ejemplo de login, sección *Supuestos y decisiones*.
- **Archivos `.env`:** nunca se versionan (decisión S12) ni los edita la IA (hook `pre-edit-protection.sh`). Solo se versionan los `.env.example` con valores de demo.
- **Dependencias:** usar versiones compatibles con NestJS 11 y CommonJS. Varias librerías `@nestjs/*` en su última versión exigen Nest 12 o son solo ESM; verificar `peerDependencies` y `type` antes de instalar.
- **Verificar como el evaluador:** antes de dar por cerrada una entrega, clonar el repo en limpio y levantarlo con `docker compose -p <proyecto-temporal> up -d --build` (sin tocar el volumen real). Así se detectaron errores invisibles en el directorio de trabajo.
- **Defensa técnica en vivo:** preferir código simple y explicable sobre abstracciones innecesarias.

## Decisiones vigentes (resumen)

Detalle y justificación en `README.md > Supuestos y decisiones` y en cada spec.

| ID | Decisión |
|----|----------|
| D1 | UPC como `char(12)` con CHECK y UNIQUE (no numérico) |
| D2 | Auditoría asignada por el servidor; campos de auditoría y `token` del body se ignoran |
| D3 | Duplicados de UPC: `GET /products?upcCode=` en el Front + 409 en la API |
| D4 | Carga de filas válidas; las demás en `import_errors`; gana el `UpdatedDate` más reciente |
| S1 | `GET /auth/login` del contrato + `POST /auth/login` usado por el Front |
| S2 | `JWT_SECRET` solo en la API; `X-Jwt-Secret` se ignora |
| S3 | Token expira en 1 h |
| S4 | Contraseñas con bcrypt |
| S5 | 401 de login con mensaje único y tiempo constante |
| S6 | Token siempre en `Authorization: Bearer` |
| S7 | Front elimina con `DELETE`; `GET /products/:id/delete` solo como alias |
| S8 | 500 genérico con `errorId` |
| S9 | CORS restringido a `CORS_ORIGIN` |
| S10 | Token en `localStorage` con CSP y expiración corta |
| S11 | Carga por comando, sin `POST /load` |
| S12 | `.env` no versionados; arranque sin configuración vía Docker |

## Estado de las specs

| Spec | Feature | Estado |
|------|---------|--------|
| SPEC-001 | Catálogo y carga inicial (HU-01) | IMPLEMENTED |
| SPEC-002 | Autenticación (HU-03) | IN_PROGRESS — falta verificación en navegador |
| SPEC-003 | Productos, vista manager y selects dependientes (HU-02, HU-04, HU-E3) | IN_PROGRESS — falta verificación en navegador |
| SPEC-004 | `/health` y API en Docker (HU-E2) | IMPLEMENTED |
| SPEC-005 | Arranque con un comando sin `.env` versionados | IMPLEMENTED |
| SPEC-006 | Rediseño visual y contraseña visible | IMPLEMENTED |

## Comandos

```bash
# Todo con Docker (camino del evaluador)
docker compose up -d --build                  # db + api (migraciones y carga si el catálogo está vacío) + web
docker compose ps                             # db, api y web (healthy)
docker compose exec api npm run seed:prod     # recarga manual idempotente del CSV
docker compose logs -f api                    # logs de la API (errorId de los 500)
docker compose down                           # detener (conserva datos); `down -v` BORRA los datos

# Desarrollo local
docker compose up -d db
cd backend && cp .env.example .env && npm install
npm run migration:run                         # esquema (migration:revert para deshacer)
npm run seed                                  # carga inicial (seed:if-empty: solo si está vacío)
npm run start:dev                             # API :3000
cd frontend && npm install && npm run dev     # Front :3001

# Calidad
cd backend && npm test && npm run test:e2e && npm run lint    # 92 unit + 42 e2e
cd frontend && npm test && npm run lint && npx tsc --noEmit    # 87 tests
curl http://localhost:3000/health             # 200 / 503
```

## Estructura

```
backend/            NestJS: auth/, catalog/, products/, users/, seed/, health/, common/, database/migrations/
frontend/           Next.js: src/app (rutas), components/, hooks/, services/, lib/, __tests__/
data/productos.csv  Fuente oficial (no editar)
.github/requirements/  Contexto del reto + HU (entrada ASDD)
.github/specs/         Specs ASDD (SPEC-001..005)
docs/output/qa/        Gherkin, matriz de riesgos, huecos de cobertura
ia/                    Uso de IA: README (decisiones), prompts/, planes/
.claude/               Framework ASDD: agents, skills, rules, hooks
```
