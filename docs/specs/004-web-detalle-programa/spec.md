# Spec 004 · Web: detalle del programa (Parte 1 · componente reutilizable)

Estado: **borrador para revisión del Board** · Decisión del Board (2026-12-05): preparar solo el detalle reutilizable del programa para desbloquear la vista previa T19 (spec 009, P4 y R11) y la futura página pública; la ruta pública `/programas/[codigo]`, el cargador desde BD con relacionados automáticos y el cierre con otras specs se especificarán en la Parte 2.
Autor: Arquitecto · Requisitos que cubre (Parte 1): RF-06, RF-07, RF-09, RF-10, RF-12 a RF-16, RF-53 (parte de detalle), RF-54 a RF-56 (presentación reutilizable sin acciones externas de 005/006/007/008/010), RNF-04, RNF-08, RNF-10 a RNF-13 y RNF-15 (carga bajo demanda de embeds) · ADR: ADR-001 a ADR-005 (aceptados). No hace falta un ADR nuevo: no entra ninguna dependencia (§7).

## 1. Problema y objetivo
La vista previa del editor del CMS (spec 009, T19, P4 y R11) debe mostrar la página de detalle del programa tal como la verá el cliente antes de publicar, y la futura página pública `/programas/[codigo]` (004 Parte 2) necesita exactamente la misma presentación de bloques, calendario de salidas, tarifas, recurso visual y acciones de contacto y compartir.

Al terminar esta Parte 1:
- Existe un componente de servidor `ProgramDetail` en `src/components/programs/program-detail.tsx` que recibe `ProgramJson` ya cargado y props opcionales (contacto, aviso legal, enlace para compartir, medios, descargas y programas relacionados), sin hacer consultas propias.
- Todo bloque sin contenido se oculta automáticamente (RF-09). Las salidas se muestran en un calendario mensual interactivo y una lista agrupada por mes con «Reservar» (Meganet) y «Cotizar ahora» (WhatsApp prellenado), mostrando «Disponibilidad: N» solo cuando corresponde y «Últimas plazas» cuando está marcada, sin mostrar nunca «Agotado» ni origen.
- El recurso visual lateral de «Incluye / No incluye» (Instagram, TikTok, Facebook, YouTube, Vimeo o MP4) reutiliza un parser único y solo monta el `<iframe>` al pulsar reproducir y si se permiten embeds externos (RF-56, RNF-15).
- La barra de acciones (imprimir, copiar enlace, compartir y huecos opcionales para Word, PDF y «Contenido para redes») y los bloques dependientes de 005/006/010 (galería, experiencias de pasajeros, documento de condiciones) quedan listos por props sin bloquearse en esas specs.

