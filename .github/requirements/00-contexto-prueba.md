# Contexto global — Prueba Técnica "Catálogo de Productos UPC"

> Fuente: `paquete_candidato/PruebaTecnica_Productos_UPC.pdf` (v1.0, 26-nov-2026), `README.md`, `docker-compose.yml`, `.env.example`, `data/productos.csv`.
> Este documento es contexto compartido para TODOS los requerimientos `hu-*.md` de esta carpeta. El Spec Generator debe leerlo antes de generar cualquier spec.

## 1. Objetivo
Aplicación full-stack que (1) carga `data/productos.csv` a PostgreSQL, (2) expone una API para gestionar productos y (3) ofrece un Front donde usuarios autenticados consultan y administran el catálogo.

Se evalúa: solución funcional en poco tiempo, buenas prácticas, historial de commits claro y **uso consciente (con criterio) de la IA**.

## 2. Stack obligatorio (no negociable)
| Capa | Tecnología | Notas |
|---|---|---|
| Backend | Node.js 20/22 LTS + **NestJS** | Puerto 3000. TypeScript recomendado |
| Frontend | React + **Next.js** | Puerto 3001 |
| DB | **PostgreSQL 16** con el `docker-compose.yml` entregado | Puerto 5432. Adminer opcional en 8080 (`--profile tools`) |
| ORM | Libre (TypeORM, Prisma, …) | Modelo reproducible vía migraciones |

Una solución fuera de NestJS + Next.js **no se evalúa**.

Conexión: `postgresql://prueba:prueba123@localhost:5432/productos_upc` · contenedor `prueba-upc-db` · CSV montado en `/data/productos.csv` (ro).

## 3. Modelo conceptual
`Categoría (code) 1─N SubCategoría (code, categoría) 1─N Producto (upcCode único, upcDescription, subcategoría, auditoría)`
El diseño físico (tablas, llaves, índices) lo define el candidato.

Columnas CSV: `Id, UpcDescription, UpcCode, CategoryCode, SubCategoryCode, DateAdded, UpdatedDate, AddedBy, ModifiedBy`.
Fechas: UTC ISO 8601 `YYYY-MM-DDTHH:mm:ssZ`, la API recibe y devuelve en ese formato. En la API el nombre es `upcDescription`.

## 4. Alcance
| Dentro | Fuera |
|---|---|
| Carga inicial desde CSV (crea Categorías, SubCategorías, Productos) | CRUD de Categorías |
| CRUD de Productos (API + Front) | CRUD de SubCategorías |
| Consulta read-only de Categorías/SubCategorías para formularios | Administración de usuarios/roles desde el Front |
| Autenticación JWT | |
| Roles `admin` y `manager` | |

## 5. Reglas de negocio
- `UpcCode`, `CategoryCode` y `SubCategoryCode` obligatorios al crear y editar.
- `UpcCode` único en todo el catálogo.
- La SubCategoría debe pertenecer a la Categoría indicada.
- La carga inicial es idempotente (re-ejecutable sin duplicar).
- "El CSV es la fuente oficial: la carga debe incluir todas sus filas".

## 6. Endpoints mínimos
| Método | Ruta | Token | Rol |
|---|---|---|---|
| GET | `/auth/login?username=&password=` (header `X-Jwt-Secret`) → `{ accessToken }` | No | — |
| GET | `/products` | Sí | admin, manager |
| GET | `/products/:id` | Sí | admin, manager |
| POST | `/products` | Sí | admin |
| PUT/PATCH | `/products/:id` | Sí | admin |
| GET | `/products/:id/delete` (enlace en la tabla) | Sí | admin |
| GET | `/categories` | Sí | admin, manager |
| GET | `/categories/:categoryCode/subcategories` | Sí | admin, manager |
| POST | `/load` (solo si la carga es endpoint; sin token) | No | — |

Códigos: 400 validación · 401 sin token/inválido · 403 manager intentando escribir · 404 no existe.

## 7. Usuarios semilla
| Usuario | Contraseña | Rol |
|---|---|---|
| admin@prueba.local | Admin123! | admin (CRUD) |
| manager@prueba.local | Manager123! | manager (solo GET) |

