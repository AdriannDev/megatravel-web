# Spec 017 · Web pública como el prototipo (portada y ficha)

Estado: **aprobada** por el responsable (2026-12-12)
Diseño de origen: `docs/superpowers/specs/2026-12-11-prototipo-fidelidad-y-operaciones-design.md` (§2 regla de prioridad, §9 fase 3).
Referencia: `prototipos-mega-web` @ `7ab149e` — portada `operaciones-next/components/home/{home.tsx,catalog.ts,chrome.tsx}` y `operaciones-next/app/home.css`; ficha `prototipo landing/src/` en modo `embedded` (`App.tsx`, `components/{Presentation,Departures,ProgramSections,ProgramDialogs,Carousel,common}.tsx`, `styles.css`, `responsive.css`), montada por `operaciones-next/app/programas/[slug]/` dentro del marco de la portada.
Depende de: specs 015 y 016. UX: `ux.md`. Plan: `docs/superpowers/plans/2026-12-12-017-web-publica-prototipo.md`. Sin dependencias npm nuevas (lucide-react ya aprobado en ADR-007).

## 1. Problema y objetivo

La portada ya sigue al prototipo en orden y estructura, pero difiere en la tarjeta, los filtros, los textos y los tonos. La ficha del programa conserva el aspecto antiguo de la spec 004 (la 013 R9 prohibía tocarla) y le faltan galería con modal, navegación fija, barra móvil, modales, carruseles, banderas, logos y el calendario del prototipo.

Al terminar esta spec, `/` y `/programas/[codigo]` se ven y se comportan como el prototipo, con datos reales. **Enmienda la 013 R9**: la ficha usa el marco de la portada (`--font-home`, cabecera y pie) y sus tokens.

Excepciones aprobadas al prototipo: precios **solo en USD**; **aerolínea y origen del programa**; salidas agotadas ocultas; el número de cupos respeta «cupo visible» (D3); los filtros de la portada los fija el responsable (D1); un bloque sin datos se oculta, nunca se rellena con contenido de ejemplo.

## 2. Portada (`/`)

| Elemento | Cambio |
|---|---|
| Tarjeta | Fila **Origen / Destino** (`origin` del programa, «Por confirmar» si falta; destino oculto si falta). Caja «Próxima salida». «Consulta disponibilidad con un asesor» con enlace a WhatsApp. «Desde» + precio + anterior tachado en una línea. **Condición de precio** de la salida más barata. Insignia amarilla con la **promoción de tarjeta** (`cardPromotions`) o «Nuevo». «Últimos cupos» (texto nuevo). |
| Reservar y Descriptivo | Texto «Reservar». Sin `bookingUrl` lleva a `/programas/[codigo]#salidas`; sin `descriptionUrl`, «Ver descriptivo» lleva a `#descriptivo` (como el prototipo). |
| Filtros | Grupos finales, en este orden: **Zona, País, Mes de salida, Aerolínea, Categoría (de hotel), Promoción, Naviera** (D1). Se quitan Fecha desde/hasta, Destino y Duración; los parámetros antiguos (`desde`, `hasta`, `destino`, `duracion`) se ignoran sin error. |
| Buscador | El texto busca también en **ciudades, países, zonas, destino, aerolíneas (nombre y código IATA) y naviera** del programa, además de lo que ya indexa (D2). |
| Catálogo | Paginación numerada con «…» y flechas. Pestaña «Todas las salidas». Contador con icono de avión. Textos del encabezado y del estado vacío del prototipo. Banners del final del catálogo siempre visibles. Rompetráfico solo si la página tiene más de 6 tarjetas. Nota legal siempre visible. |
| Tonos | Los del prototipo: Reservar naranja con texto `#291400` (retira la desviación AA D4(a) de ese botón), insignia `#ffdb54`/`#3a2203`, acento azul `#0049fc` en filtros, caja de fecha `#edf3ff`. El resto de D4(a) sigue vigente. |
| Se mantiene | Orden de secciones, hoja inferior de filtros en móvil, beneficios con desplazamiento, estilo `flash_sale` de la promoción para la tarjeta destacada, tamaños de letra legibles (no se copia la letra de 6,5 px del prototipo en móvil). |

