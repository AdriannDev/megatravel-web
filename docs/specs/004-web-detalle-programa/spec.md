# Spec 004 · Web: detalle del programa (Parte 1 · componente reutilizable)

Estado: **Aprobada · 7cabff9 · 2026-12-05** · Decisión del Board (2026-12-05): preparar solo el detalle reutilizable del programa para desbloquear la vista previa T19 (spec 009, P4 y R11) y la futura página pública; la ruta pública `/programas/[codigo]`, el cargador desde BD con relacionados automáticos y el cierre con otras specs se especificarán en la Parte 2.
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

### Prerrequisitos (decisiones del Board aprobadas el 2026-12-05 · `task_059881548a11`, `gate_b1930816f89a`)
| ID | Qué | Dueño | Ola |
|---|---|---|---|
| P1 | **Aprobada · Origen de email y teléfono de la agencia (RF-15):** la tabla `settings` guarda hoy `whatsapp` y `legal_notice`, pero aún no tiene columnas `email` ni `phone`. En 004 Parte 1 `ProgramDetail` recibe `email` y `phone` por prop `contact`, sin migración; su persistencia editable se añade en la spec 008. | Board | 1 |
| P2 | **Aprobada · Acciones Word, PDF y «Contenido para redes» (RF-55) antes de 006/010:** opción (a); se ocultan cuando no reciben URL y se muestran desactivadas con «Disponible próximamente» solo si `showPendingActions` está activo (p. ej. en T19 para validar la barra). | Board | 1 |
| P3 | **Aprobada · Inventario `[FIG]` contra Figma `MEGA-TRAVEL-BLOQUEOS` (RF-06 y RF-07):** Parte 1 fija el inventario de bloques con las capturas versionadas del repo (`17`–`20`, `11` y `detalle-programa.png`) y realiza el cotejo con Figma (`MEGA-TRAVEL-BLOQUEOS`) en revisión. | Board | 1 |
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
1. **Ola 1 (en paralelo con 003 Ola 1):** T1 y T2. Sin ficheros en común con 003 T1–T3. Spec y decisiones P1–P3 aprobadas por el Board el 2026-12-05.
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

---

# Parte 2 · Ruta pública del detalle, cargadores y ajuste P2 de la card

Estado: **En redacción** (pendiente de `ux.md` de Parte 2 y aprobación del Board) · Base: Parte 1 integrada en `windows/continuidad` @ `28be6f8` · Decisión del Board (2026-12-05, chat del Orquestador): redactar 003/004 Parte 2 tras cerrar Parte 1 y 009.
Autor: Arquitecto · Requisitos que cubre (Parte 2): RF-04 (disponibilidad al leer), RF-06, RF-07 (programas relacionados), RF-09, RF-10, RF-12 a RF-16, RF-52 (ajuste P2 `next/link` en `ProgramCard`), RF-53 a RF-56, RNF-04, RNF-07, RNF-08, RNF-10 a RNF-15 · ADR: ADR-001 a ADR-005 (aceptados). No hace falta un ADR nuevo: no entra ninguna dependencia npm (§7).

## 1. Problema y objetivo
La Parte 1 entregó el componente `ProgramDetail` y sus tres islas (`DeparturesCalendar`, `ProgramActionBar`, `VisualResource`) consumidas hoy en la vista previa privada del CMS (009 T19), pero aún no existe la ruta pública para que un cliente final abra un programa desde el catálogo o desde un enlace compartido, vea el contacto comercial configurado (RF-15) y explore programas relacionados reales (RF-07). Además, quedó pendiente el ajuste P2 de 003 T4 registrado en `docs/estado.md` (`program-card.tsx:118,120`: sustituir `<a>` por `next/link` en «Ver salidas» y «Ver descriptivo»).

Al terminar esta Parte 2:
- Existe la ruta pública `/programas/[codigo]` (`src/app/programas/[codigo]/page.tsx`) alimentada por el cargador de servidor `getPublishedProgramDetail(code)` que reutiliza `getPublishedProgramJson` (`export.ts`), ocultando automáticamente todo bloque vacío (RF-09) y resolviendo programas relacionados manuales o automáticos por zona (RF-07).
- Un código inválido, inexistente, en `borrador`, `retirado` o sin salidas disponibles hoy devuelve 404 mediante `notFound()` con una página `not-found.tsx` dedicada que reconduce al catálogo `/` (sin filtrar borradores ni generar soft-404).
- El contacto de la agencia (RF-14, RF-15) y el aviso legal (RF-60) llegan desde configuración (`settings` en BD para WhatsApp y aviso legal + configuración de entorno para email, teléfono y URL pública canónica hasta la spec 008, respetando 004 Parte 1 P1).
- `ProgramCard` usa `next/link` en «Ver salidas» y «Ver descriptivo», habilitando navegación fluida con prefetch entre `/`, `/programas/[codigo]` y los programas relacionados.

## 2. Requisitos
Numeración a continuación de los requisitos R1–R14 de la Parte 1.

