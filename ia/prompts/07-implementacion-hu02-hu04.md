# 07 — Implementación y tests de SPEC-003 (productos)

**Flujo ASDD:** spec `APPROVED` → `IN_PROGRESS` → `backend-developer` ∥ `frontend-developer` → revisión de código e integración (API + Front levantados) → `test-engineer-backend` ∥ `test-engineer-frontend` → ejecución.

**Verificación humana:** revisé `ProductsService` (orden 404 → 400 → 409 y traducción del error 23505 de PostgreSQL a 409), `AllExceptionsFilter` (no registra el query string) y la lógica de `ProductForm` (payload sin auditoría ni token, verificación de UPC). Ejecuté todos los tests.

**Criterio sobre observaciones de los agentes:** el agente de tests señaló como posibles inconsistencias el enlace "Ver" para el manager y la columna "Acciones"; las descarté porque HU-04 permite consultar el detalle.
