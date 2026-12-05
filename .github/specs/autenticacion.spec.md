---
id: SPEC-002
status: IN_PROGRESS
feature: autenticacion
created: 2026-12-04
updated: 2026-12-04
author: spec-generator
version: "1.0"
related-specs: [SPEC-001]
source: .github/requirements/hu-03-autenticacion.md
---

# Spec: Autenticación y autorización por rol (HU-03)

> **Estado:** `DRAFT` → aprobar con `status: APPROVED` antes de iniciar implementación.
> **Ciclo de vida:** DRAFT → APPROVED → IN_PROGRESS → IMPLEMENTED → DEPRECATED
> **Stack:** NestJS 11 + TypeORM + PostgreSQL 16 (API :3000) · Next.js 15 App Router (Front :3001) · Jest

---

## 1. REQUERIMIENTOS

### Descripción
Agrega el login con JWT HS256 que incluye el rol del usuario, y protege por defecto todas las rutas de la API con un guard global de autenticación y otro de roles. También crea el proyecto `frontend/` (Next.js) con pantalla de login, sesión persistida en `localStorage`, protección de rutas y logout. Es la base de seguridad de HU-02 y HU-04.

### Requerimiento de Negocio
**Como** dueño del catálogo, **quiero** que solo usuarios autenticados puedan acceder al sistema, **para** proteger la información del catálogo.

### Historias de Usuario

#### HU-03: Autenticación

```
Como:        Dueño del catálogo
Quiero:      que solo usuarios autenticados accedan al sistema
Para:        proteger la información del catálogo

Prioridad:   Must
Estimación:  M
Dependencias: SPEC-001 (tabla users y usuarios semilla)
Capa:        Ambas
```

#### Criterios de Aceptación — HU-03

**Happy Path**
```gherkin
CRITERIO-3.1: Login con credenciales válidas (contrato del reto)
  Dado que:  existe admin@prueba.local con contraseña Admin123!
  Cuando:    envío GET /auth/login?username=admin@prueba.local&password=Admin123!
  Entonces:  recibo 200 con { "accessToken": "<jwt>" }
  Y:         el JWT tiene header alg HS256 y payload { sub, username, role: "admin", iat, exp }

CRITERIO-3.2: Login desde el Front
  Dado que:  estoy en /login
  Cuando:    ingreso un usuario y contraseña válidos y envío el formulario
  Entonces:  el token queda guardado en localStorage
  Y:         soy redirigido a /products
  Y:         las peticiones siguientes llevan Authorization: Bearer <token>

CRITERIO-3.3: Sesión persistente
  Dado que:  inicié sesión
  Cuando:    recargo la página o abro una nueva pestaña
  Entonces:  sigo autenticado sin volver a iniciar sesión (mientras el token no expire)

CRITERIO-3.4: Consultar el usuario de la sesión
  Dado que:  tengo un token válido
  Cuando:    envío GET /auth/me
  Entonces:  recibo 200 con { "id", "username", "role" }

CRITERIO-3.5: Logout
  Dado que:  tengo una sesión iniciada
  Cuando:    pulso "Cerrar sesión"
  Entonces:  el token se elimina de localStorage y vuelvo a /login
```

**Error Path**
```gherkin
CRITERIO-3.6: Credenciales inválidas
  Dado que:  el usuario no existe o la contraseña es incorrecta
  Cuando:    intento iniciar sesión
  Entonces:  recibo 401 con el mismo mensaje en ambos casos: "Usuario o contraseña incorrectos"
  Y:         el Front muestra ese mensaje en el formulario

CRITERIO-3.7: Faltan parámetros de login
  Dado que:  omito username o password
  Cuando:    llamo a GET /auth/login
  Entonces:  recibo 400 indicando el campo obligatorio

CRITERIO-3.8: Petición protegida sin token o con token inválido
  Dado que:  no envío Authorization, o envío un token mal formado, firmado con otro secreto o expirado
  Cuando:    llamo a cualquier endpoint protegido (/auth/me, /products, /categories…)
  Entonces:  recibo 401

CRITERIO-3.9: Rol sin permiso
  Dado que:  tengo un token de rol manager
  Cuando:    llamo a un endpoint marcado solo para admin
  Entonces:  recibo 403 "No tiene permisos para esta operación"

CRITERIO-3.10: Sesión expirada o inválida en el Front
  Dado que:  el token guardado ya no es válido
  Cuando:    el Front recibe un 401 de la API
  Entonces:  borra la sesión y me lleva a /login
```

