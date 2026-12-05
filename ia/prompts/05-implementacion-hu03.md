# 05 — Implementación y tests de HU-03

**Flujo ASDD:** spec `APPROVED` → `IN_PROGRESS` → agentes `backend-developer` ∥ `frontend-developer` (en paralelo, carpetas distintas) → revisión e integración → agentes `test-engineer-backend` ∥ `test-engineer-frontend`.

**Lección aplicada:** tras el error de `@nestjs/config@12` en HU-01, el brief del backend exigió verificar que cada paquete fuera compatible con Nest 11 y CommonJS. El agente detectó que `@nestjs/jwt` y `@nestjs/passport` en su última versión piden Nest 12 e instaló la 11.

**Verificación humana:** prueba de integración con API y Front levantados (login POST, `/auth/me`, `X-Jwt-Secret` ignorado, CORS), revisión del código de autenticación, `npm audit`, y ejecución de todos los tests (backend 48 unit + 12 e2e, frontend 23).
