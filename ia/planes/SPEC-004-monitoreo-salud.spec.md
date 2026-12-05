---
id: SPEC-004
status: IMPLEMENTED
feature: monitoreo-salud
created: 2026-12-04
updated: 2026-12-04
author: spec-generator
version: "1.0"
related-specs: [SPEC-001, SPEC-002]
source: .github/requirements/hu-extras.md (HU-E2)
---

# Spec: Monitoreo de salud y API en docker-compose (HU-E2)

> **Estado:** `DRAFT` → aprobar con `status: APPROVED` antes de iniciar implementación.
> **Ciclo de vida:** DRAFT → APPROVED → IN_PROGRESS → IMPLEMENTED → DEPRECATED
> **Stack:** NestJS 11 + TypeORM + PostgreSQL 16 (API :3000) · Docker Compose v2

---

## 1. REQUERIMIENTOS

### Descripción
Agrega `GET /health`, que informa el estado de la API y de la conexión a PostgreSQL. Además empaqueta la API en una imagen Docker y la añade al `docker-compose.yml` como servicio `api`, cuyo healthcheck usa `/health`. Así el evaluador puede levantar la base de datos y la API con un solo comando.

### Requerimiento de Negocio
**Como** operador del sistema, **quiero** un endpoint que indique el estado de la API y de la base de datos, **para** detectar fallas rápidamente.
- Endpoint `/health` que reporta el estado de la API y de la conexión a la base de datos.
- Usado como healthcheck en docker-compose.

### Historias de Usuario

#### HU-E2: Monitoreo de salud

```
Como:        Operador del sistema
Quiero:      un endpoint que indique el estado de la API y de la base de datos
Para:        detectar fallas rápidamente

Prioridad:   Extra
Estimación:  S
Dependencias: SPEC-001 (migraciones y seed), SPEC-002 (@Public y guards globales)
Capa:        Backend + infraestructura
```

#### Criterios de Aceptación — HU-E2

**Happy Path**
```gherkin
CRITERIO-E2.1: Sistema sano
  Dado que:  la API y PostgreSQL están funcionando
  Cuando:    envío GET /health sin token
  Entonces:  recibo 200 con { "status": "ok", "info": { "database": { "status": "up" } }, ... }

CRITERIO-E2.2: Healthcheck en docker-compose
  Dado que:  ejecuto docker compose up -d --build
  Cuando:    los contenedores arrancan
  Entonces:  el servicio api espera a que db esté healthy, aplica las migraciones y arranca
  Y:         docker compose ps muestra api como (healthy) gracias a GET /health

CRITERIO-E2.3: Carga inicial dentro de Docker
  Dado que:  los servicios db y api están healthy
  Cuando:    ejecuto docker compose exec api npm run seed:prod
  Entonces:  se carga el CSV con el mismo resumen que en local (5 / 17 / 109)
```

**Error Path**
```gherkin
CRITERIO-E2.4: Base de datos caída
  Dado que:  PostgreSQL no responde
  Cuando:    envío GET /health
  Entonces:  recibo 503 con { "status": "error", "error": { "database": { "status": "down" } }, ... }
  Y:         el healthcheck de docker marca api como (unhealthy)
```

**Edge Case**
```gherkin
CRITERIO-E2.5: Sin datos sensibles
  Dado que:  envío GET /health
  Cuando:    la API responde (sana o no)
  Entonces:  la respuesta no incluye versiones, cadenas de conexión ni mensajes internos de error

CRITERIO-E2.6: Sin límite de login
  Dado que:  el healthcheck consulta /health cada pocos segundos
  Cuando:    pasan varios minutos
  Entonces:  /health nunca responde 429 (no está sujeto al límite de intentos de login)
```