**Edge Case**
```gherkin
CRITERIO-3.11: Rutas protegidas del Front
  Dado que:  no tengo sesión
  Cuando:    abro /products directamente
  Entonces:  soy redirigido a /login

CRITERIO-3.12: Usuario ya autenticado entra a /login
  Dado que:  tengo una sesión válida
  Cuando:    abro /login
  Entonces:  soy redirigido a /products

CRITERIO-3.13: Header X-Jwt-Secret enviado por el cliente
  Dado que:  el cliente envía X-Jwt-Secret con cualquier valor
  Cuando:    llama a /auth/login o a un endpoint protegido
  Entonces:  la API firma y valida siempre con su propio JWT_SECRET (el header no cambia el resultado)

CRITERIO-3.14: Fuerza bruta
  Dado que:  hago más de 5 intentos de login en 1 minuto desde la misma IP
  Cuando:    envío el siguiente intento
  Entonces:  recibo 429 Too Many Requests
```

#### Trazabilidad con el PDF
| Criterio PDF | CRITERIO spec | Cubierto por |
|--------------|---------------|--------------|
| HU-03 #1 | CRITERIO-3.1 | `AuthController.login` · test e2e · decisión S1/S2 |
| HU-03 #2 | CRITERIO-3.6 | `AuthService.validate` · test unitario · decisión S5 |
| HU-03 #3 | CRITERIO-3.8 | `JwtAuthGuard` global · test e2e |
| HU-03 #4 | CRITERIO-3.2, 3.3, 3.10 | `AuthProvider`, `lib/session.ts`, `api-client` · test Front |
| HU-03 #5 | CRITERIO-3.9 | `RolesGuard` global + `@Roles()` · test unitario (se aplica a productos en HU-02) |
| HU-03 #6 | CRITERIO-3.5 | `Navbar` + `useAuth().logout` · test Front |
| DoD: login con la URL indicada | CRITERIO-3.1 | `GET /auth/login` |
| DoD: el token no expira | — | **Decisión S3** (expira a la 1 h) |
| DoD: pantallas de login y logout | CRITERIO-3.2, 3.5 | `app/login/page.tsx`, `Navbar` |
| Nota: API acepta cualquier origen | — | **Decisión S9** |

### Reglas de Negocio
1. Todas las rutas de la API requieren token salvo las marcadas con `@Public()`: `GET /auth/login`, `POST /auth/login` y, más adelante, `GET /health`.
2. El rol viaja en el JWT (`role`) y se valida en cada request contra `@Roles()`; sin `@Roles()` basta con estar autenticado.
3. El token se envía siempre en `Authorization: Bearer <token>`, en todos los métodos HTTP.
4. Las contraseñas se comparan con `bcrypt.compare` contra `users.password_hash` (SPEC-001, decisión S4).
5. Los mensajes de error de login no revelan si el usuario existe.

---

## 2. DISEÑO

### Modelos de Datos (PostgreSQL + TypeORM)

#### Tablas afectadas
| Entidad | Tabla | Cambios | Descripción |
|---------|-------|---------|-------------|
| `User` | `users` | sin cambios | Se usa la tabla y los usuarios creados en SPEC-001 |

#### Columnas
Sin cambios de esquema. No hay migración nueva.

