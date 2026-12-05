# Requerimiento: HU-03 · Autenticación

> Contexto global obligatorio: `00-contexto-prueba.md` (§7 usuarios, §10 S1–S6, S9, S10).
**Prioridad:** Must · **Valor:** evita accesos no autorizados a la información del negocio.

## Historia
**Como** dueño del catálogo, **quiero** que solo usuarios autenticados puedan acceder al sistema, **para** proteger la información del catálogo.

## Criterios de aceptación
| # | Dado | Cuando | Entonces |
|---|---|---|---|
| 1 | credenciales válidas | `GET /auth/login?username=&password=` con `X-Jwt-Secret` | recibo `{ accessToken }` JWT HS256 firmado con el secreto enviado por el Front, con mi rol incluido (ver S1, S2) |
| 2 | credenciales inválidas | intento iniciar sesión | 401 indicando si el usuario no existe o la contraseña es incorrecta (ver S5) |
| 3 | petición a productos/categorías sin token o inválido | la envío | 401 |
| 4 | pantalla de login del Front | ingreso con usuario válido | token guardado en `localStorage`, accedo al catálogo y el Front envía token y `X-Jwt-Secret` en cada petición |
| 5 | usuario `manager` | intento crear/editar/eliminar | 403 |
| 6 | sesión iniciada | cierro sesión | el token se descarta y vuelvo al login |

## Definition of Done
- Endpoint de login con la URL indicada.
- Enunciado: el token no expira (ver S3).
- Pantalla de login y logout en el Front.

## Notas técnicas del enunciado
- Usuarios: `admin@prueba.local / Admin123!` (admin), `manager@prueba.local / Manager123!` (manager).
- `JWT_SECRET` en config del Front (`NEXT_PUBLIC_JWT_SECRET`) — ver S2: cualquier `NEXT_PUBLIC_*` queda expuesto en el bundle.
- API acepta cualquier origen (CORS) — ver S9.

## Decisiones a tomar en la spec
- [ ] Origen del secreto JWT (S2) — decisión de mayor impacto en la defensa.
- [ ] Expiración del token (S3).
- [ ] Hash de contraseñas (S4).
- [ ] Mensaje de error de login (S5).
- [ ] Guard global + decorador `@Roles()`; endpoints públicos con `@Public()`.
- [ ] Manejo de 401 en el Front (logout automático + redirección).
