# Escenarios Gherkin: Catálogo y carga inicial (SPEC-001 / HU-01)

Fuente: `.github/specs/catalogo-carga-inicial.spec.md`. Los datos de la carga son los del CSV oficial del reto (`data/productos.csv`), por lo que se citan por Id de fila.

## Flujos críticos identificados

| Flujo | Impacto | Etiqueta |
|-------|---------|----------|
| Carga completa 5 / 17 / 109 con resumen | Alto | `@smoke @critico` |
| Filas inválidas rechazadas y registradas con motivo | Alto | `@error-path` |
| Idempotencia y no pisar ediciones | Alto | `@edge-case @critico` |
| UPC con cero inicial, espacios, notación científica | Alto | `@edge-case` |
| Atomicidad ante fallo | Alto | `@error-path` |
| Usuarios semilla con contraseña protegida | Alto | `@seguridad` |

```gherkin
#language: es
Característica: Estructura del catálogo y carga inicial desde el archivo CSV
  Como dueño del catálogo
  Quiero que los productos se carguen organizados en categorías y subcategorías
  Para arrancar el sistema con la información actual sin capturarla a mano

  Antecedentes:
    Dado que existe el archivo oficial de productos con 120 filas de datos

  @smoke @critico
  Escenario: Las relaciones del catálogo son navegables
    Dado que la carga inicial terminó
    Cuando consulto la categoría "BEB"
    Entonces obtengo sus subcategorías "BEB-AGU", "BEB-ENE", "BEB-GAS" y "BEB-JUG"
    Y desde una subcategoría obtengo sus productos y la categoría a la que pertenece

  @critico
  Escenario: Cada producto pertenece a una sola subcategoría
    Dado que existe un producto cargado
    Cuando reviso su clasificación
    Entonces tiene exactamente una subcategoría
    Y a través de ella tiene una categoría
    Y no es posible guardar un producto sin subcategoría

  @smoke @critico
  Escenario: Carga de todas las filas válidas
    Dado que la base de datos está vacía
    Cuando ejecuto la carga inicial
    Entonces se registran 5 categorías, 17 subcategorías y 109 productos
    Y las 11 filas no cargadas quedan registradas con su motivo
    Y ninguna fila se pierde en silencio

  @smoke
  Escenario: La carga muestra un resumen completo
    Dado que la carga finalizó
    Cuando reviso la salida del comando
    Entonces veo las filas leídas igual a 120
    Y veo insertados, actualizados y sin cambios por categorías, subcategorías, productos y usuarios
    Y veo 9 filas rechazadas, 2 duplicadas y 3 con advertencia
    Y cada incidencia indica número de línea, Id de origen y motivo

  @smoke @seguridad
  Escenario: Los usuarios semilla quedan listos para iniciar sesión
    Dado que la carga inicial terminó
    Cuando consulto los usuarios del sistema
    Entonces existe un usuario administrador y un usuario manager
    Y sus contraseñas no son legibles en la base de datos

  @error-path
  Esquema del escenario: Las filas inválidas no se cargan pero se registran
    Dado que el archivo contiene la fila con Id "<id>" en la línea "<linea>"
    Cuando ejecuto la carga inicial
    Entonces esa fila no crea ningún producto
    Y queda registrada como rechazada con el motivo "<motivo>"
    Y se conserva el contenido original de la línea

    Ejemplos:
      | id  | linea | motivo                                          |
      | 103 | 32    | UPC con 11 dígitos                              |
      | 104 | 39    | UPC en notación científica                      |
      | 105 | 45    | UPC con letra O en lugar de cero                |
      | 112 | 81    | subcategoría que no pertenece a la categoría    |
      | 113 | 86    | categoría vacía                                 |
      | 114 | 91    | subcategoría vacía                              |
      | 115 | 101   | fecha de alta inexistente (30 de febrero)       |
      | 116 | 106   | fecha de alta con formato día/mes/año           |
      | 118 | 116   | número de columnas incorrecto                   |

  @error-path @critico
  Escenario: Un fallo inesperado no deja datos a medias
    Dado que el archivo de productos no existe o la base de datos no responde
    Cuando ejecuto la carga inicial
    Entonces no queda ningún dato parcial en la base
    Y el comando termina con un código de error distinto de cero
    Y muestra un mensaje claro

  @edge-case @critico
  Escenario: La carga repetida no duplica información
    Dado que la carga ya se ejecutó una vez
    Cuando la ejecuto nuevamente
    Entonces siguen existiendo 5 categorías, 17 subcategorías, 109 productos y 2 usuarios
    Y el resumen reporta 0 insertados

  @edge-case
  Esquema del escenario: UPC con ceros a la izquierda o espacios se conserva
    Dado que el archivo contiene la fila con Id "<id>" y UPC "<upc_origen>"
    Cuando ejecuto la carga inicial
    Entonces el producto se guarda con el UPC "<upc_guardado>" de 12 caracteres

    Ejemplos:
      | id  | upc_origen     | upc_guardado |
      | 102 | 010433218194   | 010433218194 |
      | 107 |  863794026546  | 863794026546 |

  @edge-case
  Esquema del escenario: Normalización de códigos y descripciones con comillas
    Dado que el archivo contiene la fila con Id "<id>" con <particularidad>
    Cuando ejecuto la carga inicial
    Entonces el producto se guarda con <resultado>
    Y ninguna columna se desplaza

    Ejemplos:
      | id  | particularidad                         | resultado                              |
      | 108 | categoría "lac" y subcategoría "lac-yog" | códigos "LAC" y "LAC-YOG"             |
      | 109 | descripción con coma entre comillas    | la descripción completa                |
      | 110 | descripción con comillas escapadas     | la descripción completa con comillas   |

  @edge-case
  Escenario: Un UPC repetido se resuelve a favor del dato más reciente
    Dado que la fila con Id 2 aparece dos veces idéntica
    Y que el UPC 731135748917 aparece en las filas con Id 9 y Id 101 con datos distintos
    Cuando ejecuto la carga inicial
    Entonces existe un solo producto por UPC
    Y para el UPC repetido prevalece la fila con fecha de modificación más reciente (Id 101)
    Y las filas descartadas quedan registradas como duplicadas

  @edge-case
  Escenario: Un mismo Id de origen con productos distintos carga ambos
    Dado que el Id 50 aparece dos veces con UPC diferentes
    Cuando ejecuto la carga inicial
    Entonces se cargan los dos productos

  @edge-case
  Esquema del escenario: Las advertencias de calidad cargan el producto igualmente
    Dado que la fila con Id "<id>" presenta "<problema>"
    Cuando ejecuto la carga inicial
    Entonces el producto se carga
    Y queda registrada una advertencia con el motivo "<problema>"

    Ejemplos:
      | id  | problema                                  |
      | 106 | dígito verificador del UPC inválido       |
      | 111 | descripción vacía                         |
      | 117 | fecha de modificación anterior a la de alta |

  @edge-case @critico
  Escenario: Una recarga no pisa ediciones más recientes
    Dado que un producto cargado fue editado desde la aplicación después de la fecha del archivo
    Cuando ejecuto la carga nuevamente
    Entonces el producto conserva la edición
    Y solo se actualiza si la fecha de modificación del archivo es más reciente
```

