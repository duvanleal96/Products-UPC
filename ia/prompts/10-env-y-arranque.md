# 10 — Archivos .env y arranque con un comando

**Mi pregunta:**
> por criterio o buenas practicas los .env no se deberian subir pero crees que sea lo correcto no puede ser una trampa del reto para subirlos?

**Respuesta de la IA:** coincidió en que sigue el patrón de las demás trampas; el objetivo real (levantar sin configurar nada) ya se cumplía con los valores por defecto del compose y del Front. Señaló el riesgo (posible penalización si se evalúa literalmente) y cómo justificarlo.

**Segunda pregunta:**
> entonces si no expongo los .env como podria el evaluador levantar el proyecto, solo dockerizandolo?

**Resultado:** SPEC-005 — Front en Docker y carga automática del CSV solo si el catálogo está vacío, para que `docker compose up -d --build` levante todo. Aprobada sin cambios.