#### Trazabilidad con el PDF
| Criterio PDF | CRITERIO spec | Cubierto por |
|--------------|---------------|--------------|
| HU-E2: endpoint `/health` con estado de API y DB | CRITERIO-E2.1, E2.4, E2.5 | `HealthController` + `@nestjs/terminus` |
| HU-E2: usado como healthcheck en docker-compose | CRITERIO-E2.2 | Servicio `api` en `docker-compose.yml` |

### Reglas de Negocio
1. `/health` es público (`@Public()`) y no requiere token.
2. La comprobación de base de datos es un `SELECT 1` con un tiempo límite de 3 s.
3. 200 si todo está bien; 503 si alguna dependencia falla.

---

## 2. DISEÑO

### Modelos de Datos (PostgreSQL + TypeORM)
Sin cambios de esquema.

### API Endpoints

#### GET /health
- **Auth**: pública (`@Public`)
- **Response 200**:
  ```json
  { "status": "ok", "info": { "database": { "status": "up" } }, "error": {}, "details": { "database": { "status": "up" } } }
  ```
- **Response 503**:
  ```json
  { "status": "error", "info": {}, "error": { "database": { "status": "down" } }, "details": { "database": { "status": "down" } } }
  ```
  El mensaje interno del indicador no se expone; solo `status: "down"`.

### Componentes backend
| Elemento | Archivo | Responsabilidad |
|----------|---------|-----------------|
| `HealthModule` | `health/health.module.ts` | Importa `TerminusModule` |
| `HealthController` | `health/health.controller.ts` | `@Public() @Get('health')` con `TypeOrmHealthIndicator.pingCheck('database', { timeout: 3000 })` |
| Scripts de producción | `package.json` | `migration:run:prod` (`typeorm -d dist/database/data-source.js migration:run`) y `seed:prod` (`node dist/seed/seed.command.js`), sin `ts-node` |

### Infraestructura

#### `backend/Dockerfile` (multi-stage)
1. **build**: `node:22-alpine`, `npm ci`, `npm run build`.
2. **runtime**: `node:22-alpine`, `npm ci --omit=dev`, copia `dist/`, usuario no root (`node`), `EXPOSE 3000`.
3. **Comando**: `npm run migration:run:prod && node dist/main.js`.
- `backend/.dockerignore`: `node_modules`, `dist`, `coverage`, `.env`, `test`.

#### Servicio `api` en `docker-compose.yml`
```yaml
api:
  build: ./backend
  container_name: prueba-upc-api
  restart: unless-stopped
  depends_on:
    db:
      condition: service_healthy
  environment:
    DATABASE_URL: postgresql://${POSTGRES_USER:-prueba}:${POSTGRES_PASSWORD:-prueba123}@db:5432/${POSTGRES_DB:-productos_upc}
    CSV_PATH: /data/productos.csv
    SEED_ADMIN_PASSWORD: ${SEED_ADMIN_PASSWORD:-Admin123!}
    SEED_MANAGER_PASSWORD: ${SEED_MANAGER_PASSWORD:-Manager123!}
    JWT_SECRET: ${JWT_SECRET:-demo-only-change-me-upc-catalog-jwt-secret-2026!}
    JWT_EXPIRES_IN: ${JWT_EXPIRES_IN:-1h}
    CORS_ORIGIN: ${CORS_ORIGIN:-http://localhost:3001}
  ports:
    - "3000:3000"
  volumes:
    - ./data:/data:ro
  healthcheck:
    test: ["CMD", "wget", "-qO-", "http://localhost:3000/health"]
    interval: 10s
    timeout: 5s
    retries: 5
    start_period: 20s
```

### Diseño Frontend
No aplica. El Front se sigue ejecutando con `npm run dev` (ver decisiones).

### Decisiones sobre requisitos en conflicto
> El usuario confirma estas decisiones al aprobar la spec. Se copian a `README.md > Supuestos y decisiones` y a `ia/README.md`.