## 2. Requisitos
| ID | Requisito (EARS) | Criterio de aceptación |
|---|---|---|
| R1 | El sistema **deberá** exponer un componente de servidor `ProgramDetail` en `src/components/programs/program-detail.tsx` que reciba `program: ProgramJson` y props opcionales (`contact`, `legalNotice`, `shareUrl`, `downloads`, `media`, `passengerPhotos`, `relatedPrograms`, `embedsAllowed`, `showPendingActions`), sin consultar la base de datos ni realizar peticiones de red, para servir a la web pública y a la vista previa T19 (spec 009, P4 y R11). | Inspección estática: `program-detail.tsx` no tiene `"use client"`, no importa `src/db` ni funciones de servidor de `export.ts` (solo `import type { ProgramJson }`). Test con `renderToStaticMarkup` sin BD. |
| R2 | El sistema **deberá** mostrar en el hero del detalle: zona, categorías, etiqueta destacada y «Crucero» si aplican, código `formatMtpe(code)`, título, indicadores de duración y ruta (`days`, `nights`, total de países y ciudades si > 0), precio «desde» en USD (con precio anterior tachado de la salida que fija `fromPrice` si es mayor), información de vuelo (`flightLabel`, `airRoute`, `airlines`), resumen de salidas por mes con enlace ancla `#salidas`, lista de países y ciudades (sin hotlinking de banderas ni logos), galería hero opcional (`media.heroImage`, `media.gallery`) y CTAs principales («Reservar ahora» y «Contactar asesor» por WhatsApp si aplican) (RF-06, RF-11, RF-53, RF-67). | Tests de componente: hero completo con indicadores, vuelo, países/ciudades, ancla `#salidas` y CTAs; `grep -rniE "flagcdn\|kiwi\.com" src/components/programs` sin resultados. |
| R3 | **Si** un bloque o sub-bloque del detalle no tiene contenido en `ProgramJson` ni en las props opcionales (vuelo, incluye, no incluye, requisitos, recurso visual, itinerario, hoteles, tarifas, suplementos, notas «Ten en cuenta», tours opcionales, experiencias de pasajeros, programas relacionados, condiciones o galería), **entonces** el sistema **deberá** ocultarlo por completo sin dejar encabezados ni contenedores vacíos (RF-09). | Test de componente con un `ProgramJson` mínimo (solo campos obligatorios y listas vacías): ninguna sección opcional aparece en el HTML. |
| R4 | El sistema **deberá** mostrar bajo países/ciudades la barra de acciones con «Imprimir» (`window.print()`), «Copiar enlace» y «Compartir» (menú accesible con copiar enlace, WhatsApp, correo `mailto:` y redes sociales sobre `shareUrl`), además de «Word», «PDF» y «Contenido para redes» cuando reciban URL válida en `downloads` (o estado pendiente desactivado según P2 y `ux.md`). **Si** `shareUrl` es nulo (p. ej. borrador en T19), **entonces** el sistema **deberá** desactivar «Copiar enlace» y «Compartir» con aviso para no exponer URLs privadas de `/admin` (RF-16, RF-55). | Tests de `ProgramActionBar`: con `shareUrl` válido genera enlaces de compartir y copia al portapapeles; con `shareUrl: null` desactiva copiar y compartir; con `downloads` válidos enlaza y con nulos aplica P2. |
| R5 | El sistema **deberá** mostrar la sección `id="salidas"` con un calendario mensual interactivo (iniciando en el mes de la primera salida disponible) y una lista de salidas agrupada por mes. **Cuando** el usuario seleccione un día con salida en el calendario, la lista **deberá** filtrarse a esa fecha y ofrecer volver a ver todas las fechas. Cada salida **deberá** mostrar fecha de salida, fecha de regreso (`returnDate`), precio en habitación doble en USD, precio anterior tachado si `pricePrevious > priceDouble`, promoción activa si existe, «Disponibilidad: N» **mientras** `quota` sea mayor que 0 (y nada si es `null`), y «Últimas plazas» si `lastSeats === true`. El sistema **no deberá** mostrar nunca «Agotado», salidas con cupo 0 ni origen (RF-12, RF-13, RF-53, RF-54, MEG-56). **Si** `departures` está vacío, **entonces** mostrará el estado vacío definido en `ux.md`. | Tests de `DeparturesCalendar`: navegación entre meses, filtro por fecha y restablecimiento, `quota: 4` → «Disponibilidad: 4», `quota: null` → sin texto de cupo, `lastSeats: true` → «Últimas plazas», `departures: []` → estado vacío. `grep -rniE "programado\|agotado" src/components/programs docs/specs/004-web-detalle-programa/ux.md` sin resultados. |
| R6 | Cada salida **deberá** ofrecer «Reservar» (enlace a `meganetUrl` en nueva pestaña con `rel="noopener noreferrer"` cuando sea `https://` válida) y «Cotizar ahora». **Cuando** el usuario pulse «Cotizar ahora», el sistema **deberá** abrir WhatsApp (`https://wa.me/{digitos}?text=...`) con el número de `contact.whatsapp` y un mensaje prellenado que incluya el título del programa, su código `MTPE-NNNNN` y, si se pulsó desde una salida, la fecha de esa salida (RF-14, RF-54). | Tests de `DeparturesCalendar` y hero: el `href` de «Cotizar ahora» incluye número normalizado, título, código MTPE y fecha de la salida; desde el hero omite la fecha; sin `contact.whatsapp` desactiva/oculta según `ux.md`. |
| R7 | El sistema **deberá** mostrar «El viaje incluye», «El viaje no incluye» y «Requisitos del viaje» (ocultando cada lista vacía). **Donde** exista un `embedUrl` válido según `visualResource` (Instagram, TikTok, Facebook, YouTube, Vimeo o MP4) o `media.visualImage`, el sistema **deberá** mostrarlo junto a las listas; si no existe, las listas **deberán** ocupar el ancho completo. Para embeds de terceros (Instagram, TikTok, Facebook, YouTube, Vimeo), el sistema **no deberá** montar el `<iframe>` en la carga inicial: mostrará una fachada con botón de reproducir y enlace externo seguro, y montará el `<iframe>` (con `sandbox` y `referrerPolicy="strict-origin-when-cross-origin"`) solo tras pulsarlo y **mientras** `embedsAllowed !== false`. Para MP4 usará `<video controls preload="none">` (RF-06, RF-09, RF-56, RNF-15). | Tests de `embed.ts` y `VisualResource`: carga inicial sin `<iframe>`; tras activar reproducción con `embedsAllowed !== false`, aparece `<iframe>` con `sandbox`; con `embedsAllowed: false`, muestra el aviso de consentimiento sin montar `<iframe>`; con `embedUrl: null`, el layout pasa a ancho completo. |
| R8 | **Mientras** `program.itinerary` tenga al menos un día, el sistema **deberá** mostrar el itinerario ordenado por `day` con número de día, título y texto plano, más las fotos laterales solo si se pasa `media.itineraryPhotos` (RF-06, RF-09). | Test de componente: renderiza días en orden con texto plano; con `itinerary: []` la sección no existe. |
| R9 | El sistema **deberá** mostrar la tabla de hoteles previstos (`country`, `city`, `hotel`, `category`), la tabla de tarifas por tipo de habitación (`label`, `amount` en USD), la tabla de suplementos (`label`, `amount` en USD) y las notas «Ten en cuenta» (`notes.keepInMind`), ocultando cada sub-bloque vacío y toda la sección si los cuatro están vacíos (RF-06, RF-09, RF-10). | Tests de componente: tablas con precios formateados con `formatUsd`; sección completa oculta cuando los cuatro campos están vacíos. |
| R10 | **Mientras** `program.optionalTours` tenga elementos, el sistema **deberá** mostrar cada tour opcional con su nombre, descripción y precio en USD si `amount` no es nulo (RF-06, RF-09). | Test de componente: tours con importe y con `amount: null`; con `optionalTours: []` la sección no aparece. |
| R11 | **Mientras** `passengerPhotos` tenga elementos, el sistema **deberá** mostrar el collage de experiencias de pasajeros con cada pie de foto (`caption`). **Mientras** `relatedPrograms` tenga elementos, el sistema **deberá** renderizar la sección «Programas relacionados» reutilizando `ProgramCard` de la spec 003. Si están vacíos o ausentes, sus secciones se ocultan (RF-07, RF-09). | Test de componente: con `passengerPhotos` muestra pies de foto; con `relatedPrograms` renderiza `ProgramCard`; ausentes → secciones ocultas. |
| R12 | El sistema **deberá** mostrar «Condiciones del programa» con `program.conditions`, `program.notes.conditions`, enlace al documento completo solo si se recibe `downloads.conditionsUrl` (hueco de RF-17 / 006) y `legalNotice` cuando exista. Asimismo **deberá** mostrar el bloque de contacto con `contact.email` (`mailto:`), `contact.phone` (`tel:`) y `contact.whatsapp` cuando se reciban (RF-06, RF-09, RF-15). | Test de componente: muestra condiciones, aviso legal y enlaces `mailto:` / `tel:` / WhatsApp según datos recibidos; omite los ausentes. |
| R13 | `ProgramDetail` y sus islas interactivas **deberán** usar únicamente tokens de `src/app/globals.css`, funcionar desde 360 px sin desbordamiento horizontal, operarse por completo con teclado (calendario, menú de compartir, reproducción del recurso visual), mantener foco visible, objetivos táctiles ≥ 44 × 44 px y contraste WCAG 2.1 AA (RNF-10, RNF-11, RNF-12, constitución arts. 17 y 18). | `npm run check` en verde; revisión UX contra `ux.md` y las capturas 18–20, 11 y `detalle-programa.png` sin P1; capturas a 360, 768 y 1280 px al integrarse en T19 o Parte 2. |
| R14 | Todos los textos de `ProgramJson` **deberán** renderizarse como texto plano de React (nunca `dangerouslySetInnerHTML`), toda URL externa validará esquema seguro (`https:`, `mailto:`, `tel:`) y no se añadirá ninguna dependencia npm nueva (RNF-04, RNF-08, constitución arts. 4, 7 y 12). | `git diff -- package.json package-lock.json` vacío; tests con URLs inseguras (`javascript:`, `data:`) rechazadas en `meganetUrl`, `embedUrl` y `downloads`. |