#### Índices / Constraints / Migración
- Se usa `UQ_users_username` para buscar por `username`.

### API Endpoints (rutas exactas del reto, sin prefijo)

#### GET /auth/login?username=&password=
- **Descripción**: Login según el contrato del reto.
- **Auth**: pública (`@Public`) — throttle 5 intentos/min por IP
- **Headers**: `X-Jwt-Secret` se acepta y se ignora (decisión S2). Respuesta con `Cache-Control: no-store`.
- **Query**: `username` (string, obligatorio), `password` (string, obligatorio)
- **Response 200**:
  ```json
  { "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..." }
  ```
- **Errores**: 400 (falta username/password), 401 `"Usuario o contraseña incorrectos"`, 429

#### POST /auth/login
- **Descripción**: El mismo login con credenciales en el body. Es el que usa el Front (decisión S1).
- **Auth**: pública — mismo throttle
- **Request**:
  ```json
  { "username": "admin@prueba.local", "password": "Admin123!" }
  ```
- **Response 200**: `{ "accessToken": "..." }` (se usa 200 en vez de 201 por consistencia con el GET)
- **Errores**: 400, 401, 429

#### GET /auth/me
- **Descripción**: Datos del usuario autenticado; el Front lo usa para validar la sesión al cargar.
- **Auth**: token — **Rol**: admin, manager
- **Response 200**:
  ```json
  { "id": 1, "username": "admin@prueba.local", "role": "admin" }
  ```
- **Errores**: 401

#### Formato de errores
Formato estándar de Nest: `{ "statusCode": 401, "message": "Usuario o contraseña incorrectos", "error": "Unauthorized" }`.

### Componentes backend

| Elemento | Archivo | Responsabilidad |
|----------|---------|-----------------|
| `AuthModule` | `auth/auth.module.ts` | `JwtModule.registerAsync` (secreto y expiración desde `ConfigService`), `PassportModule`, registro de `APP_GUARD` (JwtAuthGuard → RolesGuard → ThrottlerGuard) |
| `AuthController` | `auth/auth.controller.ts` | `GET /auth/login`, `POST /auth/login`, `GET /auth/me` |
| `AuthService` | `auth/auth.service.ts` | `validateUser(username, password)` y `login(user)`; compara con un hash ficticio cuando el usuario no existe, para igualar el tiempo de respuesta |
| `JwtStrategy` | `auth/jwt.strategy.ts` | `passport-jwt` y `ExtractJwt.fromAuthHeaderAsBearerToken()`, solo HS256; `validate(payload)` → `{ id, username, role }` |
| `LoginDto` | `auth/dto/login.dto.ts` | `username` y `password` con `@IsNotEmpty` y `@IsString`; sirve para query y body |
| `UsersService` | `users/users.service.ts` | `findByUsername(username)` |
| `@Public()`, `@Roles()`, `@CurrentUser()` | `common/decorators/` | Metadatos y usuario del request |
| `JwtAuthGuard` | `common/guards/jwt-auth.guard.ts` | `AuthGuard('jwt')` que omite rutas `@Public()` |
| `RolesGuard` | `common/guards/roles.guard.ts` | 403 si `user.role` no está en `@Roles()` |
| `main.ts` | — | `ValidationPipe` global (`whitelist`, `forbidNonWhitelisted`, `transform`), CORS (decisión S9), `app.enableShutdownHooks()` |
| `env.validation.ts` | `config/` | `JWT_SECRET` **obligatorio** (mín. 32 caracteres), `JWT_EXPIRES_IN` (por defecto `1h`), `CORS_ORIGIN` (por defecto `http://localhost:3001`) |

### Diseño Frontend (Next.js App Router)

Esta HU crea el proyecto `frontend/` (Next.js 15, TypeScript strict, ESLint, CSS Modules, Jest + React Testing Library, `next dev -p 3001`).