| ID | Requisito (EARS) | Criterio de aceptación |
|---|---|---|
| R15 | El sistema **deberá** exponer la ruta pública `/programas/[codigo]` en `src/app/programas/[codigo]/page.tsx`, validando que `codigo` sea una cadena numérica positiva en el rango `1..2147483647` (misma regla que `GET /api/programas/[codigo]`), y renderizar `ProgramDetail` con los datos cargados por `getPublishedProgramDetail(code)`, `showPendingActions={false}` y props de medios/descargas/pasajeros ausentes hasta 005/006/010, manteniendo intacta la ocultación automática de RF-09 (RF-06, RF-09, RF-10, RF-12 a RF-16, RF-53 a RF-56). | Tests de `getPublishedProgramDetail` contra Postgres de test y de `src/app/programas/[codigo]/page.test.tsx`: renderiza los bloques con datos reales, oculta bloques vacíos por RF-09 y no muestra descargas «Disponible próximamente» (`showPendingActions` inactivo). |
| R16 | **Si** `codigo` no es válido, el programa no existe, está en estado `borrador` o `retirado`, o aun estando `publicado` tiene 0 salidas disponibles hoy según `isDepartureAvailable` en `settings.timezone` (RF-04, RF-20 a RF-22), **entonces** el sistema **deberá** responder con **HTTP 404 antes de enviar el HTML** (tanto en `GET` como en `HEAD`, sin filtrar datos ni existencia de borradores) mostrando `src/app/programas/[codigo]/not-found.tsx` en español con enlace directo al catálogo `/` (decisión P6). Con `cacheComponents: true` en Next.js 16.4.6, `src/proxy.ts` acota la comprobación a peticiones de documento (`GET`/`HEAD`, excluyendo prefetches) en `/programas/:codigo`: rechaza códigos inválidos de inmediato y, para códigos numéricos, consulta `HEAD /api/programas/disponibles/[codigo]` sobre loopback (`127.0.0.1`) reutilizando el snapshot cacheado `loadPublishedCatalogSnapshot()` (R20, sin consultas sin caché por petición) y reescribe a la ruta estática `/programas/no-disponible` (que invoca `notFound()` en prerender); `page.tsx` mantiene `notFound()` como defensa en profundidad y un fallo temporal (≠ 404 o error de red en el check) deja pasar a `page.tsx` para que `error.tsx` ofrezca reintento (UX-10). *(Enmienda del Arquitecto 2026-12-06 por decisión del Board, `task_dbcd25a9d93c`.)* | Tests unitarios de `getPublishedProgramDetail`, `proxy.ts`, `HEAD /api/programas/disponibles/[codigo]`, `page.tsx`, `not-found.tsx` y `error.tsx`; **prueba en build de producción** (`Entorno.ps1 -Accion Build` + `next start` con `curl -I` y `curl -o /dev/null -w "%{http_code}"`): HTTP `404` en `GET` y `HEAD` con `<meta name="robots" content="noindex">` y vista «Programa no disponible» (sin fuga de títulos/estados) para código inválido (`abc`), inexistente, `borrador`, `retirado` y `publicado` sin salidas disponibles hoy; HTTP `200` en `GET` y `HEAD` para `publicado` con salidas disponibles; `/admin` sin sesión sigue devolviendo `307`; peticiones repetidas reutilizan la caché de R20 sin consultas sin caché por petición. |
| R17 | El sistema **deberá** suministrar a `ProgramDetail` (y al pie público) el contacto de la agencia y el aviso legal desde configuración: `whatsapp` y `legalNotice` leídos de la fila única de `settings` en BD, y `email`, `phone` y la URL base pública (`shareUrl = "${siteUrl}/programas/${code}"`, validada con `safeHttpsUrl`) resueltos desde configuración de entorno (`AGENCY_CONTACT_EMAIL`, `AGENCY_CONTACT_PHONE`, `NEXT_PUBLIC_SITE_URL` documentadas en `.env.example`, según P7 y 004 Parte 1 P1) (RF-14, RF-15, RF-16, RF-60). | Tests de `getAgencyConfig()` y `page.test.tsx`: con configuración presente, aparecen «Contactar asesor», «Cotizar ahora» con WhatsApp prellenado, enlaces `mailto:` y `tel:`, aviso legal y «Copiar enlace»/«Compartir» habilitados con `https://.../programas/{code}`; con variables ausentes o inválidas, omite limpiamente solo los canales faltantes sin fallar ni emitir URLs inseguras. |
| R18 | El sistema **deberá** resolver `relatedPrograms` para el detalle del programa según RF-07: **donde** existan filas en `program_related` para el programa, usará esos programas en el orden de `position` conservando únicamente los que estén `publicado` con al menos una salida disponible hoy; **si** no existen filas en `program_related`, seleccionará automáticamente hasta 4 programas distintos de la misma `zone_id` que estén `publicado` con al menos una salida disponible hoy, ordenados por próxima salida disponible ascendente (desempate por `mtpeCode` ascendente). Cada relacionado se entregará como `ProgramCardProps` con `departuresHref="/programas/${code}#salidas"`, `detailHref="/programas/${code}"` e `image={null}`. **Si** no resulta ninguno disponible, devolverá `[]` para ocultar la sección por RF-09 (RF-04, RF-07, RF-09). | Tests de `getPublishedProgramDetail` contra BD de test: (1) manuales en `program_related` respetan `position` y excluyen borradores/retirados/sin salidas; (2) sin manuales devuelve hasta 4 de la misma zona excluyendo el propio programa; (3) sin zona o sin pares publicados devuelve `[]` y `ProgramDetail` oculta «Programas relacionados». |
| R19 | El sistema **deberá** cerrar el ajuste P2 aplazado de 003 T4 (`docs/estado.md`): sustituir en `src/components/programs/program-card.tsx` las etiquetas `<a>` de «Ver salidas» (`departuresHref`) y «Ver descriptivo» (`detailHref`) por `Link` de `next/link`, manteniendo `<a target="_blank" rel="noopener noreferrer">` exclusivamente para «Reservar» (`meganetUrl`) (RF-52). | Inspección de `program-card.tsx`: importa `Link` de `next/link` para ambos enlaces internos; `program-card.test.tsx`, `program-detail.test.tsx` y `vista-previa/page.test.tsx` en verde sin regresión. |
| R20 | El sistema **deberá** cachear la carga del detalle sin anidar cachés: la caché puede vivir en los cargadores independientes que usa `getPublishedProgramDetail` —el registro por programa (`getProgramDetailRecord`) con `cacheTag(PUBLIC_CATALOG_TAG, programTag(code))`, `loadPublishedCatalogSnapshot` y `getAgencyConfig` con `cacheTag(PUBLIC_CATALOG_TAG)`, cada uno con `"use cache"` y `cacheLife({ stale: 30, revalidate: 60, expire: 60 })`—, de modo que la respuesta refleje cambios de contenido y de disponibilidad en 60 s o menos y se invalide desde las acciones del CMS (003 Parte 2 T6) para cumplir RNF-07 (≤ 1 min). La ruta `/programas/[codigo]` envolverá la lectura de `params` en `<Suspense>` (compatible con `cacheComponents: true`) y resolverá relacionados sin consultas N+1 para proteger LCP ≤ 2,5 s (RNF-07, RNF-08, ADR-001). *(Enmienda del Board 2026-12-06, `gate_4b5e881ac3e9`.)* | `npm run build` compila `/programas/[codigo]` con `cacheComponents: true`; inspección de `"use cache"`, `cacheTag` y `cacheLife` en los cargadores de `public-detail.ts` (`getProgramDetailRecord` y `getAgencyConfig`) y en `loadPublishedCatalogSnapshot`; prueba de cambio de día verificando que los cambios de disponibilidad se reflejan en un máximo de 60 s; prueba de carga de relacionados reutilizando el snapshot cacheado de 003 sin bucle de consultas por programa. |
| R21 | La ruta `/programas/[codigo]` (marco `PublicShell`, miga de pan / regreso al catálogo `/`, `ProgramDetail` con anclas `#detalle-programa` y `#salidas`) y `not-found.tsx` **deberán** usar únicamente tokens `--color-web-*` de `src/app/globals.css`, funcionar desde 360 px sin desbordamiento horizontal, ser operables con teclado y cumplir WCAG 2.1 AA con objetivos táctiles ≥ 44 × 44 px (RNF-10, RNF-11, RNF-12, RNF-13). | `npm run check` en verde; revisión UX contra `ux.md` (Partes 1 y 2) y `detalle-programa.png` sin P1; capturas a 360, 768 y 1280 px y comprobación de anclas `#salidas` y foco en QA. |
| R22 | La ruta **no deberá** exponer borradores, retirados, `origin`, IDs internos ni trazas de BD; toda URL externa (`shareUrl`, `meganetUrl`, `embedUrl`, `contact`) validará esquema seguro (`https:`, `mailto:`, `tel:`), no se añadirá ninguna dependencia npm nueva ni cookies propias (RNF-04, RNF-15, constitución arts. 7, 11, 12 y 13). | `git diff -- package.json package-lock.json` vacío; tests con `codigo` manipulado y `NEXT_PUBLIC_SITE_URL="javascript:alert(1)"` rechazada → `shareUrl: null`; `grep -rniE "programado\|agotado" src/app/programas src/lib/content/public-detail*` sin resultados. |