## 3. No debe cambiar
- El contrato `ProgramJson`, `serializeProgram` y `GET /api/programas/[codigo]` (`src/lib/content/export.ts` y `docs/specs/002-modelo-contenido/api.md`).
- El comportamiento del bloque 4 del editor (`src/app/admin/programas/[id]/_editor/block-4.tsx`) y sus tests (`blocks-4-6.test.tsx`): al extraer `visualResource` a `src/lib/content/embed.ts`, `block-4.tsx` lo reexporta sin cambiar su firma.
- El esquema de base de datos (`src/db/schema/**`) y migraciones existentes (no hay migración en Parte 1).
- Los tokens `--color-cms-*` en `src/app/globals.css`.
- `docs/diseno/**` y `docs/producto/**`.

## 4. Fuera de alcance
| Fuera | Va en |
|---|---|
| Ruta pública `/programas/[codigo]`, consulta a BD (`getPublishedProgramJson` + `settings` + relacionados automáticos por zona o manuales en `program_related`), 404 y revalidación (RNF-07) | 004 · Parte 2 |
| Card del catálogo y listado/buscador/filtros | 003 (Parte 1 card; Parte 2 catálogo) |
| Subida, almacenamiento en R2 y carga real de galería hero, fotos del itinerario, modo imagen del bloque 4 y fotos de pasajeros | 005 y 010 |
| Generación y descarga real de Word, PDF sin marca y documento completo de condiciones (RF-17, RF-41, RF-42) | 006 |
| Aviso y estado global de consentimiento de cookies (RNF-15), SEO, Open Graph y URLs amigables | 007 |
| Persistencia y pantalla de administración de configuración global (`settings`: WhatsApp, aviso legal, y eventuales email/teléfono) | 008 |
| Pantalla `/admin/programas/[id]/vista-previa` que alimenta `ProgramDetail` con `previewProgram` | 009 · T19 |

