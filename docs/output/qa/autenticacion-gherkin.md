# Escenarios Gherkin: Autenticación y autorización por rol (SPEC-002 / HU-03)

Fuente: `.github/specs/autenticacion.spec.md`. Los datos son sintéticos (usuarios y contraseñas de demostración del reto, tokens inventados).

## Flujos críticos identificados

| Flujo | Impacto | Etiqueta |
|-------|---------|----------|
| Inicio de sesión válido y sesión persistente | Alto | `@smoke @critico` |
| Acceso sin token o con token inválido/falsificado | Alto | `@smoke @seguridad` |
| Rol sin permiso | Alto | `@seguridad` |
| Fuerza bruta y enumeración | Alto | `@seguridad` |
| Redirecciones del Front | Medio | `@edge-case` |

```gherkin
#language: es
Característica: Autenticación y autorización por rol
  Como dueño del catálogo
  Quiero que solo usuarios autenticados accedan al sistema
  Para proteger la información del catálogo

  @smoke @critico
  Escenario: Inicio de sesión con credenciales válidas
    Dado que existe el usuario administrador "admin@prueba.local" con su contraseña de demostración
    Cuando inicia sesión con esas credenciales
    Entonces recibe un token de acceso firmado por el sistema
    Y el token identifica al usuario y su rol de administrador
    Y el token tiene una vigencia de una hora

  @smoke @critico
  Escenario: Inicio de sesión desde la pantalla de acceso
    Dado que estoy en la pantalla de inicio de sesión
    Cuando ingreso un usuario y una contraseña válidos y envío el formulario
    Entonces mi sesión queda guardada en el navegador
    Y soy llevado al listado de productos
    Y las siguientes consultas viajan con mi identificación

  @critico
  Escenario: La sesión persiste al recargar o abrir otra pestaña
    Dado que inicié sesión
    Cuando recargo la página o abro una nueva pestaña
    Entonces sigo autenticado sin volver a ingresar mis datos mientras el token no expire

  @critico
  Escenario: Consultar los datos de mi sesión
    Dado que tengo un token válido
    Cuando consulto quién soy
    Entonces veo mi identificador, mi usuario y mi rol

  @smoke
  Escenario: Cerrar sesión
    Dado que tengo una sesión iniciada
    Cuando pulso "Cerrar sesión"
    Entonces mi sesión se elimina del navegador
    Y vuelvo a la pantalla de inicio de sesión

  @error-path @seguridad
  Esquema del escenario: Credenciales inválidas no revelan si el usuario existe
    Dado que intento iniciar sesión con el usuario "<usuario>" y la contraseña "<contraseña>"
    Cuando envío el formulario
    Entonces veo el mensaje "Usuario o contraseña incorrectos"
    Y el mensaje es idéntico en ambos casos
    Y no se emite ningún token

    Ejemplos:
      | usuario              | contraseña      |
      | admin@prueba.local   | Incorrecta123!  |
      | noexiste@prueba.local| Admin123!       |

  @error-path
  Esquema del escenario: Faltan datos en el inicio de sesión
    Dado que intento iniciar sesión sin "<campo_omitido>"
    Cuando envío la solicitud
    Entonces se me indica que "<campo_omitido>" es obligatorio

    Ejemplos:
      | campo_omitido |
      | usuario       |
      | contraseña    |

  @error-path @seguridad @smoke
  Esquema del escenario: Acceso a información protegida sin una identificación válida
    Dado que mi identificación es "<situacion>"
    Cuando intento consultar el catálogo
    Entonces el acceso es denegado por falta de autenticación

    Ejemplos:
      | situacion                                  |
      | inexistente (no envío token)               |
      | un texto mal formado                       |
      | un token firmado con otro secreto          |
      | un token vencido                           |

  @error-path @seguridad
  Escenario: Un manager no puede ejecutar operaciones de administrador
    Dado que inicié sesión con el rol manager
    Cuando intento una operación reservada al administrador
    Entonces recibo el mensaje "No tiene permisos para esta operación"

  @error-path
  Escenario: Sesión vencida detectada en el Front
    Dado que el token guardado ya no es válido
    Cuando el sistema rechaza mi petición por falta de autenticación
    Entonces mi sesión se borra
    Y soy llevado a la pantalla de inicio de sesión

  @edge-case
  Escenario: Rutas protegidas sin sesión
    Dado que no tengo sesión
    Cuando abro directamente el listado de productos
    Entonces soy llevado a la pantalla de inicio de sesión

  @edge-case
  Escenario: Usuario ya autenticado abre la pantalla de acceso
    Dado que tengo una sesión válida
    Cuando abro la pantalla de inicio de sesión
    Entonces soy llevado al listado de productos

  @edge-case @seguridad
  Escenario: El cliente intenta imponer su propio secreto de firma
    Dado que un cliente envía un secreto propio en la solicitud de acceso
    Cuando inicia sesión o consulta información protegida
    Entonces el sistema firma y valida únicamente con su secreto interno
    Y el valor enviado no cambia el resultado

  @seguridad @critico
  Escenario: Un token fabricado por un atacante no da acceso de administrador
    Dado que un atacante fabrica un token con rol "admin" usando un secreto adivinado o visible en el Front
    Cuando intenta crear un producto con ese token
    Entonces el acceso es denegado por falta de autenticación
    Y no se crea ningún producto

  @edge-case @seguridad
  Escenario: Bloqueo temporal por exceso de intentos de acceso
    Dado que realicé 5 intentos de inicio de sesión en un minuto desde el mismo origen
    Cuando envío el sexto intento
    Entonces se me pide esperar antes de intentar de nuevo
```

