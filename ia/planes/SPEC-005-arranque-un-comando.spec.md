---
id: SPEC-005
status: IMPLEMENTED
feature: arranque-un-comando
created: 2026-12-04
updated: 2026-12-04
author: spec-generator
version: "1.0"
related-specs: [SPEC-001, SPEC-004]
source: Entregables del PDF (README y facilidad para levantar el proyecto) + decisión S12 sobre los archivos .env
---

# Spec: Arranque completo con un comando y sin `.env` en el repositorio

> **Estado:** `DRAFT` → aprobar con `status: APPROVED` antes de iniciar implementación.
> **Ciclo de vida:** DRAFT → APPROVED → IN_PROGRESS → IMPLEMENTED → DEPRECATED
> **Stack:** NestJS 11 (API :3000) · Next.js 15 (Front :3001) · PostgreSQL 16 · Docker Compose v2

---

## 1. REQUERIMIENTOS

### Descripción
El evaluador debe poder levantar todo el proyecto sin configurar nada y sin que el repositorio incluya archivos `.env`. Para eso, el Front se empaqueta en Docker y la carga del CSV se ejecuta automáticamente al arrancar la API **solo si el catálogo está vacío**. Con `docker compose up -d --build` quedan funcionando la base de datos, la API con datos y el Front. Esta spec cambia las decisiones E2.b y E2.d de SPEC-004.

### Requerimiento de Negocio
Del apartado de entregables del PDF: *"Variables de entorno: incluye tu archivo .env en el repositorio para que el evaluador pueda levantar el proyecto sin configurar nada."* El objetivo (levantar sin configurar nada) se cumple sin subir `.env` (decisión S12).

### Historias de Usuario

#### HU-OPS: Arranque con un comando

```
Como:        Evaluador de la prueba
Quiero:      levantar base de datos, API con datos y Front con un solo comando
Para:        probar la solución sin configurar nada

Prioridad:   Must (criterio "README y facilidad para levantar el proyecto")
Estimación:  S
Dependencias: SPEC-001 (seed), SPEC-004 (API en Docker)
Capa:        Infraestructura + Backend (seed condicional)
```

#### Criterios de Aceptación

**Happy Path**
```gherkin
CRITERIO-5.1: Primer arranque
  Dado que:  clono el repositorio (sin archivos .env) y no existe el volumen de datos
  Cuando:    ejecuto docker compose up -d --build
  Entonces:  db, api y web quedan (healthy)
  Y:         la API aplicó las migraciones y cargó el CSV (5 categorías, 17 subcategorías, 109 productos, 2 usuarios)
  Y:         en http://localhost:3001 puedo iniciar sesión con admin@prueba.local / Admin123!

CRITERIO-5.2: Reinicio no recarga el catálogo
  Dado que:  el catálogo ya tiene productos y eliminé uno desde la aplicación
  Cuando:    reinicio los contenedores (docker compose restart o down/up sin -v)
  Entonces:  la carga automática se omite y el producto eliminado no reaparece
  Y:         el log de la API indica "Catalog already loaded, skipping initial load"

CRITERIO-5.3: Carga manual sigue disponible
  Dado que:  los servicios están en marcha
  Cuando:    ejecuto docker compose exec api npm run seed:prod
  Entonces:  se ejecuta la carga completa e idempotente de SPEC-001
```

**Error Path**
```gherkin
CRITERIO-5.4: Falla la carga automática
  Dado que:  el CSV no está disponible dentro del contenedor
  Cuando:    arranca la API con el catálogo vacío
  Entonces:  el contenedor termina con error y un mensaje claro en el log (no arranca la API sin datos en silencio)
```

**Edge Case**
```gherkin
CRITERIO-5.5: Desarrollo local sin .env subido
  Dado que:  quiero ejecutar la API fuera de Docker
  Cuando:    copio backend/.env.example a backend/.env
  Entonces:  npm run start:dev funciona con los valores de demo

CRITERIO-5.6: .env.example del reto copiado tal cual
  Dado que:  el evaluador ejecuta cp .env.example .env en la raíz (como indica el README original del reto)
  Cuando:    levanta docker compose
  Entonces:  la API arranca (el JWT_SECRET del .env.example raíz tiene al menos 32 caracteres)
```

### Reglas de Negocio
1. La carga automática solo corre cuando `products` no tiene filas; nunca sobrescribe ni repone datos existentes.
2. Ningún archivo `.env` se versiona; los `.env.example` documentan todas las variables con valores de demo.
3. El Front no conoce secretos: solo `NEXT_PUBLIC_API_URL`, fijado en la build de la imagen.

---

## 2. DISEÑO

### Modelos de Datos
Sin cambios.

### Backend
| Elemento | Archivo | Cambio |
|----------|---------|--------|
| `SeedService.isCatalogEmpty()` | `seed/seed.service.ts` | `SELECT EXISTS (SELECT 1 FROM products)` |
| `seed.command.ts` | `seed/seed.command.ts` | Acepta `--if-empty`: si el catálogo tiene productos, registra "Catalog already loaded, skipping initial load" y sale con código 0; si no, ejecuta `run()` |
| Script | `package.json` | `seed:prod:if-empty` → `node dist/seed/seed.command.js --if-empty` |
| `Dockerfile` | `backend/Dockerfile` | `CMD`: `migration:run:prod && seed:prod:if-empty && node dist/main.js` |

