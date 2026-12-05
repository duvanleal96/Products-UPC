# 13 — Verificación visual con capturas

**Problema:** la IA no tiene navegador y el agente de rediseño reportó "no lo vi en un navegador".

**Solución:** script de Playwright ejecutado en el contenedor `mcr.microsoft.com/playwright` contra el stack en Docker (`--host-resolver-rules=MAP localhost host.docker.internal`), que inicia sesión como admin y manager en escritorio y móvil y captura login, listado, detalle, formulario y diálogo.

**Hallazgos revisando las imágenes:**
- Antes: la columna "Acciones" desalineada en la tabla original.
- Después: iniciales "AL"/"ML" incorrectas y tarjetas de resumen demasiado altas en móvil → corregidos.
- Falso positivo descartado: el diálogo de eliminar se veía desvaído porque la captura se tomó durante su animación de 180 ms; repetirla con espera confirmó que estaba bien.
- Falso positivo descartado: "Cargando…" en la primera captura era el tiempo de carga, no un error (verificado con los logs de red del navegador: `GET /products` 200).

Las capturas finales están en `docs/screenshots/` y se muestran en el README.