## 3. No debe cambiar
- El contrato de props y comportamiento de `ProgramDetail`, `DeparturesCalendar`, `ProgramActionBar` y `VisualResource` de la Parte 1.
- El contrato de `ProgramJson`, `serializeProgram`, `getPublishedProgramJson` y `GET /api/programas/[codigo]` (`src/lib/content/export.ts` y `docs/specs/002-modelo-contenido/api.md`): `getPublishedProgramJson` conserva su firma actual; la exigencia adicional de `departures.length > 0` para la página pública vive en `getPublishedProgramDetail`.
- La vista previa privada del CMS (`/admin/programas/[id]/vista-previa`, spec 009 T19), que sigue usando `previewProgram`, `shareUrl={null}` y `showPendingActions={true}`.
- El esquema de BD (`src/db/schema/**`) si el Board aprueba P5 y P7 opción (a), los tokens `--color-cms-*` y `docs/diseno/**` / `docs/producto/**`.

## 4. Fuera de alcance y dependencias
| Fuera | Va en | Dependencia / punto de enganche |
|---|---|---|
| Portada pública `/`, buscador RF-02, filtros RF-03, `PublicShell` e invalidación `cache.ts` | 003 · Parte 2 | 004 Parte 2 reutiliza `PublicShell`, `PUBLIC_CATALOG_TAG` y `loadPublishedCatalogSnapshot()` de 003 Parte 2 para resolver relacionados sin N+1 |
| Imágenes reales (galería hero, fotos de itinerario, modo imagen bloque 4, collage de pasajeros, banderas y logos propios) | 005 y 010 | `page.tsx` pasa `media={undefined}` y `passengerPhotos={undefined}`; 005 solo conectará las props ya tipadas en `ProgramDetail` |
| Generación y descarga real de Word, PDF sin marca y documento completo de condiciones (RF-17, RF-41, RF-42) | 006 | `page.tsx` pasa `downloads={undefined}` y `showPendingActions={false}` (004 Parte 1 P2); 006 conectará `downloads` |
| URLs amigables con slug (y redirección 301 desde `/programas/[codigo]`), Open Graph, `sitemap.xml`, analítica y banner de cookies conectado a `embedsAllowed` (RNF-15) | 007 | 004 Parte 2 fija `/programas/[codigo]`, un `<title>` básico y deja `embedsAllowed` en su defecto `true` (siempre fachada click-to-play sin `<iframe>` inicial) hasta que 007 conecte el consentimiento |
| Administración editable de `settings` (WhatsApp, aviso legal y futuras columnas `email` y `phone`) | 008 | 004 Parte 2 lee `whatsapp`/`legalNotice` de `settings` y `email`/`phone` de variables de entorno (P7); 008 añadirá las columnas en `settings` con prioridad sobre env y llamará a `invalidatePublicCatalog()` al guardar |

## 5. Inventario de reutilización
Consultas ejecutadas con `graphify query` el 2026-12-05 sobre `graphify-out/graph.json` (1440 nodos): `graphify query "programas publicados export busqueda ProgramCard"`, `graphify query "getPublishedProgramJson serializeProgram export.ts"`, `graphify query "searchPrograms programs departures settings catalog.ts"` y `graphify query "revalidateTag revalidatePath cache"`.