## 5. Inventario de reutilización
Consultas ejecutadas con `graphify query` el 2026-12-05 sobre `graphify-out/graph.json` (1288 nodos).

| Necesidad | Búsqueda | Existe | Ruta | Decisión |
|---|---|---|---|---|
| Tipo único del programa y export público | `graphify query "export.ts ProgramExport exportProgram"` | Sí (`ProgramJson`, `getPublishedProgramJson`) | `src/lib/content/export.ts` | Reutilizar `ProgramJson` con `import type` (sin DTOs paralelos) |
| Cargador de vista previa privada | `graphify query "export.ts ProgramExport exportProgram"` | Sí (`previewProgram`) | `src/lib/content/editor.ts` | T19 pasa su salida directa a `ProgramDetail` |
| Reglas de completitud del CMS | `graphify query "card detalle programa export completeness"` | Sí (`completeness`) | `src/lib/content/completeness.ts` | **No reutilizar para RF-09**: `completeness` mide X/9 del editor (marca bloque 7 siempre listo y 3/8 siempre falsos), mientras que RF-09 oculta secciones según los datos reales de `ProgramJson` y props |
| Parser de recurso visual (Instagram, TikTok, Facebook, YouTube, Vimeo, MP4) | `graphify query "card detalle programa export completeness"` | Sí (`visualResource`) | `src/app/admin/programas/[id]/_editor/block-4.tsx` | Extraer a `src/lib/content/embed.ts` (T2) y reexportar en `block-4.tsx` para respetar capas y evitar duplicación (`jscpd`) |
| Código MTPE | `graphify query "format currency price USD date fecha"` | Sí (`formatMtpe`) | `src/lib/content/mtpe.ts` | Reutilizar en hero, mensaje de WhatsApp y compartir |
| Formato USD, fechas, URL HTTPS y enlace WhatsApp | `graphify query "format currency price USD date fecha"` | Definido en 003 Parte 1 T3 | `src/lib/content/format.ts` | Reutilizar en hero, salidas, tarifas, suplementos, tours y contacto |
| Card de programas relacionados (RF-07) | `graphify query "card detalle programa export completeness"` | Definido en 003 Parte 1 T4 | `src/components/programs/program-card.tsx` | Reutilizar directamente en la sección «Programas relacionados» |
| Tokens públicos | `graphify query "globals.css tokens components"` | Definido en 003 Parte 1 T2 | `src/app/globals.css` | Reutilizar `--color-web-*` sin crear otro sistema de tokens |
| Librería de calendario o compartir | Revisión de `package.json` | No | — | HTML nativo + `Date.UTC` + estado React mínimo; sin dependencia nueva |