#### Rutas / páginas
| Ruta | Archivo | Roles | Descripción |
|------|---------|-------|-------------|
| `/` | `app/page.tsx` | — | Redirige a `/products` si hay sesión, si no a `/login` |
| `/login` | `app/login/page.tsx` | pública | Formulario de login |
| `/products` | `app/products/page.tsx` | admin, manager | Página protegida provisional: navbar + "Catálogo de productos" (el listado llega en HU-02) |

#### Componentes
| Componente | Archivo | Props | Descripción |
|------------|---------|-------|-------------|
| `LoginForm` | `components/LoginForm.tsx` | `onSubmit, error, loading` | Campos usuario y contraseña con validación zod (obligatorios) y mensaje de error |
| `RequireAuth` | `components/RequireAuth.tsx` | `children, roles?` | Redirige a `/login` sin sesión; muestra "Cargando…" mientras valida |
| `Navbar` | `components/Navbar.tsx` | — | Usuario, rol y botón "Cerrar sesión" |
| `AuthProvider` | `components/AuthProvider.tsx` | `children` | Contexto de sesión (en `app/layout.tsx`) |

#### Hooks
| Hook | Archivo | Retorna |
|------|---------|---------|
| `useAuth` | `hooks/useAuth.ts` | `{ user, token, isAuthenticated, isAdmin, loading, login, logout }` |

#### Services
| Función | Archivo | Endpoint |
|---------|---------|----------|
| `authService.login(username, password)` | `services/auth.service.ts` | `POST /auth/login` |
| `authService.me()` | `services/auth.service.ts` | `GET /auth/me` |

#### Librerías internas
| Archivo | Responsabilidad |
|---------|-----------------|
| `lib/env.ts` | `NEXT_PUBLIC_API_URL` (por defecto `http://localhost:3000`) |
| `lib/session.ts` | Único acceso a `localStorage` (clave `accessToken`) |
| `lib/api-client.ts` | `apiFetch`: base URL, `Authorization: Bearer`, parseo de errores (`ApiError`); ante 401 limpia la sesión y emite un evento para que `AuthProvider` redirija |

Flujo de arranque: `AuthProvider` lee el token de `localStorage` y llama a `GET /auth/me`. Si responde 200 guarda `user`; si responde 401 limpia la sesión. Mientras tanto `loading = true`.

### Decisiones sobre requisitos en conflicto
> El usuario confirma estas decisiones al aprobar la spec. Se copian a `README.md > Supuestos y decisiones` y a `ia/README.md`.

