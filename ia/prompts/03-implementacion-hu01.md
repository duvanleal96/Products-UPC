# 03 — Implementación y tests de HU-01

**Flujo ASDD:** spec `APPROVED` → `IN_PROGRESS` → agente `backend-developer` (Fase 2) → revisión humana → agente `test-engineer-backend` (Fase 3) → ejecución y revisión.

**Brief al agente backend (resumen):** implementar SPEC-001 en `backend/` desde cero (NestJS 11, TypeORM, migraciones reversibles, `CsvRowValidator` puro, `SeedService` transaccional e idempotente, `npm run seed`), sin endpoints ni auth, sin commits, y verificar con build, lint, migraciones (run/revert/run) y dos ejecuciones del seed con los conteos esperados.

**Brief al agente de tests (resumen):** tests Jest para cada código de motivo usando las filas reales del CSV, reglas de duplicados, resumen completo con base mockeada, idempotencia y error de archivo inexistente.

**Verificación humana:** reejecuté build, lint, seed (dos veces) y `npm test` (38/38), cobertura de `seed.service.ts` 96,6 %. Correcciones aplicadas: ver filas 11–15 de `ia/README.md`.