## 6. Diseño

### Prerrequisitos (decisiones abiertas para el Board)
| ID | Qué | Dueño | Ola |
|---|---|---|---|
| P1 | **Origen de email y teléfono de la agencia (RF-15):** la tabla `settings` guarda hoy `whatsapp` y `legal_notice`, pero aún no tiene columnas `email` ni `phone`. Confirmar que en 004 Parte 1 `ProgramDetail` los recibe por prop `contact` (sin migración ahora) y su persistencia editable se añade en la spec 008 (recomendado: sí). | Board | 1 |
| P2 | **Acciones Word, PDF y «Contenido para redes» (RF-55) antes de 006/010:** elegir cuando no se pase URL entre **(a) ocultarlos** por RF-09 en la web pública y mostrarlos desactivados solo si `showPendingActions` está activo (p. ej. en T19 para validar la barra), o **(b) mostrarlos siempre desactivados** con texto «Disponible próximamente» (como «Importar Word» en 009). Recomendado: opción (a), para cumplir RF-09 en la web pública y permitir validar la barra completa en T19. | Board | 1 |
| P3 | **Inventario `[FIG]` contra Figma `MEGA-TRAVEL-BLOQUEOS` (RF-06 y RF-07):** confirmar que Parte 1 fija el inventario de bloques con las capturas versionadas (`17`–`20`, `11` y `detalle-programa.png`) y `ux.md` cierra el ajuste fino contra Figma antes de construir (recomendado: sí). | Board | 1 |
| P4 | **Dependencia operativa con 003 Parte 1:** 004 T3/T4 usan `src/app/globals.css` (003 T2) y `src/lib/content/format.ts` (003 T3); 004 T5 reutiliza `ProgramCard` (003 T4). | Orquestador | 2 y 3 |

### Contrato de datos
`ProgramDetail` es un componente de servidor puro en `src/components/programs/program-detail.tsx`:

```ts
import type { ProgramJson } from "../../lib/content/export";
import type { ProgramCardImage, ProgramCardProps } from "./program-card";

export type AgencyContact = {
  whatsapp?: string | null;
  email?: string | null;
  phone?: string | null;
};

export type ProgramDownloads = {
  wordUrl?: string | null;
  pdfUrl?: string | null;
  socialContentUrl?: string | null;
  conditionsUrl?: string | null;
};

export type PassengerPhoto = {
  url: string;
  alt: string;
  caption: string;
};

export type ProgramDetailMedia = {
  heroImage?: ProgramCardImage | null;
  gallery?: ProgramCardImage[];
  visualImage?: ProgramCardImage | null;
  itineraryPhotos?: PassengerPhoto[];
};

export type ProgramDetailProps = {
  program: ProgramJson;
  contact?: AgencyContact;
  legalNotice?: string | null;
  /** URL canónica pública para copiar/compartir; null en borradores de vista previa (T19). */
  shareUrl?: string | null;
  downloads?: ProgramDownloads;
  media?: ProgramDetailMedia;
  passengerPhotos?: PassengerPhoto[];
  relatedPrograms?: ProgramCardProps[];
  /** Listo para el banner de cookies de la spec 007 (RNF-15). Por defecto true (siempre click-to-play). */
  embedsAllowed?: boolean;
  /** Muestra los huecos Word/PDF/Redes desactivados si aún no tienen URL (ver P2). Por defecto false. */
  showPendingActions?: boolean;
};
```

### Módulos
- `src/lib/content/embed.ts` (puro, cliente y servidor): extrae `visualResource(value)` de `src/app/admin/programas/[id]/_editor/block-4.tsx` añadiendo el nombre legible del proveedor (`Instagram`, `TikTok`, `Facebook`, `YouTube`, `Vimeo`, `Video MP4`) para la fachada accesible. `block-4.tsx` lo importa y reexporta.
- `src/components/programs/departures-calendar.tsx` (`"use client"`, isla 1):
  - Recibe `code`, `title`, `departures`, `meganetUrl` y `whatsapp` (todos serializables).
  - Calcula la cuadrícula mensual en `Date.UTC` (sin librerías externas), arrancando en el mes de `departures[0].date`.
  - Resalta días con salida y distingue «Disponible» vs «Últimas plazas» (nunca «Agotado»). Al pulsar un día, filtra la lista lateral a esa fecha con un botón «Ver todas las salidas».
  - Agrupa la lista por mes (`formatMonthYear`), muestra fecha de salida, regreso (`returnDate`), precio doble y anterior tachado, promoción activa, «Disponibilidad: N» solo si `quota !== null && quota > 0`, «Últimas plazas» si `lastSeats`, «Reservar» y «Cotizar ahora» (RF-12 a RF-14, RF-53, RF-54).