| ID | Requisito literal del reto | Riesgo | Decisión propuesta | Justificación |
|----|----------------------------|--------|--------------------|---------------|
| S1 | Login por `GET /auth/login?username=&password=` | Las credenciales quedan en logs de servidor y proxies, en el historial del navegador y en el header Referer | Se implementa el GET exactamente como pide el reto (es el contrato evaluado), con `Cache-Control: no-store` y sin registrar la URL. Se agrega `POST /auth/login` con body, y **el Front usa el POST** | Cumple el contrato sin que la aplicación propia exponga credenciales en URLs |
| S2 | El Front envía `JWT_SECRET` en `X-Jwt-Secret` y la API firma y valida con ese valor | Cualquiera que vea el bundle del Front (`NEXT_PUBLIC_*` es público) o envíe un header propio puede **fabricar tokens de admin**: la autenticación dejaría de existir | El secreto vive **solo en la API** (`JWT_SECRET` en `backend/.env`, mínimo 32 caracteres). El header `X-Jwt-Secret` se acepta y se ignora (CORS lo permite para no romper clientes que lo envíen). El Front no conoce el secreto | Un secreto compartido con el cliente deja de ser secreto. Es la desviación más importante y se explica en la defensa |
| S3 | El token no expira | Un token robado da acceso para siempre y no hay forma de revocarlo | `JWT_EXPIRES_IN=1h` (**decidido por el usuario**). Mientras el token sea válido, la sesión persiste entre recargas gracias a `localStorage`. Al expirar, el Front redirige al login | Ventana de riesgo corta; coincide con el `JWT_EXPIRES_IN=1h` del `.env.example` entregado por el reto |
| S5 | El 401 indica si el usuario no existe o si la contraseña es incorrecta | Enumeración de usuarios | Mensaje único "Usuario o contraseña incorrectos" y comparación bcrypt también cuando el usuario no existe (tiempo constante) | Recomendación OWASP de autenticación; no da pistas a un atacante |
| S9 | La API acepta peticiones desde cualquier origen | Cualquier sitio puede llamar a la API desde el navegador de un usuario | CORS con whitelist desde `CORS_ORIGIN` (`http://localhost:3001` por defecto) | El Front funciona sin problemas de conexión y se limita la superficie |
| S10 | El token debe guardarse en `localStorage` | Un XSS podría leer el token | Se cumple. Como el token debe enviarse como `Authorization: Bearer` (decisión S6), JavaScript necesita leerlo: una cookie httpOnly no es compatible, solo-memoria pierde la sesión al recargar y `sessionStorage` tiene la misma exposición a XSS. Mitigaciones: expiración de 1 h (S3), acceso único vía `lib/session.ts`, sin `dangerouslySetInnerHTML`, y **Content-Security-Policy** y cabeceras de seguridad en `next.config.ts` | La defensa real es evitar el XSS (CSP + escapado de React) y acotar el daño (expiración corta). En producción se evaluaría un BFF con cookie httpOnly |
| S6 | En crear, editar y eliminar el token va en el body (campo `token`) | Mezcla autenticación con datos y es inconsistente con los GET | **Todas** las peticiones (GET, POST, PUT/PATCH y eliminar) envían el token en `Authorization: Bearer` (**decidido por el usuario**). `JwtAuthGuard` solo lee ese header. En HU-02 el campo `token` no forma parte de los DTOs de producto | Un único mecanismo de autenticación, estándar (RFC 6750), más simple de explicar y de testear |
| — | (no pedido) Protección contra fuerza bruta | El login es público | Throttle de 5 intentos por minuto y por IP en login (`@nestjs/throttler`) | Bajo costo y complementa a S5 |

### Arquitectura y Dependencias
- **Paquetes npm nuevos (backend):** `@nestjs/jwt`, `@nestjs/passport`, `passport`, `passport-jwt`, `@types/passport-jwt` (dev), `@nestjs/throttler`, `supertest` y `@types/supertest` (dev, si no están).
- **Paquetes npm nuevos (frontend):** `next@15`, `react@19`, `react-dom@19`, `zod`, `react-hook-form`, `@hookform/resolvers`, `jwt-decode` (opcional), y en dev `jest`, `jest-environment-jsdom`, `@testing-library/react`, `@testing-library/jest-dom`, `@testing-library/user-event`, `@types/jest`.
- **Módulos Nest:** `AuthModule` (nuevo), `UsersModule` (ahora exporta `UsersService`), `ThrottlerModule`. Se registran en `AppModule`.
- **Variables de entorno:**
  - `backend/.env` y `.env.example`: `JWT_SECRET` (≥ 32 caracteres, valor de demo), `JWT_EXPIRES_IN=1h`, `CORS_ORIGIN=http://localhost:3001`, `PORT=3000`.
  - `frontend/.env` y `.env.example`: `NEXT_PUBLIC_API_URL=http://localhost:3000`. **No** se define `NEXT_PUBLIC_JWT_SECRET` (S2).

