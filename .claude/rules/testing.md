---
description: Reglas de testing del proyecto. Backend Jest + supertest (NestJS); Frontend Jest + React Testing Library (Next.js).
paths:
  - "backend/src/**/*.spec.ts"
  - "backend/test/**"
  - "frontend/src/__tests__/**"
  - "**/*.test.ts"
  - "**/*.test.tsx"
  - "**/jest.config.*"
---

# Reglas de Testing

## Stack

| Capa | Herramientas | Ubicación | Comando |
|------|--------------|-----------|---------|
| Backend unit | Jest + ts-jest + `@nestjs/testing` (`Test.createTestingModule`) | `backend/src/**/<archivo>.spec.ts` (junto al código) | `cd backend && npm test` |
| Backend e2e | Jest + supertest + `INestApplication` | `backend/test/*.e2e-spec.ts` | `cd backend && npm run test:e2e` |
| Frontend | Jest (`next/jest`) + React Testing Library + `@testing-library/user-event` | `frontend/src/__tests__/**/*.test.tsx` | `cd frontend && npm test` |

Cobertura: `npm run test:cov`. Los comandos deben quedar documentados en el README (HU-E1).

## Cobertura mínima exigida por el reto (HU-E1)

- Campos obligatorios (`upcCode`, `categoryCode`, `subCategoryCode`) → 400.
- UPC único → conflicto.
- SubCategoría que no pertenece a la Categoría → 400.
- Login: credenciales válidas → `{ accessToken }` HS256 con rol; inválidas → 401.
- Permisos por rol: manager en POST/PUT/PATCH/delete → 403; sin token → 401.
- Validador de filas del CSV con los casos problemáticos (§11 del contexto) e idempotencia de la carga.

## Principios universales

### Estructura AAA obligatoria
```ts
// GIVEN — preparar datos y mocks
// WHEN  — ejecutar la acción
// THEN  — verificar resultado
```

### Pirámide
| Nivel | % | Qué cubre |
|-------|---|-----------|
| Unitarios | ~70% | Services, validadores, guards con mocks |
| Integración / e2e | ~20% | Endpoints HTTP con guards y pipes reales |
| E2E UI | ~10% | Opcional (Playwright) |

### Reglas de oro
- **Independencia** — cada test corre solo y en cualquier orden.
- **Aislamiento** — unitarios mockean repositorios (`getRepositoryToken(Entity)`), JWT y tiempo. Los e2e pueden usar una base de test dedicada o repositorios mockeados; nunca la base de desarrollo con datos reales.
- **Determinismo** — sin `setTimeout`/fechas reales (`jest.useFakeTimers().setSystemTime(...)`).
- **Cobertura ≥ 80%** en lógica de negocio (services, validadores, guards).
- **Nombres descriptivos** — `describe('ProductsService.create')` + `it('should throw ConflictException when upcCode already exists')`.
- Un comportamiento por `it`.

### Por cada unidad
- ✅ Happy path
- ❌ Error path (excepción / código HTTP)
- 🔲 Edge case (vacío, duplicado, ceros a la izquierda, permisos)

## Anti-patrones prohibidos
- Tests dependientes del orden.
- Llamadas HTTP reales a servicios externos.
- `console.log` permanentes.
- `if/else` dentro de un test.
- Snapshots como única aserción.