### Frontend
| Elemento | Archivo | Cambio |
|----------|---------|--------|
| `next.config.ts` | — | `output: 'standalone'` (imagen pequeña, `node server.js`) |
| `frontend/Dockerfile` | nuevo | Multi-stage `node:22-alpine`: `npm ci` → `next build` con `ARG NEXT_PUBLIC_API_URL=http://localhost:3000` → runtime con `.next/standalone`, `.next/static` y `public`, usuario no root, `PORT=3001`, `HOSTNAME=0.0.0.0` |
| `frontend/.dockerignore` | nuevo | `node_modules`, `.next`, `coverage`, `.env*` (excepto ejemplo), `src/__tests__` |

La URL de la API se fija en la build porque el navegador del evaluador llama a `http://localhost:3000` (puerto publicado de la API), no a la red interna de Docker.

### Servicio `web` en `docker-compose.yml`
```yaml
web:
  build:
    context: ./frontend
    args:
      NEXT_PUBLIC_API_URL: ${NEXT_PUBLIC_API_URL:-http://localhost:3000}
  container_name: prueba-upc-web
  restart: unless-stopped
  depends_on:
    api:
      condition: service_healthy
  ports:
    - "3001:3001"
  healthcheck:
    test: ["CMD", "wget", "-qO-", "http://localhost:3001/login"]
    interval: 10s
    timeout: 5s
    retries: 5
    start_period: 15s
```
El `start_period` del servicio `api` sube a 40 s para cubrir la primera carga.

### Configuración (`.env`)
- `.gitignore` raíz y del Front: ignorar `.env` y `.env.*`, permitir `.env.example` (ya aplicado).
- `.env.example` raíz: `JWT_SECRET` de demo con ≥ 32 caracteres y comentario explicativo (**cambio manual del usuario**: el agente no tiene permiso sobre `.env*`).

### Diseño Frontend (UI)
Sin cambios de pantallas.

### Decisiones sobre requisitos en conflicto
> El usuario confirma estas decisiones al aprobar la spec. Se copian a `README.md > Supuestos y decisiones` y a `ia/README.md`.

| ID | Requisito literal del reto | Riesgo | Decisión propuesta | Justificación |
|----|----------------------------|--------|--------------------|---------------|
| S12 | "Incluye tu archivo `.env` en el repositorio para que el evaluador pueda levantar el proyecto sin configurar nada" | Versionar `.env` normaliza una de las causas más comunes de filtración de credenciales; basta un descuido para subir un secreto real | **No** se versionan `.env`. Se versionan `.env.example` con valores de demo y el proyecto se levanta **sin configurar nada** con `docker compose up -d --build` (valores por defecto en el compose y en el Front) | Se cumple el objetivo del requisito (cero configuración) sin la mala práctica (**decidido por el usuario**) |
| E2.b′ | (cambia E2.b de SPEC-004) Carga solo a demanda | El evaluador debía ejecutar un comando extra | Carga automática al arrancar **solo si el catálogo está vacío**; la carga manual sigue disponible | Primer arranque con datos; los reinicios nunca reponen productos eliminados |
| E2.d′ | (cambia E2.d de SPEC-004) Front fuera de Docker | El evaluador necesitaba Node y dos terminales | El Front también corre en Docker (`web`) con build `standalone` | Un único comando levanta todo |
| — | `.env.example` raíz entregado por el reto con `JWT_SECRET=cambia-este-secreto` | Si el evaluador lo copia a `.env`, la API (que exige ≥ 32 caracteres) no arranca en Docker | Reemplazar por un valor de demo de ≥ 32 caracteres con comentario | Evita que seguir el README original rompa el arranque |

### Arquitectura y Dependencias
- Sin paquetes npm nuevos.
- Imágenes: `prueba-upc-api`, `prueba-upc-web` (ambas `node:22-alpine`).

### Notas de Implementación
- `--if-empty` no debe ocultar errores: si la consulta o la carga fallan, el proceso sale con código ≠ 0 y el contenedor no arranca la API (criterio 5.4).
- Con `output: 'standalone'`, `npm run start` local deja de funcionar igual; mantener `next start -p 3001` para desarrollo verificando que sigue funcionando, o documentar `node .next/standalone/server.js`.
- La CSP de `next.config.ts` usa `NEXT_PUBLIC_API_URL` en build: el `ARG` debe estar disponible antes de `next build`.
- No ejecutar `docker compose down -v` sin avisar: borra los datos.

---

## 3. LISTA DE TAREAS

### Backend
- [x] `SeedService.isCatalogEmpty()` y flag `--if-empty` en `seed.command.ts`
- [x] Script `seed:prod:if-empty` y `CMD` del Dockerfile
- [x] `start_period` del healthcheck de `api` a 40 s

### Frontend / Infraestructura
- [x] `output: 'standalone'` en `next.config.ts`
- [x] `frontend/Dockerfile` y `frontend/.dockerignore`
- [x] Servicio `web` en `docker-compose.yml`

### Verificación
- [x] Primer arranque desde cero (proyecto compose temporal o volumen nuevo, sin tocar el volumen actual): db, api y web `(healthy)`; 109 productos; login en el Front
- [x] Reinicio: log "Catalog already loaded, skipping initial load" y sin reposición de productos
- [x] `npm run build`, `npm test` y `npm run test:e2e` siguen en verde en backend y frontend

### Tests
- [x] `seed.command` / `SeedService.isCatalogEmpty`: catálogo vacío → ejecuta la carga; con productos → la omite

### Entrega
- [x] README: arranque con un comando como opción principal; sin `.env` en el repo; decisión S12, E2.b′ y E2.d′
- [x] Cambio manual del `.env.example` raíz (usuario)
- [x] Prompt/plan registrado en `ia/`
- [x] Commit(s) Conventional Commits en inglés
- [x] Actualizar estado spec: `status: IMPLEMENTED`