### Notas de Implementación
- El orden de los `APP_GUARD` importa: primero `ThrottlerGuard`, luego `JwtAuthGuard` y por último `RolesGuard`.
- `JwtStrategy` debe fijar `algorithms: ['HS256']` y `ignoreExpiration: false`.
- No registrar el query string de `/auth/login`. Si se agrega un logger de requests, debe redactar `password`.
- El seed (SPEC-001) no depende de `JWT_SECRET`. La validación de entorno debe exigirlo solo al arrancar la API, no al ejecutar `npm run seed` ni las migraciones (usar un validador separado o hacer `JWT_SECRET` obligatorio solo en `AuthModule`).
- En el Front, `localStorage` solo existe en el navegador: las páginas con sesión son Client Components y `lib/session.ts` debe proteger el acceso con `typeof window !== 'undefined'`.
- La página `/products` es un marcador de posición; HU-02 la reemplaza con el listado.

---

## 3. LISTA DE TAREAS

> Marcar `[x]` al completar. El Orchestrator monitorea este checklist.

### Base de datos
- [x] Sin cambios de esquema (verificar que no haga falta migración)

### Backend
- [x] `UsersService.findByUsername`
- [x] Decoradores `@Public`, `@Roles`, `@CurrentUser`
- [x] `JwtStrategy`, `JwtAuthGuard`, `RolesGuard`, `ThrottlerGuard` como `APP_GUARD`
- [x] `AuthService` (validación con tiempo constante y firma del token)
- [x] `AuthController` con `GET /auth/login`, `POST /auth/login` y `GET /auth/me`
- [x] `main.ts`: `ValidationPipe` global, CORS con `CORS_ORIGIN`
- [x] Validación de entorno: `JWT_SECRET`, `JWT_EXPIRES_IN`, `CORS_ORIGIN`, sin romper `seed` ni migraciones
- [x] `backend/.env.example` actualizado
- [x] Verificado con curl: login 200 (GET y POST), 400, 401, `/auth/me` 200 y 401, header `X-Jwt-Secret` ignorado, 429 al sexto intento

### Tests Backend (Jest)
- [x] `auth.service.spec.ts`: usuario válido → token con rol; contraseña incorrecta y usuario inexistente → mismo 401
- [x] `roles.guard.spec.ts`: sin `@Roles` → pasa; admin en ruta admin → pasa; manager en ruta admin → 403
- [x] `jwt-auth.guard.spec.ts`: ruta `@Public` → pasa sin token
- [x] `test/auth.e2e-spec.ts`: GET y POST login 200, 400, 401; `/auth/me` sin token 401, con token de otro secreto 401, con token válido 200

### Frontend
- [x] Crear proyecto Next.js 15 en `frontend/` (TypeScript strict, ESLint, CSS Modules, Jest + RTL, puerto 3001)
- [x] `lib/env.ts`, `lib/session.ts`, `lib/api-client.ts`
- [x] `services/auth.service.ts`
- [x] `AuthProvider` + `useAuth`
- [x] `LoginForm`, `RequireAuth`, `Navbar` con sus CSS Modules
- [x] Páginas `/`, `/login`, `/products` (provisional)
- [x] `next.config.ts`: Content-Security-Policy y cabeceras de seguridad (`X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options`) — decisión S10
- [x] `frontend/.env.example`
- [ ] Verificado en el navegador: login admin y manager, recarga mantiene la sesión, logout, acceso directo a `/products` sin sesión

### Tests Frontend (Jest + RTL)
- [x] `LoginForm`: valida campos obligatorios; muestra el error de la API
- [x] `useAuth` / `AuthProvider`: login guarda el token; logout lo borra; 401 en `/auth/me` limpia la sesión
- [x] `RequireAuth`: sin sesión redirige a `/login`

### QA y entrega
- [x] `/gherkin-case-generator`
- [x] `/risk-identifier`
- [x] Decisiones S1, S2, S3, S5, S6, S9, S10 y el throttle copiadas a `README.md > Supuestos y decisiones`
- [x] README: cómo levantar el Front y ejemplo de login con curl
- [x] Prompt/plan registrado en `ia/` (aceptado / modificado / descartado)
- [x] Commit(s) Conventional Commits en inglés
- [ ] Actualizar estado spec: `status: IMPLEMENTED`