- `src/components/programs/action-bar.tsx` (`"use client"`, isla 2):
  - Renderiza la barra de acciones de RF-55 y el panel desplegable «Compartir» de RF-16 (copiar enlace con anuncio `role="status"`, WhatsApp `https://wa.me/?text=...`, correo `mailto:?subject=...&body=...` y enlaces de compartir en redes sobre `shareUrl`).
  - «Imprimir» invoca `window.print()`. Escape cierra el panel de compartir y devuelve el foco al botón.
- `src/components/programs/visual-resource.tsx` (`"use client"`, isla 3):
  - Recibe `embedUrl` y `embedsAllowed` (más `visualImage` opcional).
  - Para YouTube, Vimeo, Instagram, TikTok y Facebook, muestra primero una fachada con proveedor, enlace externo seguro y botón «Reproducir». Solo al pulsar (y si `embedsAllowed !== false`) monta el `<iframe>` con `sandbox="allow-scripts allow-same-origin allow-presentation"`, `referrerPolicy="strict-origin-when-cross-origin"` y `loading="lazy"`.
  - Si `embedsAllowed === false`, explica que hace falta aceptar cookies de terceros (puente directo con 007 / RNF-15) y mantiene el enlace externo.
  - Para `.mp4` renderiza `<video controls preload="none">`.
- `src/components/programs/program-detail.tsx` (Server Component): ensambla todas las secciones estáticas (hero, países/ciudades, incluye/no incluye/requisitos, itinerario, hoteles/tarifas/suplementos/notas, tours opcionales, experiencias de pasajeros, relacionados con `ProgramCard`, condiciones y contacto) e hidrata únicamente las 3 islas cliente.

### Permisos
Componente puramente presentacional sin consultas ni escrituras. El control de acceso queda en quien carga los datos:
- Web pública (004 Parte 2): solo `getPublishedProgramJson(code)` (404 si borrador o retirado).
- Vista previa (009 T19): exige sesión CMS (`verifySession`) y usa `previewProgram(id)` con `shareUrl={null}` cuando el programa no está publicado.

### Tests
Vitest con `renderToStaticMarkup` e inspección del árbol React / manejadores (mismo patrón que `src/app/admin/programas/[id]/_editor/blocks-4-6.test.tsx`, sin dependencias nuevas):
- `src/lib/content/embed.test.ts`: URLs válidas de los 6 proveedores y rechazo de `http:`, `javascript:`, credenciales, puertos y rutas malformadas. `blocks-4-6.test.tsx` sigue en verde sin cambios.
- `src/components/programs/departures-calendar.test.tsx`: meses con salidas, selección y limpieza de filtro por fecha, «Disponibilidad: N» vs oculto, «Últimas plazas», ausencia de «Agotado» y origen, enlace WhatsApp con fecha y estado vacío.
- `src/components/programs/action-bar.test.tsx` y `visual-resource.test.tsx`: compartir y copiar con `shareUrl` válido vs `null`; fachada inicial sin `<iframe>`, montaje al activar reproducción, bloqueo con `embedsAllowed: false` y `<video preload="none">` para MP4.
- `src/components/programs/program-detail.test.tsx`: programa completo con todos los bloques, programa mínimo (RF-09 oculta cada bloque vacío), hoteles/tarifas/suplementos, tours opcionales, collage, relacionados con `ProgramCard`, condiciones y contacto `mailto:` / `tel:`.
- Cada tarea deja `npm run check` en verde.

### Mapa de código
`src/lib/content/{export (type), mtpe, format, embed}.ts` → `src/components/programs/{program-card, departures-calendar, action-bar, visual-resource, program-detail}.tsx` → consumido por `src/app/admin/programas/[id]/vista-previa/page.tsx` (009 T19) y la futura ruta `src/app/programas/[codigo]/page.tsx` (004 Parte 2). `src/components/**` nunca importa `src/db` ni `src/app/**`.