| Necesidad | Búsqueda | Existe | Ruta | Decisión |
|---|---|---|---|---|
| Componente completo del detalle e islas | `graphify query "programas publicados export busqueda ProgramCard"` | Sí (`ProgramDetail`, `ProgramDetailProps`, `AgencyContact`) | `src/components/programs/program-detail.tsx` | Reutilizar directamente en `/programas/[codigo]/page.tsx` |
| Card de programas relacionados (RF-07) | `graphify query "programas publicados export busqueda ProgramCard"` | Sí (`ProgramCard`, `ProgramCardProps`) | `src/components/programs/program-card.tsx` | Reutilizar y aplicar el ajuste P2 (`<a>` → `next/link`) en T7 |
| Cargador de programa publicado `ProgramJson` | `graphify query "getPublishedProgramJson serializeProgram export.ts"` | Sí (`getPublishedProgramJson`, `ProgramJson`) | `src/lib/content/export.ts` | Reutilizar en `getPublishedProgramDetail` sin duplicar las 12 consultas del detalle |
| Validación de código MTPE en ruta pública | `graphify query "getPublishedProgramJson serializeProgram export.ts"` | Sí (`/^\d{1,10}$/` + `MAX_INT`) | `src/app/api/programas/[codigo]/route.ts` | Mantener exactamente el mismo criterio de entero positivo `1..2147483647` |
| Completitud del CMS | `graphify query "getPublishedProgramJson serializeProgram export.ts"` | Sí (`completeness`) | `src/lib/content/completeness.ts` | **No reutilizar**: RF-09 ya lo resuelve `ProgramDetail` inspeccionando datos reales de `ProgramJson` |
| Tabla de relacionados manuales y configuración | `graphify query "searchPrograms programs departures settings catalog.ts"` | Sí (`programRelated`, `settings`) | `src/db/schema/catalog.ts` | Consultar `programRelated` (ordenado por `position`) y `settings` (`whatsapp`, `legalNotice`) en `public-detail.ts` |
| Validación HTTPS para `shareUrl` | `graphify query "getPublishedProgramJson serializeProgram export.ts"` | Sí (`safeHttpsUrl`) | `src/lib/content/format.ts` | Reutilizar para validar `NEXT_PUBLIC_SITE_URL` antes de construir `shareUrl` |
| Snapshot publicado, caché y marco público | Definido en 003 Parte 2 (T6, T7, T8) | En esta misma ola de specs | `src/lib/content/{cache,public-catalog}.ts`, `src/components/public/site-shell.tsx` | Reutilizar `PUBLIC_CATALOG_TAG`, `loadPublishedCatalogSnapshot()` (para relacionados sin N+1) y `PublicShell` |

## 6. Diseño

### Prerrequisitos y decisiones abiertas para el Board
| ID | Qué | Opciones | Recomendación | Dueño | Ola |
|---|---|---|---|---|---|
| P5 | **Ruta pública del detalle antes de la spec 007** | **(a)** `/programas/[codigo]` con código MTPE numérico (p. ej. `/programas/10038`), coherente con 002, 003 Parte 1, 004 Parte 1 y el esquema sin `slug`; 007 añadirá URLs amigables y 301 desde `/programas/[codigo]`.<br>**(b)** Adelantar una migración `0005` con columna `slug` en `programs` para usar `/programas/[slug]` desde ahora (adelanta alcance de 007 y toca formularios de 009). | **Opción (a)**: cero migraciones, no invade alcance de 007 ni rompe 009, y preserva enlaces estables por código MTPE. | Board | Antes de Ola 1 |
| P6 | **Respuesta para programa `retirado` o con 0 salidas disponibles** | **(a)** HTTP **404 uniforme** (`notFound()`) para códigos inválidos, inexistentes, `borrador`, `retirado` y `publicado` con 0 salidas disponibles hoy, mostrando `not-found.tsx` dedicada con mensaje amigable y enlace al catálogo `/`.<br>**(b)** 404 para inexistentes/`borrador`, y vista específica (HTTP 200 en App Router) «Programa no disponible actualmente» para `retirado` mostrando título y sugerencias de su zona (riesgo de soft-404 en SEO hasta 007). | **Opción (a)**: coherente con `GET /api/programas/[codigo]` (404), no filtra estados internos y evita soft-404 para 007. | Board | Antes de Ola 1 |
| P7 | **Origen de email, teléfono (RF-15) y URL pública (`shareUrl`) antes de 007 y 008** | **(a)** Leer `whatsapp` y `legalNotice` de `settings` (BD) y leer `email`, `phone` y `siteUrl` desde variables de entorno opcionales (`AGENCY_CONTACT_EMAIL`, `AGENCY_CONTACT_PHONE`, `NEXT_PUBLIC_SITE_URL`, documentadas en `.env.example`, coherente con 004 Parte 1 P1); 008 añadirá `email`/`phone` editables en `settings` con prioridad sobre env.<br>**(b)** Añadir columnas `contact_email` y `contact_phone` en `settings` mediante migración `0005` ahora (sin pantalla de edición hasta 008). | **Opción (a)**: cumple RF-15 y RF-16 desde el día 1 sin migración ni edición manual por SQL. | Board | Antes de Ola 1 |
| P8 | **Dependencia operativa con 003 Parte 2** | 004 T8 reutiliza `PUBLIC_CATALOG_TAG` (003 T6) y `loadPublishedCatalogSnapshot` (003 T7); 004 T9 reutiliza `PublicShell` (003 T8). | Ejecutar en las olas coordinadas de §10 (sin archivos en común por ola). | Orquestador | 2 y 3 |

### Contrato de datos
En `src/lib/content/public-detail.ts` (solo servidor):

```ts
import type { AgencyContact } from "../../components/programs/program-detail";
import type { ProgramCardProps } from "../../components/programs/program-card";
import type { ProgramJson } from "./export";

export type PublicAgencyConfig = {
  contact: AgencyContact;
  legalNotice: string | null;
  /** URL base pública HTTPS sin barra final (p. ej. "https://bloqueosmegatravel.pe"), o null si no configurada. */
  siteUrl: string | null;
};

export type PublishedProgramDetail = {
  program: ProgramJson;
  agency: PublicAgencyConfig;
  shareUrl: string | null;
  relatedPrograms: ProgramCardProps[];
};
```

