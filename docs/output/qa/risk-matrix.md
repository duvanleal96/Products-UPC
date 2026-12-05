# Matriz de Riesgos: Catálogo de Productos UPC (SPEC-001, SPEC-002, SPEC-003)

Regla ASD: Alto (A) = testing obligatorio y bloquea el release; Medio (S) = recomendado, documentar si se omite; Bajo (D) = opcional.

## Resumen

Total: 25 | Alto (A): 15 | Medio (S): 7 | Bajo (D): 3

Las referencias a código se basan en las decisiones de las specs y en los tests existentes. No se ejecutaron `npm audit` ni la suite de tests en esta fase; los riesgos R-014 y R-015 quedan por verificar con esos comandos.

## Detalle

| ID | HU / Spec | Descripción del riesgo | Factores | Nivel | Testing |
|----|-----------|------------------------|----------|-------|---------|
| R-001 | HU-03 / S2 | Tokens falsificados: el reto pide firmar y validar con el secreto que envía el cliente en `X-Jwt-Secret`, lo que permite fabricar tokens de admin | Autenticación/autorización; compromete toda la seguridad | A | Obligatorio |
| R-002 | HU-03 / S10, S3 | Robo del token en `localStorage` por XSS; sin revocación en servidor; el reto pedía token sin expiración | Autenticación; datos de sesión | A | Obligatorio |
| R-003 | HU-03 | Fuerza bruta sobre el login público (GET con credenciales en URL) | Autenticación | A | Obligatorio |
| R-004 | HU-03 / S5 | Enumeración de usuarios por mensaje o tiempo de respuesta distinto | Autenticación; datos personales (emails) | A | Obligatorio |
| R-005 | HU-02, HU-04 | Escalada de privilegios: manager ejecuta escritura (incluye alias GET de borrado) | Autorización | A | Obligatorio |
| R-006 | HU-02 / D2 | Auditoría falsificada por el cliente (fechas y autor, campo `token` en body) | Autorización; integridad de trazabilidad | A | Obligatorio |
| R-007 | HU-02 / D3 | UPC duplicado por altas concurrentes (condición de carrera del check previo) | Integridad de datos; lógica de negocio | A | Obligatorio |
| R-008 | HU-01 / D4 | Calidad del CSV: 11 filas problemáticas, pérdida silenciosa o carga de datos inválidos | Integración con fuente externa (CSV oficial); datos de negocio | A | Obligatorio |
| R-009 | HU-01 / D4.b | Idempotencia: recarga que duplica registros o pisa ediciones hechas en la app | Operación destructiva sobre datos; lógica compleja | A | Obligatorio |
| R-010 | HU-01, HU-02 / D1 | Pérdida de ceros a la izquierda del UPC (`010433218194` colisiona con Id 103) | Integridad de datos | A | Obligatorio |
| R-011 | HU-02 / S8 | Fuga de información (stack, SQL, tablas) en respuestas 500 | Datos internos; seguridad | S | Recomendado |
| R-012 | HU-02 / S7 | Eliminación mediante GET (prefetch, crawlers, CSRF por enlace) | Operación destructiva irrecuperable | A | Obligatorio |
| R-013 | HU-03 / S9 | CORS permisivo o mal configurado | Seguridad de red | S | Recomendado |
| R-014 | Todas | Vulnerabilidades en dependencias (NestJS, Next, passport, bcrypt, csv-parse, etc.) | Componentes con muchas dependencias | S | Recomendado |
| R-015 | Todas | Desajuste de versión de Node: desarrollado en Node 25, evaluado en 20/22 | Código sin historial en el entorno de evaluación | S | Recomendado |
| R-016 | HU-01 / S4 | Contraseñas en texto plano si se sigue el enunciado (soporte lee la base) | Autenticación; credenciales | A | Obligatorio |
| R-017 | HU-01 / S11 | Endpoint `POST /load` público que recarga o altera datos | Operación destructiva sin autenticación | A | Obligatorio |
| R-018 | HU-03 | `JWT_SECRET` ausente, débil o por defecto; configuración distinta entre seed y API | Autenticación; configuración | A | Obligatorio |
| R-019 | HU-01 | Carga no atómica: fallo a mitad deja catálogo y `import_errors` inconsistentes | Operación destructiva; integridad | A | Obligatorio |
| R-020 | HU-04 | Autorización solo en el Front (botones ocultos) sin respaldo en API | Autorización | S | Recomendado |
| R-021 | HU-02 | Listado sin paginación (109 filas hoy, miles después) | Alta frecuencia de uso | D | Opcional |
| R-022 | HU-03 | Throttle por IP evadido o contraproducente detrás de proxy / IP compartida | Autenticación | S | Recomendado |
| R-023 | HU-01 / D4.c | Productos con advertencia (dígito verificador, descripción vacía, fechas invertidas) quedan en el catálogo | Calidad de datos de baja severidad | D | Opcional |
| R-024 | HU-02, HU-03 | Verificación en navegador pendiente: no hay tests E2E de UI (flujos de navegación solo manuales) | Funcionalidades de alta frecuencia | S | Recomendado |
| R-025 | HU-01 | `import_errors` se reemplaza en cada corrida: se pierde el historial de rechazos | Feature administrativa | D | Opcional |