## 8. Entregables
- Repo **público** (GitHub/GitLab/Bitbucket), enlace enviado antes de las **10:00 p. m. hora de El Salvador**. Commits posteriores no cuentan.
- **Commits incrementales** con Conventional Commits (no un commit único).
- Carpeta **`ia/` obligatoria** en la raíz: `README.md` (herramientas y uso), `prompts/`, `planes/`; incluir qué se aceptó, modificó y descartó de la IA y **por qué**.
- `README.md`: levantar DB/API/Front, cómo ejecutar la carga, variables de entorno (incluir `.env`), credenciales + ejemplo de login, sección **Supuestos y decisiones**.

## 9. Evaluación
| Criterio | Peso |
|---|---|
| Funcionalidad obligatoria (carga, CRUD, login JWT, Front) | 30% |
| Historial de commits | 15% |
| Uso de IA documentado en `ia/` (planificación, revisión y **criterio**) | 15% |
| Calidad de código y arquitectura NestJS/Next.js | 15% |
| Validaciones y manejo de errores | 10% |
| README y facilidad para levantar | 5% |
| Extras HU-E1..E3 | 10% |

Después: **defensa técnica de 30–45 min** con explicación de decisiones y **un cambio en vivo**.

## 10. ⚠️ Requisitos en conflicto / trampas detectadas
La prueba incluye requisitos que contradicen buenas prácticas o se contradicen entre sí. Evaluar "criterio" (15% IA + defensa) implica **detectarlos, decidir y documentarlos** en `README > Supuestos y decisiones` y en `ia/`. Cada spec debe registrar la decisión tomada.