## 7. Complejidad justificada
| Excepción | Motivo | Alternativa descartada | ADR |
|---|---|---|---|
| 3 islas `"use client"` pequeñas dentro de `ProgramDetail` | RF-54 (calendario interactivo), RF-16/RF-55 (imprimir, copiar, menú compartir) y RF-56/RNF-15 (carga bajo demanda de embeds) requieren estado de navegador | Marcar todo `ProgramDetail` como `"use client"`: enviaría todo el contenido estático y formato al bundle cliente, perjudicando RNF-08 | No requiere ADR (patrón nativo de Next.js App Router, ADR-001) |
| Extracción de `visualResource` a `src/lib/content/embed.ts` | Evitar duplicar la validación de 6 proveedores entre `block-4.tsx` y `VisualResource` (`jscpd` al 3 %) y respetar capas (`src/components` no importa `src/app/admin`) | Copiar la función en `src/components/programs/`: falla `npm run dup` y diverge en seguridad | No requiere ADR |

## 8. Contrato de componente (sin endpoints nuevos)
No hace falta `api.md` en esta Parte 1: no se añaden endpoints HTTP ni Server Actions. El componente consume `ProgramJson` (`docs/specs/002-modelo-contenido/api.md`) y props tipadas en `src/components/programs/program-detail.tsx`. Si la Parte 2 introduce endpoints propios o parámetros de consulta públicos, creará `docs/specs/004-web-detalle-programa/api.md` en ese momento.

## 9. UX
La tarea T1 entrega `docs/specs/004-web-detalle-programa/ux.md` cubriendo:
- Referencias visuales: `docs/diseno/cms/capturas/18-vista-previa-detalle-hero.png`, `19-vista-previa-detalle-salidas-calendario.png`, `20-vista-previa-detalle-incluye-hoteles.png`, `11-programa-editar-04-incluye-multimedia.png`, `17-vista-previa-card-catalogo.png` (relacionados) y `docs/diseno/web/detalle-programa.png`, más verificación `[FIG]` contra Figma `MEGA-TRAVEL-BLOQUEOS` (P3).
- Todos los bloques fijos y su ocultación cuando están vacíos (RF-09), el estado vacío de salidas en vista previa, el calendario mensual sin «Agotado» (corrigiendo la captura 19 según MEG-56), la barra de 6 acciones y el panel «Compartir», la fachada click-to-play del recurso visual (y aviso si `embedsAllowed === false`) y el bloque de contacto.
- Uso estricto de los tokens `--color-web-*` (003 T2), responsive en 360 / 768 / 1280 px, navegación por teclado (incluido calendario y cierre con Escape), estilos de impresión básicos y microcopy exacto en español.

## 10. Tareas
Perfil M: ≤ 8 ficheros y ≤ 400 líneas de diff por tarea. El Arquitecto revisa UX/UI y Frontend; el Auditor revisa T2 (`embed.ts`, validación de URLs externas). Tamaño: S ≤ 150 líneas, M ≤ 400.

| ID | Tarea | Dueño | Tipo | Criterios | Archivos previstos | Verificación | Ola | Tamaño | Sensible |
|---|---|---|---|---|---|---|---|---|---|
| T1 | `ux.md` de 004 Parte 1: bloques del detalle, calendario, barra de acciones, fachada multimedia, estados y teclado | UX/UI | ux | R2–R13 (diseño y textos) | `docs/specs/004-web-detalle-programa/ux.md` | Revisión del Arquitecto; grep de R5 | 1 | M | No |
| T2 | Extraer `visualResource` a `src/lib/content/embed.ts`, tests y reexport en `block-4.tsx` | Backend | tarea | R7 (parser), R14 | `src/lib/content/embed.ts`, `src/lib/content/embed.test.ts`, `src/app/admin/programas/[id]/_editor/block-4.tsx` | `npm run check` (`blocks-4-6.test.tsx` en verde) | 1 | S | Sí (validación URLs) |
| T3 | Isla `DeparturesCalendar`: calendario mensual, lista por mes, «Reservar» y «Cotizar ahora» WhatsApp | Frontend | tarea | R5, R6, R13, R14 | `src/components/programs/departures-calendar.tsx`, `src/components/programs/departures-calendar.test.tsx` | `npm run check`; grep de R5 | 2 | M | No |
| T4 | Islas `ProgramActionBar` (6 acciones + compartir) y `VisualResource` (fachada click-to-play + MP4) | Frontend | tarea | R4, R7, R13, R14 | `src/components/programs/action-bar.tsx`, `src/components/programs/action-bar.test.tsx`, `src/components/programs/visual-resource.tsx`, `src/components/programs/visual-resource.test.tsx` | `npm run check` | 2 | M | No |
| T5 | Componente de servidor `ProgramDetail` (hero, secciones fijas, ocultación RF-09, relacionados con `ProgramCard`, condiciones y contacto) | Frontend | tarea | R1–R3, R8–R14 | `src/components/programs/program-detail.tsx`, `src/components/programs/program-detail-sections.tsx` (opcional si divide líneas), `src/components/programs/program-detail.test.tsx` | `npm run check`; grep de R2 y R5; revisión del Arquitecto | 3 | M | No |