## Plan de Mitigación: riesgos ALTO

### R-001: Tokens falsificados (S2)
- **Mitigación implementada**: `JWT_SECRET` solo en la API (`backend/.env`, mínimo 32 caracteres, validado en `config/env.validation.ts`). `JwtStrategy` fija `algorithms: ['HS256']` e `ignoreExpiration: false`. El header `X-Jwt-Secret` se acepta y se ignora (decisión S2 de SPEC-002). El Front no define `NEXT_PUBLIC_JWT_SECRET`.
- **Tests que cubren**: `backend/test/auth.e2e-spec.ts` > "should ignore X-Jwt-Secret and sign with the server secret", "should return 401 with a token signed with another secret".
- **Brechas**: no hay test para token con algoritmo `none`, con rol alterado, ni para X-Jwt-Secret en una ruta protegida; token vencido en guard no está probado (solo la expiración al emitir).
- **Riesgo residual**: bajo. Un secreto de demo débil publicado en el repositorio sería explotable si se despliega tal cual. Acción: rotar el secreto fuera de la demo.
- **Bloqueante para release**: Sí.

### R-002: Robo de token en localStorage (S10, S3)
- **Mitigación implementada**: expiración de 1 hora (`JWT_EXPIRES_IN`, S3); acceso único a `localStorage` vía `lib/session.ts`; sin `dangerouslySetInnerHTML`; Content-Security-Policy y cabeceras (`X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options`) en `frontend/next.config.ts`; el Front limpia la sesión ante 401. Es una exigencia explícita del reto.
- **Tests que cubren**: `api-client.test.ts` > "should clear the session and dispatch the unauthorized event on 401"; `AuthProvider.test.tsx` (logout y 401 en `/auth/me`); `auth.service.spec.ts` > "should expire the token one hour after it was issued".
- **Brechas**: no hay test que verifique las cabeceras CSP; no hay revocación de tokens ni logout en servidor.
- **Riesgo residual**: medio. Un XSS dentro de la hora de vigencia sigue exponiendo la sesión. Alternativa para producción: BFF con cookie httpOnly.
- **Bloqueante para release**: Sí (aceptado con residual documentado).

### R-003: Fuerza bruta en login
- **Mitigación implementada**: `@nestjs/throttler`, 5 intentos por minuto por IP, registrado como `APP_GUARD`.
- **Tests que cubren**: `auth.e2e-spec.ts` > "login throttling should return 429 on the 6th login attempt within a minute".
- **Brechas**: no se prueba el reinicio de la ventana ni el límite por usuario (solo por IP).
- **Riesgo residual**: medio. Ataque distribuido o rotación de IP evade el límite; no hay bloqueo por cuenta.
- **Bloqueante para release**: Sí.

### R-004: Enumeración de usuarios (S5)
- **Mitigación implementada**: mensaje único "Usuario o contraseña incorrectos"; `AuthService` ejecuta `bcrypt.compare` contra un hash ficticio cuando el usuario no existe.
- **Tests que cubren**: `auth.service.spec.ts` > "should throw the same error when the user does not exist", "should still run bcrypt.compare when the user does not exist"; e2e > "should return the same 401 body when the user does not exist"; `LoginForm.test.tsx` (muestra el error de la API).
- **Brechas**: igualdad de tiempos de respuesta no medida; el 400 por campos faltantes no es un canal de enumeración.
- **Riesgo residual**: bajo.
- **Bloqueante para release**: Sí.

### R-005: Escalada de privilegios del manager
- **Mitigación implementada**: `JwtAuthGuard` y `RolesGuard` globales (`APP_GUARD`); `@Roles(Role.Admin)` en POST, PUT, PATCH, DELETE y `GET /products/:id/delete`; el Front oculta acciones con `isAdmin`.
- **Tests que cubren**: `roles.guard.spec.ts` (manager en ruta admin, usuario ausente); `products.e2e-spec.ts` > "should return 403 on %s %s" (POST, PUT, PATCH, DELETE, GET delete, con verificación de que el servicio no se invoca); `products-page.test.tsx` > "should show products but no write actions to a manager"; `RequireAuth.test.tsx`.
- **Brechas**: e2e usa el servicio simulado (los guards sí son reales); no se prueba el rol dentro de un token con claim manipulado (cubierto indirectamente por R-001).
- **Riesgo residual**: bajo.
- **Bloqueante para release**: Sí.

