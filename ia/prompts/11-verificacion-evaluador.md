# 11 — Verificación simulando al evaluador

**Qué hice:** cloné el repositorio en una carpeta temporal (sin `.env` ni `node_modules`, igual que lo recibirá el evaluador) y lo levanté con `docker compose up -d --build` en un proyecto de Docker aparte (`-p upc-verify`), sin tocar el volumen con mis datos.

**Hallazgos (ninguno visible en mi máquina ni en las pruebas de los agentes):**
1. `frontend/public/` vacía → no existe en el clon → `COPY public` fallaba en el build.
2. Healthcheck del Front con `localhost` → IPv6 en alpine → `(unhealthy)` aunque el Front respondía.

**Verificado tras corregir:** db, api y web `(healthy)`; migraciones y carga automática (109 productos); login; eliminar un producto y reiniciar la API → "Catalog already loaded, skipping initial load" y el producto no reaparece; la API arranca con el `.env.example` raíz copiado (criterio 5.6). Luego eliminé el proyecto temporal y restauré mi stack.

**Lección:** probar el entregable como lo recibe otra persona, no solo el directorio de trabajo.