- `parsePublicProgramCode(raw: string): number | null`: acepta solo `/^[1-9]\d{0,9}$/` con valor `<= 2_147_483_647` (rechaza `0`, negativos, decimales, espacios o prefijos no numéricos).
- `getAgencyConfig()`: función con `"use cache"`, `cacheTag(PUBLIC_CATALOG_TAG)` y `cacheLife({ stale: 30, revalidate: 60, expire: 60 })`. Lee `whatsapp` y `legalNotice` de `settings` (normalizando cadenas vacías a `null`), y lee `AGENCY_CONTACT_EMAIL`, `AGENCY_CONTACT_PHONE` y `NEXT_PUBLIC_SITE_URL` (validada con `safeHttpsUrl` y sin barra final).
- `getProgramDetailRecord(code: number)` *(interno)*: función con `"use cache"`, `cacheTag(PUBLIC_CATALOG_TAG, programTag(code))` y `cacheLife({ stale: 30, revalidate: 60, expire: 60 })`. Llama a `getPublishedProgramJson(code)` (`export.ts`); si es `null` o `program.departures.length === 0`, devuelve `null` (RF-04, R16). En paralelo consulta los códigos MTPE de `program_related` ordenados por `position` (`manualCodes`) y los códigos MTPE de otros programas `publicado` en la misma `zone_id` (`zoneCodes`).
- `getPublishedProgramDetail(code: number)`: función exportada sin caché propia para evitar cachés anidadas que superaban el plazo de 60 s (ronda 1 de 004 T8; enmienda `gate_4b5e881ac3e9`):
  1. Combina en paralelo `loadPublishedCatalogSnapshot()` (de 003 Parte 2, con `"use cache"`, `cacheTag(PUBLIC_CATALOG_TAG)`, `cacheLife({ stale: 30, revalidate: 60, expire: 60 })` y filtrado por RF-04), `getProgramDetailRecord(code)` y `getAgencyConfig()`. Si el registro por programa es `null`, devuelve `null` (RF-04, R16).
  2. Resuelve `relatedPrograms` en memoria contra un mapa por código del snapshot publicado:
     - Si `manualCodes` tiene elementos: filtra contra el snapshot preservando `position` y excluyendo el propio programa (descartando borradores, retirados o programas sin salidas disponibles).
     - Si `manualCodes` está vacío: filtra `zoneCodes` contra el snapshot, ordena por próxima salida ascendente (desempate por `code` ascendente) y toma hasta **4** entradas.
     - Transforma cada relacionado a `{ program: item, departuresHref: \`/programas/\${item.code}#salidas\`, detailHref: \`/programas/\${item.code}\`, image: null }`.
  3. Calcula `shareUrl = agency.siteUrl ? \`\${agency.siteUrl}/programas/\${program.code}\` : null`.

### Módulos
- `src/components/programs/program-card.tsx` (T7, ajuste P2): reemplaza las etiquetas `<a>` de «Ver salidas» y «Ver descriptivo» por `Link` de `next/link`, conservando `<a>` externo con `target="_blank" rel="noopener noreferrer"` para «Reservar».
- `src/lib/content/public-detail.ts` (T8, solo servidor): `parsePublicProgramCode`, `getAgencyConfig` y `getPublishedProgramDetail`.
- `.env.example` (T8): documenta las variables opcionales `AGENCY_CONTACT_EMAIL`, `AGENCY_CONTACT_PHONE` y `NEXT_PUBLIC_SITE_URL` (sin valores reales ni secretos, constitución art. 11).
- `src/app/programas/[codigo]/page.tsx` (T9a, Server Component): envuelve la resolución de `params` y carga de datos en `<Suspense>` con estado de carga accesible (`PublicShell`, «Cargando programa…» y siluetas con `aria-hidden="true"`, según `ux.md` Parte 2 §4 y §6); mantiene `parsePublicProgramCode` + `getPublishedProgramDetail` + `notFound()` como defensa en profundidad y, si hay datos, renderiza `PublicShell`, la miga de pan (`Inicio` → zona si existe → título), `<DetailFocus code={program.code} />` y `ProgramDetail` (`showPendingActions={false}`).
- `src/app/programas/[codigo]/not-found.tsx` (T9a, Server Component): renderiza dentro de `PublicShell` el estado 404 uniforme en español («Programa no disponible», ayuda y `<Link href="/">Ver programas disponibles</Link>`, `h1` con `tabIndex={-1}`).
- `src/app/programas/[codigo]/error.tsx` (T9a, `"use client"`): frontera de error para fallos temporales de lectura (UX-10) dentro de `PublicShell`, mostrando «No pudimos cargar el programa» y el botón «Reintentar» conectado a `retry()` sin perder la URL ni el fragmento (`#salidas` / `#detalle-programa`).
- `src/app/programas/[codigo]/detail-focus.tsx` (T9a, `"use client"`): garantiza el desplazamiento y foco programático de UX-9 una vez resuelto `<Suspense>` (al montar tras la carga y en `hashchange` para saltos internos, sin modificar los componentes de Parte 1): con `#salidas`, localiza `<h2 id="salidas-titulo">Elige tu fecha de salida</h2>` (respaldo `#salidas`), le asigna `tabIndex = -1` y las clases de contorno de foco `--color-web-focus`, lo desplaza a la vista (`scrollIntoView({ block: "start" })`) y llama a `focus({ preventScroll: true })` para que `Tab` continúe en los controles del calendario; con `#detalle-programa` o entrada sin fragmento, enfoca `<h1 id="detalle-programa" tabIndex={-1}>`.
- `src/proxy.ts` (T9b): amplía `config.matcher` (manteniendo `"/admin/:path*"` intacto) con `{ source: "/programas/:codigo", missing: [{ type: "header", key: "next-router-prefetch" }, { type: "header", key: "purpose", value: "prefetch" }] }`. En peticiones `GET` y `HEAD` de un solo segmento bajo `/programas/` (salvo `/programas/no-disponible`), valida `parsePublicProgramCode(raw)`: si es inválido reescribe al instante a `/programas/no-disponible` sin I/O; si es numérico, invoca `HEAD /api/programas/disponibles/${code}` contra loopback estricto (`http://127.0.0.1:${port}` usando `process.env.PORT` o el puerto local de `127.0.0.1`/`localhost`, nunca el `Host` del cliente para evitar SSRF y hairpinning). Si la respuesta es `404`, reescribe con `NextResponse.rewrite(new URL("/programas/no-disponible", request.url))`; ante `5xx` o excepción de red, hace `NextResponse.next()` para que `page.tsx` + `error.tsx` ofrezcan «Reintentar» (UX-10).
- `src/app/api/programas/disponibles/[codigo]/route.ts` (T9b, Route Handler): expone únicamente `HEAD`, llama a `await connection()`, valida `parsePublicProgramCode` y consulta `loadPublishedCatalogSnapshot()` (reutilizando la entrada `"use cache"` de R20 con `PUBLIC_CATALOG_TAG` y `cacheLife({ stale: 30, revalidate: 60, expire: 60 })`, invalidada al instante por `updateTag`), devolviendo respuesta vacía `200` o `404` con `Cache-Control: no-store`.
- `src/app/programas/no-disponible/page.tsx` y `src/app/programas/no-disponible/not-found.tsx` (T9b): ruta estática (`○`) cuyo `page.tsx` invoca `notFound()` en prerender y cuyo `not-found.tsx` reexporta `../[codigo]/not-found`, entregando HTTP `404`, `<meta name="robots" content="noindex">` y la vista uniforme «Programa no disponible» en `GET` y `HEAD` sin alterar la URL visible. *(Enmienda 2026-12-06, `task_dbcd25a9d93c`, dividida en T9a y T9b por decisión del Board en `task_3056b263e14c`.)*