### R-006: Auditoría falsificada por el cliente (D2)
- **Mitigación implementada**: el servidor asigna `dateAdded`, `updatedDate`, `addedBy` y `modifiedBy` con la hora UTC y el usuario del JWT (`ProductsService`); `ValidationPipe` con `whitelist: true` descarta campos extra (incluido `token`), con `forbidNonWhitelisted: false`.
- **Tests que cubren**: `products.service.spec.ts` > "create should assign server audit fields...", "update should keep dateAdded and addedBy and set updatedDate and modifiedBy"; e2e > "should return 201 and pass a sanitized DTO plus the username to the service".
- **Brechas**: no hay e2e sin simular el servicio que compruebe la fila final en base de datos; el PUT con campos de auditoría falsos no se prueba en e2e.
- **Riesgo residual**: bajo.
- **Bloqueante para release**: Sí.

### R-007: UPC duplicado bajo concurrencia
- **Mitigación implementada**: índice UNIQUE sobre `upc_code`; comprobación en servicio (409) y traducción del error `23505` de PostgreSQL a 409; el Front verifica con `GET /products?upcCode=` solo como aviso (D3).
- **Tests que cubren**: `products.service.spec.ts` > "should throw ConflictException when the upcCode already exists", "...when the DB reports the unique violation on save", "should rethrow a unique violation on a different constraint"; `ProductForm.test.tsx` (duplicado); e2e > "should return 409...".
- **Brechas**: no existe prueba de concurrencia real contra PostgreSQL (dos peticiones paralelas); el 23505 se simula.
- **Riesgo residual**: bajo; propuesta de prueba manual o de integración con base de test.
- **Bloqueante para release**: Sí.

### R-008: Calidad de datos del CSV
- **Mitigación implementada**: `CsvRowValidator` puro con motivos tipificados; parser real `csv-parse`; filas rechazadas, duplicadas y con advertencia registradas en `import_errors` con línea, Id y contenido original (D4); sin autocorrección de UPC.
- **Tests que cubren**: `csv-row.validator.spec.ts` (Ids 102 a 118); `seed.service.spec.ts` > "loads the real CSV and builds the expected summary", "lists exactly the nine rejected source ids...", "reports the duplicates and warnings...", `resolveDuplicates`.
- **Brechas**: no hay test con PostgreSQL real que compruebe 5 / 17 / 109 (los repositorios son simulados); usuarios semilla sin test.
- **Riesgo residual**: bajo si se ejecuta `npm run seed` una vez en el entorno de evaluación y se compara con el resultado esperado.
- **Bloqueante para release**: Sí.

### R-009: Idempotencia y recarga
- **Mitigación implementada**: claves naturales con `ON CONFLICT` (`code`, `upc_code`, `username`); actualización solo si `updated_date` del CSV es más reciente (D4.b); todo en una transacción.
- **Tests que cubren**: `seed.service.spec.ts` > "reports 0 inserted and 109 unchanged when the database is already loaded" (simulado).
- **Brechas**: la cláusula `WHERE products.updated_date < EXCLUDED.updated_date` no se ejecuta en ningún test; el escenario "recarga no pisa ediciones" es manual.
- **Riesgo residual**: medio hasta ejecutar una verificación contra la base real (segunda carga y recarga tras editar).
- **Bloqueante para release**: Sí.

### R-010: Pérdida de ceros del UPC (D1)
- **Mitigación implementada**: columna `char(12)` con CHECK `^[0-9]{12}$` y UNIQUE; DTO como texto; sin conversión numérica.
- **Tests que cubren**: `csv-row.validator.spec.ts` > "keeps the leading zero of UPC 010433218194 (Id 102)"; `products.service.spec.ts` > "should keep the leading zero of the upcCode"; e2e > "should return 400 when upcCode is a number instead of text"; `ProductTable.test.tsx` (cero inicial).
- **Brechas**: el CHECK de la base solo se verifica por migración; no hay test de ida y vuelta contra PostgreSQL.
- **Riesgo residual**: bajo.
- **Bloqueante para release**: Sí.

### R-012: Eliminación por GET (S7)
- **Mitigación implementada**: el Front usa `DELETE /products/:id` tras `ConfirmDialog`; `GET /products/:id/delete` se mantiene como alias solo para cumplir el contrato, protegido con token y rol admin.
- **Tests que cubren**: e2e > "should return 204 on DELETE /products/1", "should return 204 on GET /products/1/delete", "should return 403 on GET /products/1/delete" (manager); `ConfirmDialog.test.tsx`; `products-page.test.tsx` > "should delete a product after the admin confirms the dialog".
- **Brechas**: el alias GET sigue siendo mutante: un administrador autenticado que abra un enlace malicioso a un sitio permitido por CORS puede borrar si el token está disponible. No hay borrado lógico ni recuperación.
- **Riesgo residual**: medio. Acción sugerida: retirar el alias fuera del contexto de la evaluación o aceptar el riesgo documentado.
- **Bloqueante para release**: Sí.

