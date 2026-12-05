# 04 — Spec HU-03 (autenticación)

**Prompt:** `/generate-spec hu-03-autenticacion`

**Qué propuso la IA:** login GET exacto + POST para el Front, secreto JWT solo en la API (ignorar `X-Jwt-Secret`), expiración de 8 h, mensaje de 401 único, CORS restringido, `localStorage` con mitigaciones y límite de intentos de login.

**Mi revisión (prompt):**
> el reto tiene trampas usemos el camino correcto asi que acepto lo que propones la expiracion del token ponla de una hora, no estoy seguro si es correcto tener tokens en el localStorage, el token debe ir en la seccion bearer token de resto estoy de acuerdo con tu propuesta

**Resultado:** expiración 1 h; token siempre en `Authorization: Bearer`; la IA justificó por qué, con Bearer, `localStorage` es la opción viable (una cookie httpOnly no puede leerse desde JS) y añadió Content-Security-Policy como mitigación. Spec aprobada.