## 3. Ficha (`/programas/[codigo]`)

Secciones en el orden del prototipo (detalle visual e interacciones en `ux.md`):

1. Migas y encabezado (antetítulo con zonas y código, H1, «Reservar ahora», «Contactar asesor» que abre el diálogo de contacto).
2. **Galería** con contador, miniaturas (hasta 6, «+N fotos») y **modal** (flechas, ← →, deslizar, pase automático de 2,8 s con pausa, Escape, foco devuelto).
3. **Países con bandera** y ciudades; herramientas Imprimir, Copiar enlace y Compartir (`navigator.share` con respaldo). Word, PDF y «Contenido para redes» quedan para la spec 006.
4. Estadísticas con iconos, panel de precio (con anterior tachado), **vuelo con logos** de las aerolíneas del programa.
5. Resumen de fechas en acordeón (cerrado en móvil); un día elige la salida, cambia el mes del calendario y lleva el foco a su fila.
6. **Navegación fija** con anclas (solo de las secciones con contenido), seguimiento del scroll (`aria-current`) y «Reservar»; oculta en móvil.
7. **Salidas**: calendario que navega solo entre meses con salidas, selector de mes, leyenda; lista del mes elegido con «Ver las N salidas»; fila con fecha, regreso, cupos (D3), precio, insignias Disponible / Últimos cupos / promoción, «Reservar» y «Cotizar ahora» (WhatsApp con la fecha). Descripción = condición de precio.
8. Incluye / No incluye con iconos, «Ver descriptivo original», tarjeta del reel; Requisitos del viaje (se conserva, no está en el prototipo).
9. **Itinerario**: vista de 3 días, «N días más», carrusel de fotos y **modal** con el itinerario completo.
10. Hoteles (tabla en escritorio, lista en móvil) con notas; Tarifas con notas; **Suplementos** (2 filas + **modal** completo).
11. Tours opcionales en **carrusel** con imagen y ciudad (marcador sin foto de ejemplo si no hay imagen).
12. Experiencias de pasajeros con desplazamiento automático (se para con hover, foco o movimiento reducido) y modal de galería.
13. **Relacionados** en carrusel (hasta 8, manuales o por cualquier zona compartida) con **modal** de resumen.
14. Condiciones del programa, botón «Ver términos y condiciones generales» (D4) y aviso legal.
15. **Barra móvil** fija (≤ 760 px) con precio, «Cotizar» y «Reservar».

Se quita la sección «Contacto comercial» (pasa al diálogo de contacto y al pie). Impresión oculta marco, navegación, barra móvil y reel.

## 4. Datos

- `ProgramJson` y `GET /api/programas/[codigo]` **no cambian** (contrato del API 002).
- `PublishedProgramDetail` se amplía: `countries {name, iso2, flagUrl}`, `airlines {name, iata, logoUrl, logoBg}`, tours `{…, city, imageUrl}` (de `tour_catalog`; los propios sin imagen), relacionados hasta 8 por cualquier zona compartida, `generalTermsUrl`.
- Bandera: `flag_key`; si falta, emoji desde `iso2`; si tampoco, solo el nombre.
- Migración `drizzle/0011_terminos_generales.sql`: `settings.general_terms_url` texto nulo (HTTPS). Editable en el CMS (Catálogos → Configuración), permiso de configuración existente.
- Catálogo: parámetros, facetas y filtrado según §2 (D1); índice de búsqueda ampliado (D2).

## 5. Requisitos

