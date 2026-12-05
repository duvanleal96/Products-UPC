---
name: implement-frontend
description: Implementa un feature completo en el frontend. Requiere spec con status APPROVED en .github/specs/.
argument-hint: "<nombre-feature>"
---

# Implement Frontend

## Prerequisitos
1. Leer spec: `.github/specs/<feature>.spec.md` — Diseño Frontend y Decisiones
2. Leer stack y arquitectura: `.claude/rules/frontend.md`
3. Leer plantillas: `.claude/skills/implement-frontend/templates/`
4. Leer contexto del reto: `.github/requirements/00-contexto-prueba.md`

## Orden de implementación
```
types → services (lib/api-client) → hooks → components → app/<ruta>/page.tsx
```

| Capa | Responsabilidad |
|------|-----------------|
| **Services** | Llamadas HTTP al backend — sin estado, sin lógica de negocio |
| **Hooks / State** | Estado local, efectos, acciones — consume services |
| **Components** | UI reutilizable — recibe props, emite eventos |
| **app/**/page.tsx** | Composición final — layout + rutas (App Router) |

## Patrones obligatorios
- Sesión: SÓLO `useAuth()` + `lib/session.ts` (token en localStorage)
- API URL: `NEXT_PUBLIC_API_URL`, nunca hardcodeada
- Token / headers: según `lib/api-client.ts` y la sección Decisiones de la spec
- Estilos: ÚNICAMENTE CSS Modules
- Páginas con sesión: `"use client"` + `<RequireAuth>`

Ver patrones específicos en `.claude/rules/frontend.md`.

## Verificación antes de reportar
- `npm run build` y `npm run lint` sin errores
- Probar el flujo en el navegador con admin y con manager

## Restricciones
- Solo `frontend/` (o equivalente del proyecto). No tocar `backend/`.
- No generar tests (responsabilidad de `test-engineer-frontend`).