Total: 14 escenarios (9 filas en el esquema de rechazos, 2 en UPC, 3 en normalización, 3 en advertencias).

## Datos de prueba

| Escenario | Campo | Válido | Inválido | Borde |
|-----------|-------|--------|----------|-------|
| Rechazos | UPC | Id 1 (12 dígitos) | Id 103 `10433218194`; Id 104 `4.24E+11`; Id 105 `32871O122691` | Id 102 `010433218194`; Id 107 con espacios |
| Rechazos | Subcategoría/Categoría | Id 1 | Id 112 (LAC-LEC con BEB); Id 113 y 114 vacías | Id 108 minúsculas (válido) |
| Rechazos | Fechas | `YYYY-MM-DDTHH:mm:ssZ` | Id 115 `2026-02-30`; Id 116 `15/03/2026 10:00` | Id 117 modificación < alta (advertencia) |
| Rechazos | Estructura | 9 columnas | Id 118 (coma sin comillas, 10 columnas) | Id 109, 110 (comillas) |
| Duplicados | UPC | Id 2 una vez | Id 2 repetido idéntico | Id 9 vs 101 (UPC 731135748917); Id 50 repetido con UPC distintos |
| Advertencias | Calidad | Id 1 | Id 106 dígito verificador (UPC 600133890832) | Id 111 descripción vacía |
| Fallo | Archivo | ruta existente | ruta inexistente | base de datos caída |
| Recarga | Edición previa | producto sin editar | producto editado con fecha posterior al CSV | fecha igual (empate: no se actualiza) |

## Cobertura automatizada

| Escenario | Cobertura |
|-----------|-----------|
| Relaciones navegables | manual (sin test de repositorio ni consulta SQL contra DB real) |
| Una sola subcategoría | manual (FK NOT NULL verificada solo en migración) |
| Carga de todas las filas válidas | `backend/src/seed/seed.service.spec.ts` > "loads the real CSV and builds the expected summary" (repositorios mockeados) |
| Resumen de la carga | `seed.service.spec.ts` > "loads the real CSV...", "lists exactly the nine rejected source ids...", "reports the duplicates and warnings..." |
| Usuarios semilla | manual (no hay test del upsert de usuarios ni del hash) |
| Filas inválidas (9) | `backend/src/seed/csv-row.validator.spec.ts` > "rejects Id 112/113/114/115/116...", "rejects a row with 10 fields (Id 118)"; `seed.service.spec.ts` > "lists exactly the nine rejected source ids". Ids 103, 104 y 105: `csv-row.validator.spec.ts` > "rejects Id %s with UPC_INVALID_FORMAT" (test parametrizado) |
| Fallo inesperado | parcial: `seed.service.spec.ts` > "rejects with 'CSV file not found'..."; rollback transaccional y código de salida: manual |
| Idempotencia | parcial: `seed.service.spec.ts` > "reports 0 inserted and 109 unchanged when the database is already loaded" (mock, no valida `ON CONFLICT` real) |
| UPC con ceros y espacios | `csv-row.validator.spec.ts` > "keeps the leading zero of UPC 010433218194 (Id 102)", "trims the spaces around the UPC (Id 107)" |
| Normalización y comillas | `csv-row.validator.spec.ts` > "uppercases lowercase category and subcategory codes (Id 108)", "keeps a description containing a comma intact (Id 109)", "...quotes intact (Id 110)" |
| UPC repetido | `seed.service.spec.ts` > `resolveDuplicates` (Id 2, Id 9/101, empate, fecha anterior) |
| Id 50 repetido | `seed.service.spec.ts` > "keeps both rows when the source Id repeats but the UPCs differ (Id 50)" |
| Advertencias | `csv-row.validator.spec.ts` > "warns UPC_CHECK_DIGIT_INVALID for Id 106...", "warns DESCRIPTION_EMPTY for Id 111...", "warns UPDATED_BEFORE_ADDED for Id 117..." |
| Recarga no pisa ediciones | manual (depende del `WHERE products.updated_date < EXCLUDED.updated_date` en PostgreSQL real; los mocks no lo ejercitan) |