| ID | Requisito | Criterio de aceptación |
|---|---|---|
| R1 | La tarjeta de la portada **deberá** mostrar origen, destino, «Próxima salida», condición de precio, insignia de promoción de tarjeta o «Nuevo», «Últimos cupos» y los enlaces de Reservar y Descriptivo de §2. | Tests de `program-card` por caso (con y sin `bookingUrl`, `descriptionUrl`, `origin`, `destination`, `cardPromotions`). |
| R2 | Los filtros **deberán** ser exactamente los de D1, en ese orden, y los parámetros retirados se ignorarán. | Tests de `public-catalog-params` y `catalog-filters`; `/?duracion=1-7` responde 200 y no filtra. |
| R3 | El buscador **deberá** encontrar programas por ciudad, país, zona, destino, aerolínea (nombre o IATA) y naviera. | Tests de `public-catalog` con un caso por campo. |
| R4 | La ficha **deberá** tener las secciones de §3 en ese orden, ocultando las que no tengan datos, sin contenido de ejemplo. | Tests de `program-detail` con programa completo y mínimo. |
| R5 | Galería, itinerario, suplementos, relacionados y contacto **deberán** abrirse en diálogos accesibles (`<dialog>`, Escape, foco inicial y devuelto, fondo que cierra). | Tests de componentes y QA de teclado. |
| R6 | El calendario de salidas **deberá** navegar solo entre meses con salidas y mostrar la lista del mes elegido; elegir un día del resumen enfoca su fila. | Tests de `departures-calendar`. |
| R7 | Cada salida **deberá** mostrar «N cupos disponibles» solo con cupo visible; si no, solo la insignia (D3). Nunca «Agotado». | Tests con `quota` nulo y numérico. |
| R8 | La ficha **deberá** mostrar banderas y logos de aerolínea desde los catálogos, con los respaldos de §4. | Tests de `public-detail`. |
| R9 | `settings.general_terms_url` **deberá** editarse en Configuración y mostrarse en la ficha; sin valor, el botón se oculta. | Tests de migración, de la acción de Configuración y de la ficha. |
| R10 | La navegación fija y la barra móvil **deberán** aparecer según el ancho (> 760 px / ≤ 760 px) sin tapar contenido. | QA a 360, 768 y 1280 px. |
| R11 | Accesibilidad: foco visible, objetivos táctiles ≥ 44 px (también los puntos de carrusel), `prefers-reduced-motion` respetado, sin desplazamiento horizontal. | axe sin hallazgos fuera de D4(a) vigente; QA de teclado. |
| R12 | `GET /api/programas/[codigo]` **no deberá** cambiar. | Test `toStrictEqual` contra la respuesta actual. |

## 6. No debe cambiar

- El CMS (salvo el campo de Configuración de R9) y Operaciones.
- `ProgramJson` y el API público.
- Las reglas de visibilidad (salidas agotadas o retiradas ocultas, `quota_visible`, «Últimos cupos» por umbral o forzado).

## 7. Decisiones

- **D1 · Filtros** (responsable, 2026-12-12): Zona, País, Mes de salida, Aerolínea, Categoría (de hotel), Promoción, Naviera. Destino deja de ser filtro porque serían las ciudades y la lista crecería mucho: se cubre con el buscador. Origen, Programa, Duración y Fecha desde/hasta no se incluyen.
- **D2 · Buscador** (responsable, 2026-12-12): encuentra programas por cualquier ciudad, país o aerolínea asignada, además de zonas, destino, naviera y el contenido ya indexado. **Sustituida el 2026-12-22 por 022 (R20).**
- **D3 · Cupos por salida** (responsable, 2026-12-12): «N cupos disponibles» solo si la salida tiene cupo visible.
- **D4 · Términos generales** (responsable, 2026-12-12): campo `general_terms_url` en Configuración.
- **D5 · Reservar, Descriptivo y tonos**: mandan los del prototipo (regla de prioridad del diseño §2).
- **D6** · Rutinarias: se conserva «Requisitos del viaje»; se mantiene el precio anterior tachado (RF-53); se omite la línea de alojamiento del itinerario (no hay dato); todos los logos de aerolínea del programa; Word, PDF y redes en la 006.
