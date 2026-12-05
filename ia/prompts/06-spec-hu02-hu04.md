# 06 — Spec HU-02 + HU-04 + HU-E3 (gestión de productos)

**Prompt:** `continua` → la IA propuso unir HU-02, HU-04 y HU-E3 en una sola spec (`gestion-productos`) y generó SPEC-003.

**Decisiones propuestas:** S7 (DELETE en el Front, GET como alias de compatibilidad), S8 (500 genérico + `errorId`), D2 (auditoría del servidor), D3 (verificación de UPC puntual), `ValidationPipe` que descarta campos desconocidos, listado completo sin paginación.

**Mi revisión:** aprobada sin cambios (`aprobado`).