### Refresco de contenido publicado (RNF-07) y rendimiento (RNF-08)
- **RNF-07 (≤ 1 min):** las etiquetas `public-catalog` y `public-program-${code}` se invalidan de inmediato en las Server Actions del CMS vía `updateTag("public-catalog")` (003 T6) y expiran en ≤ 60 s (`cacheLife({ stale: 30, revalidate: 60, expire: 60 })`) para reflejar retiros automáticos del cron `retire:departures` y cortes diarios en `settings.timezone` (ADR-001, 1 instancia).
- **RNF-08 (LCP ≤ 2,5 s):** la página es Server Component con solo las 3 islas interactivas ya existentes en `ProgramDetail`; los programas relacionados se resuelven en memoria contra el snapshot cacheado de 003 sin consultas N+1 por tarjeta relacionada; y `next/link` en `ProgramCard` permite prefetch parcial al pasar desde `/` al detalle.

### Permisos
Ruta pública sin sesión (`RF-24`). Nunca expone programas `borrador` ni `retirado`, ni datos de auditoría, ni `origin`. Un error inesperado de BD se captura en la frontera de error sin filtrar trazas ni parámetros SQL (constitución art. 13).

### Tests
Vitest (sin dependencias nuevas):
- `src/components/programs/program-card.test.tsx`: mantiene todas las aserciones de Parte 1 y verifica que «Ver salidas» y «Ver descriptivo» usan `next/link` mientras «Reservar» sigue siendo `<a>` externo; regresión de `program-detail.test.tsx` y `vista-previa/page.test.tsx`.
- `src/lib/content/public-detail.test.ts`:
  - `parsePublicProgramCode` (válidos, `0`, negativos, no numéricos, `> MAX_INT`).
  - `getAgencyConfig` (lectura de `settings` + env válidas/ausentes/inseguras).
  - `getPublishedProgramDetail` contra Postgres de test (`TZ=UTC` y `TZ=America/Lima`): publicado con salidas, borrador → `null`, retirado → `null`, publicado con salidas en cupo 0 o vencidas → `null`, relacionados manuales ordenados por `position` (filtrando retirados), relacionados automáticos por zona (máximo 4, excluyendo el actual) y sin relacionados → `[]`.
- `src/app/programas/[codigo]/page.test.tsx`: detalle completo, ocultación RF-09 con programa mínimo, contacto RF-15 y `shareUrl`, llamadas a `notFound()` para código inválido/no disponible, y renderizado de `not-found.tsx` con enlace a `/`.
- Cada tarea deja `npm run check` en verde y T9 verifica además `npm run build`.

### Mapa de código
`src/db/schema/*` → `src/lib/content/{export, format, cache, public-catalog, public-detail}.ts` → `src/app/api/programas/disponibles/[codigo]/route.ts` ← `src/proxy.ts` → `src/app/programas/no-disponible/{page, not-found}.tsx` y `src/components/public/site-shell.tsx` + `src/components/programs/{program-card, program-detail, departures-calendar, action-bar, visual-resource}.tsx` → `src/app/programas/[codigo]/{page, not-found, error, detail-focus}.tsx`.

## 7. Complejidad justificada
| Excepción | Motivo | Alternativa descartada | ADR |
|---|---|---|---|
| Reutilización del snapshot cacheado de 003 para resolver relacionados en `public-detail.ts` | Evita duplicar la carga por lote (`jscpd` al 3 %) y evita hasta 4 × 12 consultas N+1 al renderizar relacionados | Llamar `getPublishedProgramJson` en bucle por cada programa relacionado (N+1) o crear un DTO paralelo `RelatedCardDto` (viola constitución art. 5) | No requiere ADR |
| Variables opcionales `AGENCY_CONTACT_EMAIL`, `AGENCY_CONTACT_PHONE` y `NEXT_PUBLIC_SITE_URL` | Cumple RF-15 y RF-16 en Parte 2 sin adelantar una migración de `settings` reservada a la spec 008 (004 Parte 1 P1) | Dejar RF-15 sin datos o hardcodear correo/teléfono en el código (viola constitución art. 11) | Decisión P7 del Board |
| Comprobación de 404 en `src/proxy.ts` vía `HEAD /api/programas/disponibles/[codigo]` y reescritura a `/programas/no-disponible` | Con `cacheComponents: true` en Next.js 16.4.6, `notFound()` dentro de la página corre tras enviar el shell `200` (incluso con `instant = false`) y Proxy no aplica `"use cache"` (lanza error con `cacheTag`). Delegar el `HEAD` a un Route Handler sobre loopback reutiliza la caché R20 (`expire: 60`, `updateTag`) y entrega HTTP 404 real en `GET` y `HEAD` acotado a `/programas/:codigo` | `unstable_paramMatching` (API inestable sin documentar; con `expire: 60` sigue dando 200 en numéricos y exige subir `expire` a ≥ 300 s rompiendo R20/RNF-07); `htmlLimitedBots: /.*/` (global para toda la app, no acotable a la ruta); llamada directa a `loadPublishedCatalogSnapshot()` en Proxy (500 por `cacheTag` fuera de `"use cache"`) | No requiere ADR (mecanismo documentado de Next.js 16, decisión del Board 2026-12-06) |

