# 08 — Spec HU-E2 (monitoreo de salud)

**Prompt:** `continua` → la IA generó SPEC-004 y señaló que "usado como healthcheck en docker-compose" implica dockerizar la API.

**Decisiones propuestas:** API en `docker-compose.yml` (dos formas de arranque documentadas), migraciones al arrancar y carga del CSV a demanda, `/health` público mínimo, Front fuera de Docker, valores de demo como defaults sobrescribibles.

**Mi revisión:** aprobada sin cambios.
