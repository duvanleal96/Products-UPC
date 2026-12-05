---
id: SPEC-006
status: IN_PROGRESS
feature: mejoras-visuales
created: 2026-12-04
updated: 2026-12-04
author: spec-generator
version: "1.0"
related-specs: [SPEC-002, SPEC-003]
source: Solicitud del usuario — "haz mejoras visuales en el front, el diseño es muy sencillo; la contraseña debe poderse ver"
---

# Spec: Mejoras visuales del Front y contraseña visible

> **Estado:** `DRAFT` → aprobar con `status: APPROVED` antes de iniciar implementación.
> **Ciclo de vida:** DRAFT → APPROVED → IN_PROGRESS → IMPLEMENTED → DEPRECATED
> **Stack:** Next.js 15 App Router · CSS Modules · Jest + React Testing Library

---

## 1. REQUERIMIENTOS

### Descripción
Rediseño visual del Front sin cambiar su comportamiento ni sus contratos con la API: sistema de diseño con tokens (color, tipografía, espaciado, sombras, radios), iconos, cabecera de aplicación, login en dos columnas, listado con resumen, filtros y tabla más legibles, detalle y formulario organizados en secciones, estados de carga y vacío, y diseño responsive. Además, el campo contraseña del login permite **mostrar u ocultar** su contenido.

### Requerimiento de Negocio
**Como** usuario del catálogo (admin o manager), **quiero** una interfaz más clara y cuidada y poder ver la contraseña que escribo, **para** trabajar con más comodidad y evitar errores al iniciar sesión.

### Historias de Usuario

#### HU-UX-01: Contraseña visible

```
Como:        Usuario
Quiero:      mostrar u ocultar la contraseña mientras la escribo
Para:        comprobar que la escribí bien antes de iniciar sesión

Prioridad:   Must (pedido explícito)
Estimación:  XS
Dependencias: SPEC-002
Capa:        Frontend
```

#### HU-UX-02: Interfaz más cuidada

```
Como:        Usuario
Quiero:      una interfaz con mejor jerarquía visual, iconos, estados y diseño responsive
Para:        encontrar y operar productos con menos esfuerzo

Prioridad:   Should
Estimación:  M
Dependencias: SPEC-002, SPEC-003
Capa:        Frontend
```

#### Criterios de Aceptación

**Happy Path**
```gherkin
CRITERIO-6.1: Mostrar la contraseña
  Dado que:  escribí una contraseña en el login
  Cuando:    pulso el botón con el icono de ojo ("Mostrar contraseña")
  Entonces:  el campo muestra el texto en claro y el botón pasa a "Ocultar contraseña" (aria-pressed=true)
  Y:         al pulsarlo de nuevo, el campo vuelve a ocultarse

CRITERIO-6.2: Aviso de Bloq Mayús
  Dado que:  estoy escribiendo en el campo contraseña
  Cuando:    Bloq Mayús está activo
  Entonces:  veo el aviso "Bloq Mayús está activado"

CRITERIO-6.3: Login en dos columnas
  Dado que:  abro /login en escritorio
  Cuando:    se carga la página
  Entonces:  veo un panel de marca (nombre de la aplicación y descripción breve) y la tarjeta del formulario
  Y:         en móvil solo se muestra la tarjeta del formulario

CRITERIO-6.4: Cabecera de aplicación
  Dado que:  inicié sesión
  Cuando:    navego por el catálogo
  Entonces:  veo una cabecera fija con el logo, el nombre de la aplicación, mis iniciales, mi usuario,
             una insignia de rol (admin / manager) y el botón "Cerrar sesión"

CRITERIO-6.5: Listado más legible
  Dado que:  abro /products
  Cuando:    se cargan los productos
  Entonces:  veo tarjetas de resumen (productos, categorías y subcategorías, calculados en el Front),
             una barra de búsqueda con icono, el filtro por categoría y la tabla con cabecera fija,
             filas resaltadas al pasar el cursor, UPC en tipografía monoespaciada e insignias de color por categoría
  Y:         las acciones Editar y Eliminar son botones con icono y nombre accesible

CRITERIO-6.6: Estados de carga y vacío
  Dado que:  los datos se están cargando o el filtro no tiene resultados
  Cuando:    veo el listado
  Entonces:  aparecen filas esqueleto mientras carga y un estado vacío con mensaje e icono si no hay resultados

CRITERIO-6.7: Detalle y formulario por secciones
  Dado que:  abro el detalle o el formulario de un producto
  Cuando:    se muestra la página
  Entonces:  la información se agrupa en tarjetas "Identificación", "Clasificación" y "Auditoría",
             con una ruta de navegación (Productos › …) y las acciones agrupadas
  Y:         el campo descripción muestra un contador de caracteres (máx. 255)
```