Total: 15 escenarios (el esquema de credenciales aporta 2 filas, el de datos faltantes 2 y el de tokens inválidos 4).

## Datos de prueba

| Escenario | Campo | Válido | Inválido | Borde |
|-----------|-------|--------|----------|-------|
| Login | usuario | `admin@prueba.local`, `manager@prueba.local` | `noexiste@prueba.local` | vacío; con espacios |
| Login | contraseña | `Admin123!`, `Manager123!` | `Incorrecta123!` | vacía; 1 000 caracteres |
| Token | Authorization | `Bearer <token vigente>` | ausente; `Bearer xxx`; firmado con secreto `otro-secreto-de-32-caracteres-xxxx` | exp = ahora - 1 s; algoritmo "none"; rol alterado a admin sin firma válida |
| Rol | token | admin | manager en operación de administrador | token sin claim de rol |
| Fuerza bruta | intentos/min | 5 | 6 | 5 intentos de usuarios distintos desde la misma IP |
| Cabecera | X-Jwt-Secret | ausente | cualquier valor | secreto real del servidor enviado por el cliente |

## Cobertura automatizada

| Escenario | Cobertura |
|-----------|-----------|
| Login válido | `backend/src/auth/auth.service.spec.ts` > "should return an HS256 token with sub, username and role", "should expire the token one hour after it was issued"; `backend/test/auth.e2e-spec.ts` > "GET /auth/login should return 200 with an accessToken and no-store cache", "POST /auth/login should return 200..." |
| Login desde pantalla | `frontend/src/__tests__/components/AuthProvider.test.tsx` > "should store the token and expose an admin user after login"; `LoginForm.test.tsx` > "should call onSubmit with username and password..."; redirección a /products: manual |
| Sesión persistente | `AuthProvider.test.tsx` > "should restore the user on mount when a token is stored and me() succeeds"; nueva pestaña: manual |
| Consultar sesión | `auth.e2e-spec.ts` > "GET /auth/me should return 200 with id, username and role for a valid token" |
| Cerrar sesión | parcial: `AuthProvider.test.tsx` > "should remove the token and the user on logout"; botón del Navbar y redirección: manual (no hay test de `Navbar`) |
| Credenciales inválidas | `auth.service.spec.ts` > "should throw UnauthorizedException when the password is wrong", "should throw the same error when the user does not exist", "should still run bcrypt.compare when the user does not exist"; e2e > "should return 401 when the password is wrong", "should return the same 401 body when the user does not exist"; `LoginForm.test.tsx` > "should render the API error passed via props with role alert" |
| Faltan datos | `auth.e2e-spec.ts` > "should return 400 when password is missing", "...username is missing", POST "should return 400 when password is missing"; `LoginForm.test.tsx` > "should show required-field messages..." |
| Sin token / token inválido | parcial: e2e > "GET /auth/me should return 401 without a token", "...with a token signed with another secret"; `products.e2e-spec.ts` > "should return 401 on GET /products with an invalid token". Token vencido y algoritmo "none": manual |
| Manager sin permiso | `backend/src/common/guards/roles.guard.spec.ts` > "should throw ForbiddenException for a manager on an admin-only route"; `products.e2e-spec.ts` > "should return 403 on %s %s" |
| Sesión vencida en el Front | `frontend/src/__tests__/lib/api-client.test.ts` > "should clear the session and dispatch the unauthorized event on 401"; `AuthProvider.test.tsx` > "should clear the session when me() rejects with 401 on mount" |
| Rutas protegidas sin sesión | `frontend/src/__tests__/components/RequireAuth.test.tsx` > "should redirect to /login and hide children when there is no session" |
| Autenticado abre /login | manual (sin test) |
| X-Jwt-Secret ignorado | `auth.e2e-spec.ts` > "should ignore X-Jwt-Secret and sign with the server secret" (solo en login; en rutas protegidas: manual) |
| Token fabricado con rol admin | parcial: e2e "token signed with another secret" en `/auth/me`; intento de POST con token forjado: manual |
| Fuerza bruta | `auth.e2e-spec.ts` > "login throttling should return 429 on the 6th login attempt within a minute" |
