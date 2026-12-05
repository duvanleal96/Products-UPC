# Requirements — Prueba Técnica Catálogo de Productos UPC

Entrada del pipeline ASDD: `requirements/<feature>.md` → `/generate-spec` → `specs/<feature>.spec.md` (APPROVED).

| Orden | Feature | Archivo | Estado |
|---|---|---|---|
| — | Contexto global (leer siempre) | `00-contexto-prueba.md` | REFERENCIA |
| 1 | Catálogo y carga inicial | `hu-01-catalogo-carga-inicial.md` | LISTO PARA SPEC |
| 2 | Autenticación | `hu-03-autenticacion.md` | LISTO PARA SPEC |
| 3 | CRUD de productos | `hu-02-crud-productos.md` | LISTO PARA SPEC |
| 4 | Consulta rol manager | `hu-04-consulta-manager.md` | LISTO PARA SPEC |
| 5 | Extras E1–E3 | `hu-extras.md` | LISTO PARA SPEC |

Orden recomendado: HU-03 antes que HU-02 porque los endpoints de productos dependen del guard de auth.
