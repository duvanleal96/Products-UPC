# 01 — Contexto del reto y adaptación de ASDD

**Prompt 1:**
> revisa /Users/duvanleal/Documents/universidad la carpeta llamada paquete_candiato obten el contexto de la prueba tecnica mi objetivo es utilizarlo con el asdd para este projecto

**Resultado:** `.github/requirements/00-contexto-prueba.md` + `hu-*.md`. La IA detectó requisitos en conflicto (JWT_SECRET enviado por el Front, token sin expiración, contraseñas legibles, UPC numérico, borrado por GET, etc.) y analizó el CSV.

**Prompt 2:**
> solo el .claude porque vamos a usar claude, una vez copiado lee el asdd y actualiza el stack con los lineamientos del reto

**Resultado:** reglas, agentes, skills, plantillas y hooks reescritos para NestJS + TypeORM + PostgreSQL / Next.js / Jest; `CLAUDE.md` con diccionario de dominio, DoR/DoD y reglas del reto. La IA además corrigió errores del framework original (hooks que no leían `tool_input.file_path`, rutas a plantillas inexistentes).

**Prompt 3:**
> si, recuerda los lineamientos del commit del reto tecnico, has el commit en ingles, que todos los commit sean en ingles

**Resultado:** 3 commits incrementales en inglés; regla agregada a `CLAUDE.md` y a los agentes.