**Error Path**
```gherkin
CRITERIO-6.8: Errores visibles y accesibles
  Dado que:  hay errores de validación o de la API
  Cuando:    se muestran
  Entonces:  el campo afectado se marca en rojo con icono y mensaje, y los avisos mantienen role="alert"
```

**Edge Case**
```gherkin
CRITERIO-6.9: Responsive
  Dado que:  uso una pantalla de menos de 720 px
  Cuando:    abro el listado
  Entonces:  cada producto se muestra como una tarjeta apilada en lugar de una fila de tabla

CRITERIO-6.10: Accesibilidad y movimiento reducido
  Dado que:  navego con teclado o tengo activado "reducir movimiento"
  Cuando:    uso la aplicación
  Entonces:  todos los controles tienen foco visible, el contraste cumple WCAG AA
             y no hay animaciones si el sistema pide reducir movimiento

CRITERIO-6.11: Sin cambios de comportamiento
  Dado que:  existen 63 tests del Front
  Cuando:    se aplica el rediseño
  Entonces:  todos siguen pasando sin cambiar sus aserciones de comportamiento (textos, roles y flujos)
```

### Reglas de Negocio
1. No cambia ningún contrato con la API ni ninguna regla de negocio, permiso o validación.
2. Se conservan los textos y nombres accesibles que usan los tests y los usuarios ("Nuevo producto", "Ver", "Editar", "Eliminar", "Cerrar sesión", mensajes de error).
3. El botón de mostrar contraseña es `type="button"` (no envía el formulario) y no cambia el `autocomplete`.

---

## 2. DISEÑO

### Modelos de Datos / API
Sin cambios.

### Sistema de diseño (`app/globals.css`)
| Token | Valor propuesto | Uso |
|-------|-----------------|-----|
| `--color-primary` / `-hover` / `-soft` | índigo `#4338ca` / `#3730a3` / `#eef2ff` | Botones principales, enlaces, foco |
| `--color-accent` | teal `#0f766e` | Insignias y detalles |
| `--color-danger` / `-soft` | `#b91c1c` / `#fef2f2` | Eliminar, errores |
| `--color-success` / `-soft` | `#15803d` / `#f0fdf4` | Confirmaciones |
| `--color-bg`, `--color-surface`, `--color-border`, `--color-text`, `--color-muted` | escala de grises fría (`#f6f7fb`, `#ffffff`, `#e4e7ec`, `#101828`, `#667085`) | Fondo, tarjetas, texto |
| `--radius-sm/md/lg` | 6 / 10 / 16 px | Controles, tarjetas, modales |
| `--shadow-sm/md/lg` | sombras suaves en capas | Tarjetas, cabecera, diálogo |
| `--space-1…8` | escala de 4 px | Espaciado consistente |
| `--font-sans` / `--font-mono` | pila del sistema (`Inter` si está instalada) / `ui-monospace, SFMono-Regular, Menlo` | Texto / UPC y fechas ISO |
| `--focus-ring` | `0 0 0 3px` del primario al 35 % | Foco visible |

Colores de insignia por categoría (`BEB` azul, `LAC` cian, `SNK` ámbar, `LIM` violeta, `PAN` naranja; otras → gris), con contraste AA.

