# Uso de IA en la prueba técnica

## Herramientas

| Herramienta | Uso |
|-------------|-----|
| **Claude Code** (VS Code, modelo Claude Opus) | Análisis del enunciado y del CSV, adaptación del framework ASDD, generación de specs, implementación y tests |
| **ASDD — Agent Spec-Driven Development** (`.claude/`) | Flujo: requerimiento → spec aprobada por mí → implementación por agentes (backend, frontend, DB) → tests → QA |

## Cómo se trabajó

1. La IA leyó el PDF, el README, el `docker-compose.yml` y analizó `data/productos.csv` con un script (detectó 20 filas problemáticas).
2. Se convirtió el enunciado en requerimientos ASDD (`.github/requirements/`), incluyendo una lista de **requisitos en conflicto** (S1–S11 seguridad, D1–D4 datos).
3. Se adaptó el framework ASDD (plantilla FastAPI/MongoDB/React-Vite) al stack obligatorio NestJS + Next.js + PostgreSQL.
4. Por cada historia: la IA genera una spec `DRAFT` con decisiones propuestas → **yo reviso y apruebo** → los agentes implementan → tests → QA.
5. Cada paso se commitea por separado con Conventional Commits en inglés.

## Registro de decisiones sobre lo generado por la IA

| # | Qué propuso la IA | Resultado | Por qué |
|---|-------------------|-----------|---------|
| 1 | Copiar `.claude/` y `.github/` (Copilot) del ASDD | **Modificado**: solo `.claude/` | Solo se usa Claude Code; la config de Copilot sería ruido |
| 2 | Mantener `bypassPermissions` del ASDD original | **Descartado** → `acceptEdits` | No dar a los agentes ejecución sin confirmación |
| 3 | TypeORM como ORM y CSS Modules en el Front | **Aceptado** | Integración oficial con NestJS; cero configuración en Next.js |
| 4 | Mensajes de commit en español | **Modificado** → inglés | Decisión propia: todo el historial en inglés |
| 5 | Commit con la identidad git global | **Modificado** → identidad local del repo (`duvanleal96`) | La cuenta de entrega es la personal |
| 6 | Push hecho por la IA | **Modificado**: primero manual; luego yo quité la regla `Bash(git push *)` para que la IA suba commits cuando se lo pida | Agilidad durante la prueba; el push sigue siendo solo a pedido explícito. Claude Code bloqueó que la IA quitara la regla por sí misma (no puede ampliar sus propios permisos), así que el cambio lo hice yo |
| 7 | Spec HU-01: UPC como texto `char(12)` en lugar de numérico (D1) | **Aceptado** | Un numérico pierde el cero de `010433218194` |
| 8 | Spec HU-01: cargar filas válidas y registrar las inválidas en `import_errors` (D4) | **Aceptado** | Ningún registro se pierde sin violar las reglas de negocio |
| 9 | Spec HU-01: contraseñas con bcrypt en vez de legibles (S4) | **Aceptado** | Texto plano es un riesgo de seguridad; se documenta la desviación |
| 10 | Spec HU-01: carga solo por comando, sin `POST /load` público (S11) | **Aceptado** | El enunciado lo permite y evita un endpoint destructivo sin auth |
| 11 | Agente backend: `@nestjs/cli@latest` generó Nest 12 (ESM, Vitest, oxlint) | **Modificado por el propio agente**: regeneró con Nest 11 + Jest | Las reglas del proyecto fijan Nest 11 + Jest; el agente detectó el conflicto en vez de seguir |
| 12 | Agente backend: instaló `@nestjs/config@12` | **Corregido por mí** → `@nestjs/config@4` | La v12 es solo ESM: los tests no cargaban y la API no arrancaría en Node 20 (en Node 25 funcionaba por casualidad) |
| 13 | Agente backend: afirmó que `backend/dist` estaba ignorado | **Corregido** → `.gitignore` con patrones no anclados | `/dist` solo ignoraba la raíz; se habrían subido artefactos de build |
| 14 | Agente backend: registraba advertencias antes del último filtro de rechazo | **Corregido** | Una fila podía quedar como REJECTED y WARNING a la vez |
| 15 | Agente de tests: 38 tests unitarios | **Aceptado con ajustes** (formato Prettier y tipado de un mock) | El agente no puede ejecutar comandos; al correrlos aparecieron errores de lint |
| 16 | Spec HU-03: secreto JWT solo en la API e ignorar `X-Jwt-Secret` (S2) | **Aceptado** | Con el diseño del reto cualquiera podría fabricar un token de admin |
| 17 | Spec HU-03: expiración del token de 8 h (S3) | **Modificado** → 1 h | Decisión mía: ventana de riesgo más corta, igual al `.env.example` del reto |
| 18 | Spec HU-03: token en `localStorage` (S10) | **Aceptado tras discutirlo**: pedí analizarlo; como el token debe ir en `Authorization: Bearer`, una cookie httpOnly no sirve. Se añadió CSP como mitigación | Con Bearer, JavaScript necesita leer el token; la defensa real es prevenir XSS y acotar la expiración |
| 19 | Spec HU-03: token en el header para todos los métodos, no en el body (S6) | **Aceptado y reforzado**: decidí que siempre vaya en `Authorization: Bearer` | Un solo mecanismo estándar (RFC 6750) |
| 20 | Spec HU-03: GET de login exacto + POST para el Front (S1), mensaje 401 único (S5), CORS restringido (S9), límite de intentos | **Aceptado** | Cumple el contrato evaluado sin exponer credenciales ni permitir enumeración de usuarios |
| 21 | Agentes backend y frontend de HU-03 en paralelo | **Aceptado con correcciones**: el `.gitignore` de Next ignoraba `.env.example`; `postcss` vulnerable dentro de Next 15 (forcé 8.5.34 con `overrides`, `npm audit` 0); quité `jwt-decode` sin uso | Revisé el código e hice la prueba de integración API + Front con curl |
| 22 | El agente backend eligió `@nestjs/jwt`/`@nestjs/passport` 11 en lugar de la última (12) | **Aceptado** | Esta vez el brief pedía verificar compatibilidad con Nest 11 y CommonJS (lección de la fila 12) |
| 23 | Tests HU-03: 17 backend (unit + e2e con guards reales) y 23 frontend | **Aceptado** | Ejecutados por mí: todo en verde, sin errores de lint ni de tipos |
| 24 | Spec HU-02/HU-04/HU-E3 unidas en SPEC-003 | **Aceptado** | Comparten endpoints y pantallas; separarlas duplicaba trabajo |
| 25 | SPEC-003: `DELETE /products/:id` en el Front y `GET /:id/delete` solo como alias (S7); 500 genérico con `errorId` (S8); auditoría asignada por el servidor (D2); verificación de UPC con `GET /products?upcCode=` (D3); descartar campos desconocidos | **Aceptado sin cambios** | Corrigen las trampas manteniendo compatibilidad con el contrato del enunciado |
| 26 | Agentes backend ∥ frontend de SPEC-003 | **Aceptado**: sin correcciones de código tras revisión (servicio de productos, filtro de errores y formulario) | Probado con curl por el agente (incluido el 500 apagando la base) y por mí en integración |
| 27 | El agente backend añadió `stopAtFirstError` al `ValidationPipe` | **Aceptado** | Sin él, un campo vacío devolvía tres mensajes; ahora uno por campo |
| 28 | Observaciones del agente de tests: columna "Acciones" y enlace "Ver" para el manager | **Descartadas** (no son errores) | HU-04 permite al manager consultar el detalle; solo se ocultan Editar y Eliminar |
| 29 | Tests SPEC-003: 52 backend (unit + e2e) y 36 frontend | **Aceptado** | Ejecutados por mí: backend 80 unit + 38 e2e, frontend 63, todo en verde |
| 30 | SPEC-004 (HU-E2): API en docker-compose con healthcheck en `/health`, migraciones al arrancar, carga del CSV a demanda, Front fuera de Docker | **Aceptado sin cambios** | La carga automática en cada arranque desharía eliminaciones hechas desde la app |
| 31 | Agente backend SPEC-004: terminus 11 (no 12), Dockerfile multi-stage, servicio `api` con healthcheck | **Aceptado** | Verificado: db y api `(healthy)`, 503 y `(unhealthy)` con la base detenida, recuperación automática |
| 32 | Agente de tests de `/health` detectó un defecto en `sanitize()` (503 con texto) | **Corregido por mí** | No filtraba información, pero devolvía un cuerpo deformado |
| 33 | Agente QA: Gherkin y matriz de riesgos | **Aceptado con correcciones** (totales de escenarios, una fila de cobertura, archivo temporal) | El agente no tiene herramienta de edición y dejó sus propias erratas documentadas |
| 34 | Riesgo de la matriz "desarrollado en Node 25, evaluado en 20/22" | **Verificado** ejecutando todas las suites y builds en `node:22-alpine` | Mi primer intento falló porque no copié `data/` al contenedor; no era un problema del código |
| 35 | `npm audit` backend: 3 moderadas en glob/minimatch (TypeORM 0.3) | **Aceptado como riesgo documentado** | La corrección exige TypeORM 1.x (Node ≥ 20.19); solo afecta la búsqueda de archivos de migraciones |
| 36 | Subir los `.env` como pide el enunciado | **Descartado tras cuestionarlo yo**: pregunté si era otra trampa; la IA coincidió y propuso cumplir el objetivo (levantar sin configurar nada) sin versionar `.env` | Versionar `.env` es una causa común de filtración de credenciales (decisión S12) |
| 37 | SPEC-005: Front en Docker y carga automática solo con el catálogo vacío | **Aceptado** | Un único comando levanta todo; los reinicios no reponen productos eliminados |
| 38 | `.env.example` raíz con `JWT_SECRET` de 19 caracteres (entregado por el reto) | **Corregido por mí a mano** (la IA no tiene permiso sobre `.env*`) | Copiarlo tal cual impedía arrancar la API, que exige ≥ 32 caracteres |
| 39 | Agentes de SPEC-005 (seed `--if-empty`, Front en Docker, servicio `web`) | **Aceptado con 2 correcciones mías** tras simular al evaluador (clonar el repo en limpio y `docker compose up -d --build`) | Los agentes probaron por separado; la prueba integrada encontró lo que ninguno vio |
| 40 | `frontend/public/` vacía | **Corregido**: el Dockerfile crea la carpeta | Git no versiona carpetas vacías: en un clon limpio el build del Front fallaba (en mi máquina funcionaba) |
| 41 | Healthcheck del Front con `localhost` | **Corregido** → `127.0.0.1` | En alpine `localhost` resuelve a `::1` y Next escucha solo en IPv4: el Front servía pero figuraba `(unhealthy)` |
| 42 | SPEC-006: rediseño visual con tokens, iconos SVG propios, login en dos columnas, contraseña visible y aviso de Bloq Mayús, sin dependencias nuevas ni credenciales de demo en la UI | **Aceptado** (pedido mío: "el diseño es muy sencillo, la contraseña debe poderse ver") | Mejora la experiencia sin tocar contratos ni reglas de negocio |
| 43 | Agente de rediseño (SPEC-006) | **Aceptado con 2 ajustes míos** tras revisar capturas reales | Iniciales del avatar tomaban la "l" de `.local` ("AL" → "AD"); tarjetas de resumen ocupaban toda la pantalla en móvil |
| 44 | Verificación visual | **Capturas automáticas con Playwright en Docker** (escritorio, manager y móvil), antes y después | La IA no tiene navegador; las capturas permitieron revisar el resultado. Un aparente error del diálogo resultó ser la captura tomada a mitad de la animación: lo comprobé antes de "corregir" nada |
| 45 | Verificación manual en el navegador (login, sesión, CRUD como admin, solo lectura como manager) | **Realizada por mí** | Cierra SPEC-002 y SPEC-003 |

## Estructura

- `prompts/` — prompts relevantes, en orden.
- `planes/` — planes y specs generadas (las specs vivas están en `.github/specs/`).