### R-016: Contraseñas en texto plano (S4)
- **Mitigación implementada**: hash bcrypt cost 10 en `users.password_hash`; las credenciales de demo se documentan en el README; restablecimiento por script o seed.
- **Tests que cubren**: `auth.service.spec.ts` (comparación bcrypt, camino de usuario inexistente).
- **Brechas**: no hay test que verifique que el seed guarda un hash y no el valor en claro.
- **Riesgo residual**: bajo; las contraseñas de demo son públicas en el reto.
- **Bloqueante para release**: Sí.

### R-017: Endpoint público de carga (S11)
- **Mitigación implementada**: no se expone `POST /load`; la carga solo corre con `npm run seed`.
- **Tests que cubren**: ninguno específico. Verificación manual: la ruta debe responder 404 (con token) y 401 (sin token).
- **Brechas**: sin test de ausencia de la ruta.
- **Riesgo residual**: bajo. Riesgo de incumplir un evaluador que espere `POST /load` (decisión documentada).
- **Bloqueante para release**: Sí.

### R-018: Configuración de `JWT_SECRET`
- **Mitigación implementada**: `env.validation.ts` exige `JWT_SECRET` de al menos 32 caracteres al arrancar la API; el seed y las migraciones no lo requieren.
- **Tests que cubren**: ninguno unitario del validador de entorno (verificado con curl según la spec).
- **Brechas**: sin test del validador (valor corto, ausente); secreto de demo en `.env.example`.
- **Riesgo residual**: medio. Acción: añadir test del validador y no reutilizar el valor de demo.
- **Bloqueante para release**: Sí.

### R-019: Atomicidad de la carga
- **Mitigación implementada**: toda la carga (catálogo, usuarios, `import_errors`) en una transacción; el comando termina con código distinto de cero ante fallo.
- **Tests que cubren**: `seed.service.spec.ts` > "rejects with 'CSV file not found' when CSV_PATH is unreadable".
- **Brechas**: el rollback ante fallo de base de datos a mitad de carga no se prueba; el código de salida del comando es manual.
- **Riesgo residual**: medio.
- **Bloqueante para release**: Sí.

## Riesgos MEDIO y BAJO: justificación y mitigación

| ID | Mitigación / decisión | Tests existentes | Nota |
|----|-----------------------|------------------|------|
| R-011 | `AllExceptionsFilter`: 500 genérico con `errorId` UUID; detalle solo en el log (S8) | `all-exceptions.filter.spec.ts` (5 casos); e2e "generic 500 with errorId and no technical detail" | Medio: el impacto es informativo; mitigado y probado. Falta verificar que el Front muestre el `errorId` |
| R-013 | CORS con whitelist `CORS_ORIGIN` (por defecto `http://localhost:3001`), métodos y cabeceras explícitos en `main.ts` | ninguno | Probar con `curl -H "Origin: https://evil.test"` que no se devuelve `Access-Control-Allow-Origin` |
| R-014 | Dependencias de las versiones indicadas en las specs | ninguno | Ejecutar `npm audit --omit=dev` en `backend/` y `frontend/` antes de entregar |
| R-015 | `engines.node >= 20` en ambos `package.json`; README indica Node 20 o 22 con `.nvmrc` en 22 | ninguno | Ejecutar `npm ci && npm test && npm run test:e2e` bajo Node 20 y 22; vigilar `bcrypt` (módulo nativo), `ts-node` y Next 15. `engines >= 20` no impide Node 25, así que no alerta sobre diferencias |
| R-020 | La API valida roles con `RolesGuard`; el Front solo mejora la UX | `products.e2e-spec.ts` (403) | Cubierto por R-005 |
| R-021 | Aceptado por el enunciado; filtro en cliente | `filterProducts.test.ts` | Mejora futura: paginación de servidor |
| R-022 | Throttle por IP (`ThrottlerGuard`) | `auth.e2e-spec.ts` (429) | Detrás de proxy configurar `trust proxy`; usuarios tras una misma IP pueden bloquearse entre sí |
| R-023 | Se cargan con severidad WARNING (D4.c) | `csv-row.validator.spec.ts` (Ids 106, 111, 117) | Revisar con negocio si deben rechazarse |
| R-024 | Verificación manual pendiente según las listas de tareas de SPEC-002 y SPEC-003 | `frontend/src/__tests__/**` (componentes) | Proponer Playwright (flujo login, crear, editar, eliminar) si se autoriza automatización |
| R-025 | `import_errors` refleja la última carga (regla 8) | `seed.service.spec.ts` > "replaces import_errors with one record per issue" | Aceptado |