### Componentes
| Componente | Archivo | Cambio |
|------------|---------|--------|
| `Icon` | `components/Icon.tsx` | **Nuevo**. Iconos SVG en línea (ojo, ojo tachado, buscar, más, lápiz, papelera, ojo de "ver", salir, caja/catálogo, alerta, check, flecha). `aria-hidden` por defecto. Sin dependencias nuevas |
| `PasswordInput` | `components/PasswordInput.tsx` | **Nuevo**. Input + botón de mostrar/ocultar (`aria-pressed`, `aria-label` dinámico, `aria-controls`) + aviso de Bloq Mayús. Reenvía `ref` para react-hook-form |
| `LoginForm` | `components/LoginForm.tsx` | Usa `PasswordInput`; inputs con icono; botón con indicador de carga |
| `app/login/page.tsx` | — | Layout en dos columnas (panel de marca con degradado + tarjeta); una columna en móvil |
| `Navbar` | `components/Navbar.tsx` | Cabecera fija: logo, nombre, avatar con iniciales, usuario, insignia de rol, "Cerrar sesión" con icono |
| `StatCards` | `components/StatCards.tsx` | **Nuevo**. Tarjetas de resumen calculadas a partir de los productos cargados |
| `ProductFilters` | `components/ProductFilters.tsx` | Búsqueda con icono y botón para limpiar; select de categoría estilizado |
| `ProductTable` | `components/ProductTable.tsx` | Cabecera fija, filas con hover, UPC monoespaciado, `CategoryBadge`, acciones con icono (nombre accesible intacto), filas esqueleto, estado vacío, tarjetas en móvil |
| `CategoryBadge` | `components/CategoryBadge.tsx` | **Nuevo**. Insignia de color por código de categoría |
| `ProductForm` | `components/ProductForm.tsx` | Secciones en tarjetas, textos de ayuda, contador de caracteres, barra de acciones |
| Detalle | `app/products/[id]/page.tsx` | Ruta de navegación y tarjetas Identificación / Clasificación / Auditoría |
| `ConfirmDialog` | `components/ConfirmDialog.tsx` | Fondo con desenfoque, icono de advertencia, botón de peligro |
| `Notice` | `components/Notice.tsx` | Estilo de aviso con icono (éxito / error) |

### Decisiones sobre requisitos en conflicto
> Ningún requisito del reto entra en conflicto con este feature; se registran las decisiones de diseño.

| ID | Situación | Decisión propuesta | Justificación |
|----|-----------|--------------------|---------------|
| UX.a | Librería de componentes o de iconos | **No** se añaden dependencias: CSS Modules (regla del proyecto) e iconos SVG propios | Mantiene el bundle ligero y respeta `.claude/rules/frontend.md` (prohíbe Tailwind/Bootstrap/CSS-in-JS) |
| UX.b | Fuente web (`next/font/google`) | Pila de fuentes del sistema | El build de Docker no depende de descargar fuentes y no hay que ajustar la CSP |
| UX.c | Mostrar credenciales de demo en el login | **No** se muestran | Están en el README; publicarlas en la UI sería una mala práctica aunque sean de demo |
| UX.d | Modo oscuro | Fuera de alcance | No pedido; se puede añadir con los mismos tokens |

### Notas de Implementación
- No tocar `services/`, `hooks/`, `lib/api-client.ts` ni la lógica de los componentes salvo lo necesario para el marcado.
- Mantener roles, `label`s y textos que consultan los tests; si un test depende de una estructura que cambia, ajustar solo el selector, nunca la aserción de comportamiento.
- Respetar la CSP: nada de estilos ni scripts externos.
- `prefers-reduced-motion: reduce` desactiva transiciones y el esqueleto animado.

---

## 3. LISTA DE TAREAS

### Frontend
- [ ] Tokens y estilos base en `globals.css` (incluido foco visible y movimiento reducido)
- [ ] `Icon`, `PasswordInput`, `CategoryBadge`, `StatCards`
- [ ] Login en dos columnas con `PasswordInput` y aviso de Bloq Mayús
- [ ] `Navbar` con avatar e insignia de rol
- [ ] Listado: resumen, filtros, tabla, esqueleto, estado vacío, tarjetas en móvil
- [ ] Detalle y formulario por secciones; contador de caracteres
- [ ] `ConfirmDialog` y `Notice` restilizados
- [ ] `npm run build`, `npm run lint`, `npx tsc --noEmit`
- [ ] Verificación visual en el navegador (escritorio y móvil, admin y manager)

### Tests Frontend (Jest + RTL)
- [ ] `PasswordInput`: mostrar y ocultar (type y aria-pressed); el botón no envía el formulario; aviso de Bloq Mayús
- [ ] `StatCards`: totales correctos
- [ ] `CategoryBadge`: clase por categoría y fallback
- [ ] Los 63 tests existentes siguen pasando

### Entrega
- [ ] Reconstruir la imagen `web` y verificar con `docker compose up -d --build web`
- [ ] README: sin cambios funcionales; capturas opcionales
- [ ] Prompt/plan registrado en `ia/`
- [ ] Commit(s) Conventional Commits en inglés
- [ ] Actualizar estado spec: `status: IMPLEMENTED`
