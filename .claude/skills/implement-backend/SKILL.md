---
name: implement-backend
description: Implementa un feature completo en el backend. Requiere spec con status APPROVED en .github/specs/.
argument-hint: "<nombre-feature>"
---

# Implement Backend

## Prerequisitos
1. Leer spec: `.github/specs/<feature>.spec.md` — sección 2 (modelos, endpoints)
2. Leer stack y arquitectura: `.claude/rules/backend.md` y `.claude/rules/database.md`
3. Leer patrones: `.claude/skills/implement-backend/patterns.ts`
4. Leer contexto del reto: `.github/requirements/00-contexto-prueba.md`

## Orden de implementación
```
entities + migración → DTOs → repository → service → controller → registrar en @Module / AppModule
```

| Capa | Responsabilidad |
|------|-----------------|
| **Entities / DTOs** | TypeORM entity; `Create*Dto`, `Update*Dto` (PartialType), `*ResponseDto` |
| **Repositories** | `Repository<T>` vía `@InjectRepository` — queries sin lógica |
| **Services** | Reglas de negocio — lanza excepciones HTTP de Nest |
| **Controllers** | Rutas exactas del reto, `@Roles`/`@Public`, delegar al service |

## Patrón de DI (obligatorio)
- DI por constructor de NestJS; nunca `new`
- Cada feature en su `@Module`; exportar solo lo que otros módulos consumen

Ver patrones específicos del stack en `.claude/rules/backend.md`.

## Reglas
Ver `.claude/rules/backend.md` — contrato HTTP, naming, errores, fechas ISO.

## Verificación antes de reportar
- `npm run build` y `npm run lint` sin errores
- `npm run migration:run` aplica limpio sobre la base del docker-compose
- Probar al menos un request por endpoint con curl (incluido 401/403)

## Restricciones
- Solo `backend/` (o equivalente del proyecto). No tocar `frontend/`.
- No generar tests (responsabilidad de `test-engineer-backend`).