## 8. Contrato de ruta (sin endpoint JSON nuevo)
No hace falta `docs/specs/004-web-detalle-programa/api.md`: no se añaden endpoints JSON ni Server Actions. La ruta pública `/programas/[codigo]` consume `ProgramJson` (`docs/specs/002-modelo-contenido/api.md`) vía `getPublishedProgramDetail(code)` en el servidor y comparte exactamente la misma validación de código que `GET /api/programas/[codigo]` (que no cambia, §3). Para el estado HTTP 404 bajo `cacheComponents: true`, `HEAD /api/programas/disponibles/[codigo]` expone únicamente una sonda sin cuerpo (`200`/`404`, `Cache-Control: no-store`) respaldada por `loadPublishedCatalogSnapshot()`, sin revelar datos editoriales ni modificar contratos JSON.

## 9. UX
La tarea T6 añade la sección «Parte 2» a `docs/specs/004-web-detalle-programa/ux.md` (sin reescribir la Parte 1 aprobada) cubriendo:
- Integración de `ProgramDetail` en la ruta pública `/programas/[codigo]`: cabecera y pie de `PublicShell`, miga de pan (`Inicio` → zona → título) y enlace claro de vuelta al catálogo `/` (coherente con `detalle-programa.png`, sin iconos externos ni hotlinking).
- Página `not-found.tsx` para programas no encontrados, retirados o sin salidas vigentes: tono claro en español, sin mencionar estados internos del CMS («borrador», «retirado»), con acción principal «Ver programas disponibles» hacia `/`.
- Comprobación del comportamiento de salto directo por ancla desde `ProgramCard` («Ver salidas» → `/programas/{codigo}#salidas`, «Ver descriptivo» → `/programas/{codigo}#detalle-programa`), foco inicial y responsive en 360, 768 y 1280 px con tokens `--color-web-*`.

## 10. Tareas
Perfil M: ≤ 8 ficheros y ≤ 400 líneas de diff por tarea. El Arquitecto revisa UX/UI y Frontend (incluida T9a); el Auditor revisa T8 (aislamiento de borradores/retirados y validación de URL/configuración) y T9b (mecanismo 404 y `src/proxy.ts`, que también protege `/admin`). Tamaño: S ≤ 150 líneas, M ≤ 400. Numeración a continuación de T1–T5 de la Parte 1.

| ID | Tarea | Dueño | Tipo | Criterios | Archivos previstos | Verificación | Ola | Tamaño | Sensible |
|---|---|---|---|---|---|---|---|---|---|
| T6 | `ux.md` de 004 Parte 2: marco público del detalle, miga de pan, `not-found.tsx` y microcopy | UX/UI | ux | R16, R21 (diseño y textos) | `docs/specs/004-web-detalle-programa/ux.md` | Revisión del Arquitecto; grep sin «programado» ni «agotado» | 1 | S | No |
| T7 | Ajuste P2 de `ProgramCard`: `<a>` → `next/link` en «Ver salidas» y «Ver descriptivo» + tests | Frontend | tarea | R19 | `src/components/programs/program-card.tsx`, `src/components/programs/program-card.test.tsx` | `npm run check` (`program-card`, `program-detail` y `vista-previa` en verde) | 1 | S | No |
| T8 | Cargador `public-detail.ts` (`getPublishedProgramDetail`, relacionados manuales/automáticos, `getAgencyConfig`, caché) + `.env.example` | Backend | tarea | R15–R18, R20, R22 | `src/lib/content/public-detail.ts`, `src/lib/content/public-detail.test.ts`, `.env.example` | `npm test` con `TZ=UTC` y `TZ=America/Lima`; `npm run check` | 2 | M | Sí (aislamiento de borradores y URLs) |
| T9a | Ficha pública `/programas/[codigo]`, foco de UX-9 y reintento de UX-10 sobre `windows/p2-004-t9-ruta` @ `4f1821c` (`page.tsx`, `not-found.tsx`, `error.tsx`, `detail-focus.tsx` y tests). **Presupuesto:** ≤ 8 archivos y ≤ 400 líneas acumuladas en T9a (`4f1821c` ya suma 3 archivos y 210 líneas frente a `b666cd9`). | Frontend | tarea | R15, R16 (defensa en profundidad en `page.tsx` y vista `not-found.tsx`), R17, R18, R20–R22, UX-9, UX-10 | `src/app/programas/[codigo]/page.tsx`, `src/app/programas/[codigo]/not-found.tsx`, `src/app/programas/[codigo]/page.test.tsx`, `src/app/programas/[codigo]/error.tsx`, `src/app/programas/[codigo]/error.test.tsx`, `src/app/programas/[codigo]/detail-focus.tsx`, `src/app/programas/[codigo]/detail-focus.test.tsx` | `Entorno.ps1 -Accion Check -PostgresDesechable` y `Entorno.ps1 -Accion Build`; foco en `#salidas-titulo` y `#detalle-programa` y reintento en `error.tsx`; revisión del Arquitecto; QA después de integrar | 3 | M | No |
| T9b | Mecanismo HTTP 404 real (`src/proxy.ts` + `HEAD /api/programas/disponibles/[codigo]` + `/programas/no-disponible`) + tests, partiendo de `windows/p2-004-t9-404` sin tocar `src/app/programas/[codigo]/*`. **Presupuesto:** ≤ 8 archivos y ≤ 400 líneas. | Backend | tarea | R16 (HTTP 404 real en `GET` y `HEAD`, prueba en build de producción), R20 (reutilización de caché), R22 | `src/proxy.ts`, `src/proxy.test.ts` (nuevo: matcher, `/admin` intacto, código inválido sin I/O, 404, 200, 5xx o error de red → `next()`, prefetch excluido y loopback que nunca usa `Host`), `src/app/api/programas/disponibles/[codigo]/route.ts`, `src/app/api/programas/disponibles/[codigo]/route.test.ts`, `src/app/programas/no-disponible/page.tsx`, `src/app/programas/no-disponible/not-found.tsx` | `Entorno.ps1 -Accion Check -PostgresDesechable` y `Entorno.ps1 -Accion Build`; prueba de estado HTTP en build de producción (`next start` con `curl -I` y `curl -o /dev/null -w "%{http_code}"`): los cinco casos de R16 en `GET` y `HEAD` → `404`, publicado con salidas → `200` y `/admin` → `307`; revisión del Auditor; QA después de integrar | 3 | M | Sí (`src/proxy.ts` también protege `/admin` y aislamiento 404) |