**Orden:**
1. **Ola 1 (en paralelo con 003 Ola 1):** T1 y T2. Sin ficheros en común con 003 T1–T3. Necesitan aprobación de la spec y decisiones P1–P3 del Board.
2. **Ola 2 (en paralelo con 003 T4):** T3 y T4 (necesitan T1, T2, 003 T2 tokens y 003 T3 `format.ts`). No comparten ficheros entre sí ni con 003 T4.
3. **Ola 3:** T5 (necesita T3, T4 y 003 T4 `ProgramCard`). Al integrarse en `windows/continuidad`, queda cumplido P4 de la spec 009 y se desbloquea T19 (`vista-previa`).

**Gotchas:**
- La captura `19-vista-previa-detalle-salidas-calendario.png` y `detalle-programa.png` son anteriores al cierre de MEG-56 y muestran una fila «Agotado»: **no implementarla nunca**. RF-13 y RF-21 prohíben «Agotado» y ocultan las salidas con cupo 0 antes de llegar al componente.
- `blocks-4-6.test.tsx` importa `visualResource` desde `./block-4`: T2 debe reexportarlo desde `block-4.tsx` para no romper la suite del editor.
- Las capturas muestran `MTPE 20210`; el formato vigente es `MTPE-20210` vía `formatMtpe(code)` (009 R21).
- En la vista previa de borradores (T19), pasar `shareUrl={null}` evita que un editor copie o comparta por WhatsApp un enlace privado `/admin/programas/.../vista-previa`.
- Los días de calendario deben calcularse siempre con `Date.UTC(year, month, day)` para que el día de la semana no varíe entre `TZ=UTC` y `TZ=America/Lima`.
- No incrustar `<iframe>` de Instagram, TikTok, Facebook, YouTube ni Vimeo al cargar la página: además de incumplir RF-56 («solo se reproduce al pulsarla»), filtraría peticiones de terceros antes del consentimiento de RNF-15 y penalizaría el LCP (RNF-08).

## Fuentes (consultadas el 2026-12-05)
- Requisitos del proyecto: `docs/producto/requisitos.md` (RF-06, RF-07, RF-09, RF-10 a RF-17, RF-53 a RF-56, RF-60, RF-67, RNF-04, RNF-08, RNF-10 a RNF-13, RNF-15) y `docs/producto/brief.md`.
- Capturas del prototipo: `docs/diseno/cms/capturas/17-vista-previa-card-catalogo.png`, `18-vista-previa-detalle-hero.png`, `19-vista-previa-detalle-salidas-calendario.png`, `20-vista-previa-detalle-incluye-hoteles.png`, `11-programa-editar-04-incluye-multimedia.png`, `docs/diseno/web/detalle-programa.png` y guía `docs/diseno/cms/README.md` (§3 y §4).
- Modelo y contratos existentes: `docs/specs/002-modelo-contenido/spec.md`, `docs/specs/002-modelo-contenido/api.md`, `docs/specs/009-cms-gestion-programas/spec.md` (P4, R11, R21, T19), `docs/specs/009-cms-gestion-programas/ux.md`, `src/db/schema/catalog.ts` y `src/app/admin/programas/[id]/_editor/block-4.tsx` @ `e2297f9`.
- Next.js App Router, «Server and Client Components»: https://nextjs.org/docs/app/getting-started/server-and-client-components (consultado el 2026-12-05).
- WhatsApp Help Center, «How to use click to chat» (`wa.me`): https://faq.whatsapp.com/5913398998672934 (consultado el 2026-12-05).
- MDN Web Docs, «`<iframe>`: The Inline Frame element» (`sandbox`, `referrerpolicy`, `loading`): https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/iframe (consultado el 2026-12-05).
- W3C, «Web Content Accessibility Guidelines (WCAG) 2.1»: https://www.w3.org/TR/WCAG21/ (consultado el 2026-12-05).
