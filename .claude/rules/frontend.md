---
description: Reglas de frontend del proyecto (Next.js App Router + React + TypeScript + CSS Modules). Se aplica automáticamente a archivos del frontend.
paths:
  - "frontend/**"
---

# Reglas de Frontend — Next.js (App Router) + TypeScript + CSS Modules

> Precedencia: **enunciado del reto** > spec APPROVED > este archivo > lineamientos genéricos.

## Stack aprobado

- **Next.js 15** (App Router) + **React 19** + **TypeScript** (`strict: true`), puerto **3001** (`next dev -p 3001`)
- **CSS Modules** (un `.module.css` por componente/página)
- **fetch** nativo encapsulado en `lib/api-client.ts`
- **react-hook-form** + **zod** — formularios y validación en el Front
- **jwt-decode** — leer el rol del token (solo para mostrar/ocultar UI)
- **Jest** + **React Testing Library** (`next/jest`) — tests (ver `rules/testing.md`)

**Prohibido:** Vite/CRA, Pages Router, Tailwind/Bootstrap/styled-components, Redux/MobX, Axios, llamadas HTTP dentro de componentes o páginas, Server Actions/Route Handlers como proxy de la API (la API es NestJS).

## Estructura

```
frontend/src/
├── app/
│   ├── layout.tsx                 ← <AuthProvider>
│   ├── page.tsx                   ← redirige a /products o /login
│   ├── login/page.tsx
│   └── products/
│       ├── page.tsx               ← listado
│       ├── new/page.tsx           ← crear (solo admin)
│       └── [id]/
│           ├── page.tsx           ← detalle
│           └── edit/page.tsx      ← editar (solo admin)
├── components/                    ← ProductTable, ProductForm, ConfirmDialog, RequireAuth, Navbar
├── hooks/                         ← useAuth, useProducts, useCategories
├── services/                      ← auth.service.ts, products.service.ts, categories.service.ts
├── lib/                           ← api-client.ts, session.ts (localStorage), env.ts, dates.ts
└── types/                         ← product.ts, category.ts, auth.ts
```

## Arquitectura por capas

```
services → hooks → components → app/<ruta>/page.tsx
```

| Capa | Responsabilidad | Prohibido |
|------|----------------|-----------|
| `app/**/page.tsx` | Composición, layout, uso de hooks; `"use client"` cuando usa sesión | Llamadas HTTP directas, lógica de negocio |
| `components/` | Render UI, props + eventos | Llamadas HTTP, estado global |
| `hooks/` | Estado, efectos, acciones; consumen services | JSX |
| `services/` | Llamadas a la API vía `api-client` | Estado, render |
| `lib/api-client.ts` | Base URL, headers (`Authorization`, `X-Jwt-Secret` si la spec lo mantiene), parseo de errores, 401 → logout | Lógica de dominio |

## Convenciones obligatorias

- **Sesión**: token en `localStorage` (requisito del reto) gestionado SOLO por `lib/session.ts` + `useAuth()`. Nunca leer `localStorage` en otro sitio.
- Como el token vive en `localStorage`, las páginas protegidas son **Client Components**; guard `<RequireAuth>` redirige a `/login`.
- **Variables de entorno**: `NEXT_PUBLIC_API_URL` (http://localhost:3000). Todo `NEXT_PUBLIC_*` es público en el bundle: no poner secretos sin decisión explícita en la spec (trampa S2).
- **Roles en UI**: el manager no ve crear/editar/eliminar; la autorización real la aplica la API.
- **Formulario de producto**: Categoría y SubCategoría desde listas de la API; al cambiar Categoría se recargan SubCategorías y se limpia la selección (HU-E3). Campos obligatorios validados con zod y mensajes por campo.
- **Errores de la API**: mostrar `message` del backend (400 por campo, 404 "no existe", 409 UPC duplicado, 403 sin permiso).
- **Eliminar**: siempre con diálogo de confirmación; tras confirmar, refrescar listado.
- **Fechas**: mostrar en UTC ISO 8601 (o formateadas, indicando UTC) usando `lib/dates.ts`.
- Archivos: componentes `PascalCase.tsx` + `PascalCase.module.css`; hooks `useX.ts`; services `x.service.ts`.

## Patrón de llamada a la API

```ts
// lib/api-client.ts
export async function apiFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = session.getToken();
  const res = await fetch(`${env.apiUrl}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...init.headers,
    },
  });
  if (res.status === 401) session.clear();
  if (!res.ok) throw await ApiError.from(res);
  return res.status === 204 ? (undefined as T) : res.json();
}
```

## Anti-patrones prohibidos

- `fetch` en componentes/páginas (va en services vía hooks).
- Estado de sesión duplicado fuera de `useAuth()`.
- Ocultar botones como única protección de permisos.
- Hardcodear la URL de la API.
- Estilos globales fuera de `app/globals.css` (reset/variables) — el resto CSS Modules.
- Usar `any`.

## Lineamientos complementarios

`.claude/docs/lineamientos/dev-guidelines.md`.
