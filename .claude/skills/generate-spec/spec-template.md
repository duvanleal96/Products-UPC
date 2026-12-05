---
id: SPEC-###
status: DRAFT
feature: nombre-del-feature
created: YYYY-MM-DD
updated: YYYY-MM-DD
author: spec-generator
version: "1.0"
related-specs: []
source: .github/requirements/hu-XX-<feature>.md
---

# Spec: [Nombre de la Funcionalidad]

> **Estado:** `DRAFT` → aprobar con `status: APPROVED` antes de iniciar implementación.
> **Ciclo de vida:** DRAFT → APPROVED → IN_PROGRESS → IMPLEMENTED → DEPRECATED
> **Stack:** NestJS 11 + TypeORM + PostgreSQL 16 (API :3000) · Next.js 15 App Router (Front :3001) · Jest

---

## 1. REQUERIMIENTOS

### Descripción
Resumen en 2-3 oraciones: qué hace, para quién y qué problema resuelve.

### Requerimiento de Negocio
Historia del PDF tal cual (copiada de `.github/requirements/hu-XX-*.md`).

### Historias de Usuario

#### HU-XX: [Título]

```
Como:        [admin / manager / dueño del catálogo]
Quiero:      [acción concreta]
Para:        [valor de negocio]

Prioridad:   Must / Extra
Estimación:  XS / S / M / L
Dependencias: HU-X o Ninguna
Capa:        Backend / Frontend / Ambas
```

#### Criterios de Aceptación — HU-XX

**Happy Path**
```gherkin
CRITERIO-1.1: [escenario exitoso]
  Dado que:  [contexto]
  Cuando:    [acción]
  Entonces:  [resultado verificable]
```

**Error Path**
```gherkin
CRITERIO-1.2: [escenario de error]
  Dado que:  [contexto]
  Cuando:    [acción inválida]
  Entonces:  [código HTTP + mensaje]
```

**Edge Case**
```gherkin
CRITERIO-1.3: [caso borde]
  Dado que:  [contexto de borde]
  Cuando:    [acción en el límite]
  Entonces:  [resultado esperado]
```

#### Trazabilidad con el PDF
| Criterio PDF | CRITERIO spec | Cubierto por |
|--------------|---------------|--------------|
| HU-XX #1 | CRITERIO-1.1 | API / Front / Test |

### Reglas de Negocio
1. Validación (ej. `upcCode`, `categoryCode`, `subCategoryCode` obligatorios → 400 indicando el campo)
2. Autorización (ej. solo `admin` escribe; `manager` → 403)
3. Integridad (ej. `upcCode` único; SubCategoría pertenece a la Categoría)

---

## 2. DISEÑO

### Modelos de Datos (PostgreSQL + TypeORM)

#### Tablas afectadas
| Entidad | Tabla | Cambios | Descripción |
|---------|-------|---------|-------------|
| `Product` | `products` | nueva / modificada | ... |

#### Columnas
| Columna (DB) | Propiedad (API) | Tipo PG | Nulo | Restricción | Descripción |
|--------------|-----------------|---------|------|-------------|-------------|
| `id` | `id` | `serial` / `uuid` | no | PK | Identificador |
| `upc_code` | `upcCode` | `char(12)` | no | UNIQUE, CHECK `^[0-9]{12}$` | Código UPC |
| `date_added` | `dateAdded` | `timestamptz` | no | — | Alta (UTC) |

#### Índices / Constraints / Migración
- Índices y FKs con justificación.
- Nombre de la migración: `<timestamp>-<Nombre>.ts` (reversible).

### API Endpoints (rutas exactas del reto, sin prefijo)

#### [MÉTODO] /ruta
- **Descripción**:
- **Auth**: pública (`@Public`) / token — **Rol**: admin / admin, manager
- **Headers**: `Authorization: Bearer <token>` · otros según Decisiones
- **Request**:
  ```json
  { "upcCode": "string(12)", "upcDescription": "string", "categoryCode": "string", "subCategoryCode": "string" }
  ```
- **Response 200/201**:
  ```json
  { "id": 1, "upcCode": "010433218194", "dateAdded": "2026-01-15T14:30:00Z" }
  ```
- **Errores**: 400 (campo), 401, 403, 404, 409

### Diseño Frontend (Next.js App Router)

#### Rutas / páginas
| Ruta | Archivo | Roles | Descripción |
|------|---------|-------|-------------|
| `/products` | `app/products/page.tsx` | admin, manager | Listado |

#### Componentes
| Componente | Archivo | Props | Descripción |
|------------|---------|-------|-------------|
| `ProductForm` | `components/ProductForm.tsx` | `initial, onSubmit` | Crear/editar |

#### Hooks
| Hook | Archivo | Retorna |
|------|---------|---------|
| `useProducts` | `hooks/useProducts.ts` | `{ items, loading, error, create, update, remove }` |

#### Services
| Función | Archivo | Endpoint |
|---------|---------|----------|
| `getProducts()` | `services/products.service.ts` | `GET /products` |

### Decisiones sobre requisitos en conflicto
> Obligatoria. Usar los IDs de `.github/requirements/00-contexto-prueba.md` §10. El usuario confirma estas decisiones al aprobar la spec. Se copian a `README.md > Supuestos y decisiones` y a `ia/README.md`.

| ID | Requisito literal del reto | Riesgo | Decisión | Justificación |
|----|----------------------------|--------|----------|---------------|
| S2 | El Front envía `JWT_SECRET` en `X-Jwt-Secret` | Forja de tokens | ... | ... |

### Arquitectura y Dependencias
- Paquetes npm nuevos:
- Módulos Nest afectados / registro en `AppModule`:
- Variables de entorno nuevas (`backend/.env`, `frontend/.env.local`):

### Notas de Implementación
> Advertencias para los agentes.

---

## 3. LISTA DE TAREAS

> Marcar `[x]` al completar. El Orchestrator monitorea este checklist.

### Base de datos
- [ ] Entidad(es) TypeORM
- [ ] Migración reversible generada y aplicada

### Backend
- [ ] DTOs (`Create*Dto`, `Update*Dto`, `*ResponseDto`) con class-validator
- [ ] Service con reglas de negocio
- [ ] Controller con rutas exactas, `@Roles` / `@Public`
- [ ] Registro en módulo / `AppModule`
- [ ] Verificado con curl (happy path + 400/401/403/404)

### Tests Backend (Jest)
- [ ] `<Service>.spec.ts` — happy path, errores de negocio, edge cases
- [ ] `<feature>.e2e-spec.ts` — 201/200, 400, 401, 403, 404, 409

### Frontend
- [ ] Types + service
- [ ] Hook
- [ ] Componentes + CSS Modules
- [ ] Página(s) App Router con `<RequireAuth>`
- [ ] Verificado en navegador como admin y manager

### Tests Frontend (Jest + RTL)
- [ ] Componentes (render + interacción)
- [ ] Hook (servicio mockeado, errores)
- [ ] Página con rol manager sin acciones de escritura

### QA y entrega
- [ ] `/gherkin-case-generator`
- [ ] `/risk-identifier`
- [ ] Decisiones copiadas a `README.md > Supuestos y decisiones`
- [ ] Prompt/plan registrado en `ia/` (aceptado / modificado / descartado)
- [ ] Commit(s) Conventional Commits en inglés
- [ ] Actualizar estado spec: `status: IMPLEMENTED`
