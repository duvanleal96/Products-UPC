# Artefactos de QA: Catálogo de Productos UPC

Fase QA del proceso ASDD para SPEC-001, SPEC-002 y SPEC-003. SPEC-004 (health y Docker) queda fuera de este alcance.

## Índice

| Archivo | Contenido | Escenarios / elementos |
|---------|-----------|------------------------|
| `catalogo-carga-inicial-gherkin.md` | Gherkin de SPEC-001 con datos reales del CSV por Id | 14 escenarios (esquemas con 9 + 2 + 3 + 3 filas de ejemplos) |
| `autenticacion-gherkin.md` | Gherkin de SPEC-002 | 15 escenarios |
| `gestion-productos-gherkin.md` | Gherkin de SPEC-003 | 25 escenarios |
| `risk-matrix.md` | Matriz ASD del proyecto | 25 riesgos: 15 A, 7 S, 3 D |

Revisión del coordinador: se corrigieron los totales de escenarios (15 en autenticación, 25 en gestión de productos) y la fila de cobertura de los Ids 103–105 del catálogo.

## Resumen de brechas de cobertura (escenarios solo manuales o parciales)

Los tests existentes son unitarios, e2e con servicios simulados y tests de componentes. No hay base de datos real ni navegador en la automatización.

### Solo manuales
- SPEC-001: relaciones navegables; una sola subcategoría por producto (FK); usuarios semilla con hash; recarga que no pisa ediciones recientes.
- SPEC-002: usuario autenticado que abre `/login`; token vencido y algoritmo `none` en el guard; X-Jwt-Secret en rutas protegidas; token fabricado para crear un producto.
- SPEC-003: normalización (trim y mayúsculas) de los DTO; UPC con notación científica o letra en la API; pantallas `/products/[id]`, `/new` y `/edit` reales; mensaje de `errorId` en el Front; concurrencia real de altas.

### Parciales (la parte crítica está simulada)
- Carga completa e idempotencia: se prueban con repositorios simulados; no ejecutan `ON CONFLICT` ni el `WHERE updated_date <` en PostgreSQL.
- Atomicidad: solo se prueba el CSV inexistente; el rollback ante fallo en base de datos y el código de salida no.
- Logout: el contexto lo prueba, el botón del `Navbar` no tiene test.
- Auditoría y alta: los e2e simulan `ProductsService`; la fila final no se verifica en base de datos.

### Sin ningún test
- CORS (R-013), cabeceras CSP (R-002), validador de entorno de `JWT_SECRET` (R-018), ausencia de `POST /load` (R-017), `npm audit` (R-014) y ejecución bajo Node 20 y 22 (R-015).

## Acciones recomendadas antes del release
1. Ejecutar `npm run seed` dos veces sobre PostgreSQL real y comparar con 5 / 17 / 109 / 2 usuarios y 0 insertados en la segunda corrida; editar un producto y recargar.
2. Ejecutar `npm audit` y la suite completa en Node 20 y 22.
3. Añadir tests del validador de entorno, de CORS (e2e con `Origin` ajeno) y del hash del usuario semilla.
4. Completar las verificaciones en navegador pendientes de SPEC-002 y SPEC-003.