**Orden (coordinado con 003 Parte 2):**
1. **Ola 1 (en paralelo con 003 T5–T7):** T6 y T7 (tras aprobación del Board de P5–P7). Sin archivos en común con 003 Ola 1.
2. **Ola 2 (en paralelo con 003 T8):** T8 (necesita 003 T6 `cache.ts` y 003 T7 `loadPublishedCatalogSnapshot`).
3. **Ola 3 (en paralelo con 003 T9):** T9a (Frontend, sobre `windows/p2-004-t9-ruta` @ `4f1821c`) y T9b (Backend, sobre `windows/p2-004-t9-404`, sin tocar `src/app/programas/[codigo]/*`) van en paralelo, sin archivos en común entre sí ni con 003 T9 (necesitan T6, T7, T8 y 003 T8 `PublicShell`). En la integración se hace merge de 003 T9, T9a y T9b, y QA verifica tras integrar.

**Gotchas:**
- `getPublishedProgramJson(code)` devuelve el programa si `programs.state = "publicado"` incluso cuando sus salidas disponibles quedaron en `[]` antes del cron de las 00:05 Lima: `getPublishedProgramDetail` **debe** exigir `program.departures.length > 0` para no mostrar una página pública vacía (RF-04, RF-22).
- `next.config.ts` tiene `cacheComponents: true`: en Next.js 16.4.6, `notFound()` invocado dentro de `page.tsx` corre tras enviar el shell `200` (incluso con `instant = false` o fallback diferido), y `src/proxy.ts` no aplica transformaciones `"use cache"` (invocar `loadPublishedCatalogSnapshot()` desde Proxy lanza error en `cacheTag()`). Por eso el 404 real antes del HTML vive en `src/proxy.ts` → `HEAD /api/programas/disponibles/[codigo]` (loopback `127.0.0.1`) → rewrite a `/programas/no-disponible`, mientras `page.tsx` mantiene `<Suspense>` con estado de carga accesible y `notFound()` como defensa en profundidad.
- En `detail-focus.tsx`, el encabezado `<h2>Elige tu fecha de salida</h2>` (`id="salidas-titulo"`) de `DeparturesCalendar` (Parte 1, inmutable por §3) no trae `tabIndex={-1}` de origen: `detail-focus.tsx` asigna `tabIndex = -1` y el contorno `focus-visible` público antes de hacer `scrollIntoView` y `focus({ preventScroll: true })`, de modo que `Tab` avance directo al calendario sin tocar Parte 1.
- No pasar `showPendingActions={true}` en la ruta pública: esa prop es solo para T19 (004 Parte 1 P2); en la web pública, Word/PDF/Redes se ocultan hasta la spec 006.
- En `program-card.tsx` (T7), sustituir únicamente los dos enlaces internos por `Link` de `next/link`; nunca envolver el enlace externo `meganetUrl` («Reservar») en `next/link`.
- En `getPublishedProgramDetail`, respetar el contrato del esquema `program_related` (`src/db/schema/catalog.ts:149`): 0 filas = automático por zona (máx. 4); ≥ 1 fila = selección manual filtrada por RF-04.

## Fuentes (consultadas el 2026-12-05)
- Requisitos del proyecto: `docs/producto/requisitos.md` (RF-04, RF-06, RF-07, RF-09, RF-10, RF-12 a RF-16, RF-20 a RF-22, RF-52 a RF-56, RF-60, RNF-04, RNF-07, RNF-08, RNF-10 a RNF-15) y `docs/producto/brief.md`.
- Decisiones y estado del proyecto: `docs/arquitectura/adr/ADR-001-stack.md`, `docs/arquitectura/constitucion.md`, `docs/arquitectura/mapa-de-codigo.md`, `docs/roadmap.md` y `docs/estado.md` (ajuste P2 de 003 T4 en línea 349).
- Capturas del prototipo: `docs/diseno/cms/capturas/01-inicio-salidas-tabla.png`, `docs/diseno/cms/capturas/17-vista-previa-card-catalogo.png` y `docs/diseno/web/detalle-programa.png`.
- Código base vigente @ `28be6f8`: `next.config.ts`, `src/db/schema/catalog.ts`, `src/lib/content/{export,format,rules,completeness}.ts`, `src/components/programs/{program-card,program-detail}.tsx`, `src/app/api/programas/[codigo]/route.ts` y `src/app/admin/programas/[id]/vista-previa/page.tsx`.
- Next.js 16 App Router, «Cache Components» (`"use cache"`, `cacheTag`, `cacheLife`): https://nextjs.org/docs/app/getting-started/cache-components (consultado el 2026-12-05).
- Next.js 16 API Reference, «`notFound`», «`not-found.js`» y «`<Link>`»: https://nextjs.org/docs/app/api-reference/functions/not-found, https://nextjs.org/docs/app/api-reference/file-conventions/not-found y https://nextjs.org/docs/app/api-reference/components/link (consultado el 2026-12-05).
- Next.js 16.4.6 Official Docs (enmienda T9 del 2026-12-06): «`loading.js` — Status codes» (https://nextjs.org/docs/app/api-reference/file-conventions/loading#status-codes), «Streaming — When does streaming start?» (https://nextjs.org/docs/app/guides/streaming#when-does-streaming-start), «Proxy — Limitations» (https://nextjs.org/docs/app/getting-started/proxy#limitations), «`proxy.js` API Reference» (https://nextjs.org/docs/app/api-reference/file-conventions/proxy), «`cacheLife` — Prerendering behavior» (https://nextjs.org/docs/app/api-reference/functions/cacheLife#prerendering-behavior), «`htmlLimitedBots`» (https://nextjs.org/docs/app/api-reference/config/next-config-js/htmlLimitedBots) y «`error.js`» (`retry`) (https://nextjs.org/docs/app/api-reference/file-conventions/error) (consultados el 2026-12-06).
- W3C, «Web Content Accessibility Guidelines (WCAG) 2.1»: https://www.w3.org/TR/WCAG21/ (consultado el 2026-12-05).
