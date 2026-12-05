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

## Estructura

- `prompts/` — prompts relevantes, en orden.
- `planes/` — planes y specs generadas (las specs vivas están en `.github/specs/`).