| ID | Requisito / situación | Riesgo | Decisión propuesta | Justificación |
|----|-----------------------|--------|--------------------|---------------|
| E2.a | "Usado como healthcheck en docker-compose" exige que la API corra en Docker | Con dos formas de arrancar, el evaluador podría confundirse | La API se añade a `docker-compose.yml`. Se documentan las dos opciones: **todo con Docker** (`docker compose up -d --build`) o **API local** (`docker compose up -d db` + `npm run start:dev`) | Cumple el criterio y facilita la evaluación; el desarrollo local sigue igual |
| E2.b | ¿Ejecutar la carga del CSV al arrancar el contenedor? | Si se ejecuta en cada arranque, los productos eliminados desde la app volverían a aparecer tras un reinicio | Al arrancar se aplican **solo las migraciones**. La carga se ejecuta a demanda: `docker compose exec api npm run seed:prod` | Las migraciones son seguras de repetir; recargar el CSV automáticamente desharía cambios del usuario |
| E2.c | `/health` público | Expone información del sistema a cualquiera | Público pero mínimo: solo `status` up/down, sin versiones, hosts ni mensajes de error | Los orquestadores necesitan consultarlo sin credenciales |
| E2.d | Dockerizar también el Front | Más alcance y tiempo de build | **No** se dockeriza el Front (fuera del alcance de HU-E2) | El criterio solo pide el healthcheck de la API |
| E2.e | Secretos en `docker-compose.yml` | Valores de demo visibles en el repositorio | Se usan variables con valores por defecto de demo (`${JWT_SECRET:-...}`), que se pueden sobrescribir desde `.env` | El reto exige levantar sin configurar nada; en producción se inyectarían desde un gestor de secretos |

### Arquitectura y Dependencias
- **Paquetes npm nuevos:** `@nestjs/terminus` (versión compatible con Nest 11 y CommonJS).
- **Módulos Nest:** `HealthModule` registrado en `AppModule`.
- **Variables de entorno:** ninguna nueva.

### Notas de Implementación
- `ThrottlerGuard` es global: verificar que `/health` no consuma el límite de login (el límite estricto solo aplica a `/auth/login`). Si hace falta, usar `@SkipThrottle()`.
- El `AllExceptionsFilter` no debe convertir el 503 de Terminus (es una `HttpException`) en 500.
- Si el cuerpo 503 por defecto de Terminus incluye el mensaje interno del error, mapearlo para exponer solo `status: "down"`.
- `data-source.ts` usa `__dirname` para las migraciones, así que funciona tanto con `.ts` como con `dist/*.js`.
- `bcrypt` es nativo: el `npm ci` de la etapa runtime debe ejecutarse en la misma imagen base (alpine) que en ejecución.

---

## 3. LISTA DE TAREAS

### Backend
- [x] `@nestjs/terminus` + `HealthModule` + `HealthController` (público, sin throttle)
- [x] Scripts `migration:run:prod` y `seed:prod`
- [x] Verificado con curl: 200 con la base arriba, 503 con la base detenida, sin token, sin 429 tras muchas llamadas

### Infraestructura
- [x] `backend/Dockerfile` multi-stage con usuario no root
- [x] `backend/.dockerignore`
- [x] Servicio `api` en `docker-compose.yml` con `depends_on: service_healthy` y healthcheck
- [x] Verificado: `docker compose up -d --build` → db y api `(healthy)`; `docker compose exec api npm run seed:prod` → 5 / 17 / 109; login desde el Front local contra la API en Docker

### Tests Backend (Jest)
- [x] `health.controller.spec.ts`: base arriba → ok; indicador que falla → 503 sin detalle interno
- [x] `test/health.e2e-spec.ts`: `/health` sin token no responde 401

### QA y entrega
- [x] README: opción "todo con Docker", healthcheck y carga dentro del contenedor
- [x] Decisiones E2.a–E2.e en `README.md > Supuestos y decisiones`
- [x] Prompt/plan registrado en `ia/`
- [x] Commit(s) Conventional Commits en inglés
- [x] Actualizar estado spec: `status: IMPLEMENTED`