### Seguridad
| # | Requisito literal | Problema | Recomendación (a decidir en spec) |
|---|---|---|---|
| S1 | Login por `GET` con usuario/contraseña en query string | Credenciales quedan en logs, historial, proxies | Mantener la ruta pedida (es contrato evaluado) pero aceptar también `POST /auth/login` con body; no loguear query; documentar el riesgo |
| S2 | El Front envía `JWT_SECRET` en header `X-Jwt-Secret` y la API firma/valida con él | Cualquiera puede forjar tokens (incluido rol admin) → auth inexistente | El secreto vive **solo en la API** (`JWT_SECRET` del `.env`); ignorar/validar el header. Documentar |
| S3 | Token que **no expira** | Token robado = acceso permanente | Usar `JWT_EXPIRES_IN` (1h en `.env.example`) o expiración larga + documentar |
| S4 | Contraseñas legibles desde la DB para soporte | Almacenamiento en texto plano | Hash (bcrypt/argon2); soporte resetea, no lee. Documentar |
| S5 | Error 401 indicando "usuario no existe" vs "contraseña incorrecta" | Enumeración de usuarios | Mensaje genérico "credenciales inválidas" |
| S6 | Token en el **body** para POST/PUT/DELETE | Inconsistente, mezcla auth con payload | Siempre `Authorization: Bearer`; opcionalmente tolerar `token` en body |
| S7 | Eliminar con `GET /products/:id/delete` desde un enlace | GET no debe mutar (CSRF, prefetch, crawlers) | `DELETE /products/:id`; mantener alias GET solo si se decide cumplir literal |
| S8 | Respuesta con el mensaje técnico completo del error | Fuga de stack traces / SQL | Filtro global: mensaje genérico + `correlationId`; detalle solo en logs |
| S9 | CORS desde cualquier origen | Superficie de ataque | Whitelist con `CORS_ORIGIN` (http://localhost:3001) |
| S10 | Token en `localStorage` | Expuesto a XSS | Aceptable para la prueba (requisito explícito); mencionar cookie httpOnly como alternativa |
| S11 | `POST /load` sin token | Cualquiera recarga/altera datos | Preferir carga por comando CLI (`npm run seed`); si es endpoint, deshabilitarlo fuera de dev |

### Datos e integridad
| # | Requisito literal | Problema | Recomendación |
|---|---|---|---|
| D1 | Guardar `UpcCode` como **campo numérico** | Pierde ceros a la izquierda (`010433218194` → `10433218194`, colisiona con fila 103) | `char(12)`/`varchar(12)` + `CHECK (upc ~ '^\d{12}$')` + índice único |
| D2 | Front envía `DateAdded`, `AddedBy`, `UpdatedDate`, `ModifiedBy` "tal como los ve" | Auditoría falsificable por el cliente | El servidor asigna fechas (UTC) y usuario (del JWT); ignora los del body |
| D3 | El Front descarga **todo** el listado para validar UPC duplicado | No escala, condición de carrera | Validación definitiva en API (409) + índice único; check previo en Front opcional |
| D4 | "Cargar todas las filas tal como vienen" vs UPC único + campos obligatorios | Contradicción directa (ver §11) | Cargar las válidas, **registrar las rechazadas con motivo** (tabla/reporte), nada se pierde silenciosamente |

## 11. Análisis de `data/productos.csv` (120 filas de datos, UTF-8 sin BOM)
Categorías válidas: `BEB` (BEB-AGU, BEB-ENE, BEB-GAS, BEB-JUG), `LAC` (LAC-LEC, LAC-QUE, LAC-YOG), `SNK` (SNK-DUL, SNK-GAL, SNK-NUE, SNK-PAP), `LIM` (LIM-DES, LIM-DET, LIM-PAP), `PAN` (PAN-DUL, PAN-MOL, PAN-TOR). Convención: `SubCategoryCode` = `<CategoryCode>-XXX`.
Usuarios de auditoría: acastro, dhernandez, jlopez, kmartinez, mrivera.

Filas problemáticas:
| Id | Problema | Tratamiento sugerido |
|---|---|---|
| 2 (×2) | Fila duplicada exacta (mismo UPC 778100434956) | Idempotencia: upsert, 1 producto |
| 9 vs 101 | Mismo UPC `731135748917`, distinta descripción | Conflicto de UPC → la primera gana / la más reciente gana (decidir) + reportar |
| 50 (×2) | Mismo `Id`, productos distintos | `Id` del CSV **no** es clave; usar UPC como clave natural |
| 102 | UPC con cero inicial `010433218194` | Rompe si se guarda numérico (D1) |
| 103 | UPC de 11 dígitos `10433218194` | Inválido (o colisiona con 102 si se rellena con 0) → rechazar |
| 104 | UPC en notación científica `4.24E+11` (corrupción Excel) | Rechazar |
| 105 | UPC con letra `O` en vez de `0` (`32871O122691`) | Rechazar (no autocorregir) |
| 106 | UPC con dígito verificador UPC-A inválido | Decidir: advertencia o rechazo |
| 107 | UPC con espacios `" 863794026546 "` | `trim` → válido |
| 108 | Códigos en minúscula `lac` / `lac-yog` | Normalizar a mayúsculas → válido |
| 109, 110 | Descripción con coma entre comillas / comillas escapadas | Requiere parser CSV real (no `split(',')`) → válidos |
| 111 | `UpcDescription` vacío | No es obligatorio por regla → aceptar (o rechazar, decidir) |
| 112 | SubCategoría `LAC-LEC` con Categoría `BEB` | Viola regla de pertenencia → rechazar |
| 113 | `CategoryCode` vacío | Obligatorio → rechazar (no inferir) |
| 114 | `SubCategoryCode` vacío | Obligatorio → rechazar |
| 115 | Fecha inexistente `2026-02-30` | Rechazar (o fecha nula + advertencia) |
| 116 | Fecha en formato `15/03/2026 10:00` | No ISO → rechazar |
| 117 | `UpdatedDate` anterior a `DateAdded` | Advertencia / rechazo (decidir) |
| 118 | Coma sin comillas en descripción → columnas desplazadas | Fila malformada → rechazar |
| 100 | Aparece al final, fuera de orden | Sin impacto |

La carga debe devolver un **resumen**: categorías, subcategorías y productos insertados/actualizados, más filas rechazadas con motivo.

## 12. Adaptación necesaria del framework ASDD
La plantilla ASDD (`../asd`) está configurada para **FastAPI + MongoDB + React/Vite + Firebase**. Antes de usar `/implement-*` hay que reescribir: `.claude/rules/{backend,frontend,database,testing}.md`, `.github/instructions/*.instructions.md`, `.github/copilot-instructions.md` (diccionario de dominio), `.claude/skills/implement-backend/patterns.py` y plantillas de tests (Jest en vez de pytest), y `rules/database.md` (hoy **prohíbe PostgreSQL**).
