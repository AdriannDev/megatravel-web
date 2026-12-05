# Spec 003 · Web: listado, buscador y filtros (Parte 1 · componente reutilizable)

Estado: **borrador para revisión del Board** · Decisión del Board (2026-12-05): preparar solo la card reutilizable del programa para desbloquear la vista previa T19 (spec 009, P4 y R11) y la futura portada pública; el resto de la spec 003 (listado, buscador y filtros) se especificará en la Parte 2.
Autor: Arquitecto · Requisitos que cubre (Parte 1): RF-01 (card), RF-04 (consumo seguro de salidas filtradas), RF-52, RF-53 (parte de card), RNF-08, RNF-10, RNF-11, RNF-12 y RNF-13 · ADR: ADR-001 a ADR-005 (aceptados). No hace falta un ADR nuevo: no entra ninguna dependencia (§7).

## 1. Problema y objetivo
La spec 009 (ola 5) necesita la card pública del programa para completar la vista previa privada del editor (T19, prerrequisito P4, RF-32), y la web pública necesitará exactamente la misma card en el catálogo principal (003 Parte 2) y en «Programas relacionados» del detalle (004 Parte 1, RF-07). Sin un componente único alimentado por datos ya cargados, la vista previa duplicaría marcado o divergiría del catálogo público.

Al terminar esta Parte 1:
- Existe un componente de servidor puro `ProgramCard` que recibe un `ProgramJson` ya cargado, las rutas de destino y una imagen opcional, sin hacer consultas a la base de datos ni llamadas de red.
- `ProgramCard` presenta imagen (o respaldo sin hotlinking antes de 005), duración, zona, código `MTPE-NNNNN`, título, países y ciudades, próxima salida disponible, precio «desde» en USD con precio anterior tachado cuando aplica, etiquetas comerciales y las tres acciones de RF-52.
- Los tokens públicos `--color-web-*` quedan definidos en `src/app/globals.css` (sin tocar los del CMS) para 003 y 004, junto con utilidades puras compartidas de formato de moneda, fechas y URLs seguras.
- Tanto la web pública (datos publicados) como la vista previa de T19 (borrador en `previewProgram`) consumen exactamente el mismo componente.

## 2. Requisitos
| ID | Requisito (EARS) | Criterio de aceptación |
|---|---|---|
| R1 | El sistema **deberá** exponer un componente de servidor `ProgramCard` en `src/components/programs/program-card.tsx` que reciba `program: ProgramJson`, `departuresHref`, `detailHref` y una imagen opcional `image`, sin consultar la base de datos ni realizar peticiones de red, para servir tanto a la web pública como a la vista previa T19 (spec 009, P4 y R11). | Inspección estática: el archivo no lleva `"use client"` ni importa `src/db` ni funciones de servidor de `export.ts` (solo `import type { ProgramJson }`). Test con `renderToStaticMarkup` en Vitest sin BD ni mocks de red. |
| R2 | El sistema **deberá** mostrar en `ProgramCard`: espacio visual con la imagen recibida (o el respaldo definido en `ux.md` cuando falta, sin enlaces externos), duración (`{days} días / {nights} noches`), zona (si existe), código MTPE formateado con `formatMtpe(code)` (`MTPE-NNNNN`), título, destino (países y ciudades en su orden) y próxima fecha de salida disponible (`departures[0].date`), todo en español (RF-01, R21 de 009, RNF-13). | Test de componente: renderiza duración, zona, `MTPE-10038`, título, países/ciudades y fecha formateada de `departures[0].date`; sin `image`, muestra el respaldo de `ux.md` y ningún `<img>` roto ni URL de terceros. |
| R3 | **Mientras** `program.fromPrice` no sea nulo, el sistema **deberá** mostrar el precio «desde» en USD con el formato único del proyecto y la leyenda por persona en habitación doble. **Donde** la primera salida disponible con `priceDouble === fromPrice` tenga `pricePrevious` no nulo y mayor que `priceDouble`, el sistema **deberá** mostrar `pricePrevious` tachado (`<del>`) junto al precio vigente con etiqueta accesible (RF-01, RF-11, RF-53, RNF-13). | Tests de `formatUsd` y `ProgramCard`: con `pricePrevious > priceDouble`, aparece `<del>` con el importe tachado y el vigente al lado; si `pricePrevious` es nulo o `<= priceDouble`, no aparece `<del>`. |
| R4 | El sistema **deberá** mostrar las etiquetas vigentes del programa: `featuredLabel` si existe, la promoción activa (de la salida que fija `fromPrice` o, si no tiene, la primera promoción activa entre `departures`, respetando su color con contraste seguro), «Últimas plazas» si alguna salida disponible tiene `lastSeats === true`, y «Crucero» si `isCruise === true`. El sistema **no deberá** mostrar nunca «Agotado» ni el estado «programado» (RF-01, RF-13, MEG-56). | Tests de componente con cada combinación de etiquetas; verificación en el HTML generado y `grep -rniE "programado\|agotado" src/components/programs docs/specs/003-web-listado-programas/ux.md` sin resultados. |
| R5 | El sistema **deberá** ofrecer exactamente tres acciones en `ProgramCard`: «Reservar» (enlace a `meganetUrl` en nueva pestaña con `target="_blank"` y `rel="noopener noreferrer"`, solo si es `https://` válida), «Ver salidas» (enlace a `departuresHref`) y «Ver descriptivo» (enlace a `detailHref`). **Si** `meganetUrl` es nulo o no es `https://`, **entonces** el sistema **deberá** presentar «Reservar» como no disponible según `ux.md` sin emitir enlaces inseguros (`javascript:`, `http:`) ni vacíos (RF-52, constitución art. 12). | Tests de componente: con `meganetUrl` HTTPS válida, las 3 acciones enlazan a sus destinos y «Reservar» incluye `target="_blank"` y `rel="noopener noreferrer"`; con `meganetUrl` nulo o `javascript:alert(1)`, no existe `<a href>` para «Reservar». |
| R6 | **Si** `ProgramCard` recibe un programa sin salidas disponibles (`departures: []` o `fromPrice: null`, caso posible en borradores de T19), **entonces** el sistema **deberá** renderizar la card sin error, omitir la próxima salida y el precio anterior tachado, y mostrar el estado vacío de precio de `ux.md`. El filtrado RF-04 de programas publicados sin salidas queda en los cargadores públicos (RF-04, R11 de 009). | Test de componente con `departures: []` y `fromPrice: null`: renderiza título, código MTPE, acciones disponibles y el texto de precio vacío de `ux.md` sin lanzar excepciones. |
| R7 | `ProgramCard` **deberá** usar únicamente tokens de `src/app/globals.css`, funcionar desde 360 px de ancho sin desbordamiento horizontal, ser operable con teclado con foco visible y cumplir contraste WCAG 2.1 AA y objetivos táctiles de al menos 44 × 44 px (RNF-10, RNF-11, RNF-12, constitución arts. 17 y 18). | `npm run check` en verde; revisión UX contra `17-vista-previa-card-catalogo.png` y `ux.md` sin P1; capturas a 360, 768 y 1280 px al integrarse en T19 o en la Parte 2. |
| R8 | Todos los textos de `ProgramJson` **deberán** renderizarse como texto plano de React (sin `dangerouslySetInnerHTML`) y sin añadir dependencias npm nuevas (RNF-04, RNF-08, constitución arts. 4 y 7). | Revisión del diff y `git diff -- package.json package-lock.json` vacío; test con cadenas que incluyan caracteres especiales escapados correctamente en el HTML. |

## 3. No debe cambiar
- El contrato de `ProgramJson`, `serializeProgram` y `GET /api/programas/[codigo]` (`src/lib/content/export.ts` y `docs/specs/002-modelo-contenido/api.md`).
- Las reglas puras de disponibilidad (`src/lib/content/rules.ts`), reloj (`time.ts`), formato MTPE (`mtpe.ts`) y completitud (`completeness.ts`).
- Los tokens del CMS (`--color-cms-*`) en `src/app/globals.css`: los tokens públicos son **aditivos**.
- Ninguna ruta, acción o pantalla de `/admin` ni la portada provisional `src/app/page.tsx` (la portada pública llega en la Parte 2).
- `docs/diseno/**` y `docs/producto/**`.

## 4. Fuera de alcance
| Fuera | Va en |
|---|---|
| Grilla pública de catálogo, consulta de programas publicados con salidas disponibles (RF-04) y ordenación | 003 · Parte 2 |
| Buscador de texto completo en título, países, ciudades, itinerario, hoteles y descripción (RF-02) | 003 · Parte 2 |
| Filtros combinables por país, zona, fecha de salida, duración, categoría, promociones y cruceros (RF-03) | 003 · Parte 2 |
| Página de detalle reutilizable y sus bloques | 004 · Parte 1 |
| Subida y optimización de imágenes de la card (Biblioteca Visual y R2) | 005 y 010 |
| URLs amigables, metadatos SEO, Open Graph y analítica | 007 |
| Pantalla `/admin/programas/[id]/vista-previa` que consume `ProgramCard` | 009 · T19 |

## 5. Inventario de reutilización
Consultas ejecutadas con `graphify query` el 2026-12-05 sobre el grafo actualizado (`graphify-out/graph.json`, 1288 nodos).

| Necesidad | Búsqueda | Existe | Ruta | Decisión |
|---|---|---|---|---|
| Tipo único del programa serializado | `graphify query "export.ts ProgramExport exportProgram"` | Sí (`ProgramJson`, `serializeProgram`, `getPublishedProgramJson`) | `src/lib/content/export.ts` | Reutilizar `ProgramJson` con `import type` sin crear DTOs nuevos (constitución art. 5) |
| Cargador de vista previa de borradores | `graphify query "export.ts ProgramExport exportProgram"` | Sí (`previewProgram`) | `src/lib/content/editor.ts` | Ya devuelve `ProgramJson`; T19 alimenta `ProgramCard` directamente con su salida |
| Completitud de bloques del CMS | `graphify query "card detalle programa export completeness"` | Sí (`completeness`, `CompletenessInput`) | `src/lib/content/completeness.ts` | No acoplar a la card (mide X/9 del editor); seguir su patrón de módulo puro sin BD |
| Formato de código MTPE (`MTPE-10038`) | `graphify query "format currency price USD date fecha"` | Sí (`formatMtpe`) | `src/lib/content/mtpe.ts` | Reutilizar directamente en la cabecera de la card |
| Formato de moneda USD y fechas ISO | `graphify query "format currency price USD date fecha"` | Repetido en 3 vistas del CMS (`salidas.tsx`, `programas/page.tsx`, `_editor/departures.tsx`) | `src/app/admin/**` | Extraer utilidades puras en `src/lib/content/format.ts` (regla de tres, constitución art. 2) para 003 y 004 |
| Tokens de diseño | `graphify query "globals.css tokens components"` | Parcial (solo `--color-cms-*`) | `src/app/globals.css` | Añadir tokens públicos `--color-web-*` aditivos en `@theme inline` (T2) |
| Carpeta de componentes reutilizables | Revisión de `docs/arquitectura/mapa-de-codigo.md` | Pendiente de rellenar (`[Componentes de UI reutilizables]`) | `src/components/programs/` | Inaugurar `src/components/programs/` y registrarla en `mapa-de-codigo.md` |

## 6. Diseño

### Prerrequisitos (decisiones abiertas para el Board)
| ID | Qué | Dueño | Ola |
|---|---|---|---|
| P1 | **Tokens públicos compartidos `--color-web-*` en `src/app/globals.css`:** definir la paleta pública (marca, CTA naranja de «Reservar», superficies y estados) en T2 de esta spec y reutilizarla en 004 sin tocar `--color-cms-*` (recomendado: sí, una sola tarea evita conflictos entre ramas paralelas). | Board | 1 |
| P2 | **Formato único de precios USD (RNF-13):** elegir entre mostrar enteros sin decimales como en la captura `17-vista-previa-card-catalogo.png` (`USD 1,499`, y 2 decimales solo si hay céntimos) o siempre 2 decimales (`USD 1,499.00`). Recomendado: enteros sin decimales y 2 decimales solo cuando existan céntimos, en `formatUsd`. | Board | 1 |
| P3 | **Imagen de la card antes de la spec 005:** hasta que 005/010 incorporen la Biblioteca Visual, mostrar un marcador visual con tokens de marca y relación de aspecto reservada cuando `image` sea nulo, sin hotlinking externo (recomendado: sí). | Board | 1 |

### Contrato de datos
`ProgramCard` es un componente de servidor puro. Su contrato de entrada vive en `src/components/programs/program-card.tsx`:

```ts
import type { ProgramJson } from "../../lib/content/export";

export type ProgramCardImage = {
  url: string;
  alt: string;
};

export type ProgramCardProps = {
  program: ProgramJson;
  /** Destino de «Ver salidas» (p. ej. `/programas/10038#salidas` o `?vista=detalle#salidas` en T19). */
  departuresHref: string;
  /** Destino de «Ver descriptivo» (p. ej. `/programas/10038` o `?vista=detalle` en T19). */
  detailHref: string;
  /** Imagen principal de la card; opcional hasta las specs 005/010. */
  image?: ProgramCardImage | null;
};
```

- **Sin consultas ni acoplamiento de rutas:** recibir `departuresHref` y `detailHref` permite que `ProgramCard` permanezca como componente de servidor sin `onClick`, funcione con `<Link>` / `<a>` nativos en la web pública (con el código MTPE o futuros slugs de 007) y navegue dentro de `/admin/programas/[id]/vista-previa` en T19.
- **Derivación determinista de precio anterior y promoción:**
  - `fromPrice` ya viene calculado en `ProgramJson` por `serializeProgram`.
  - Se toma la primera salida en `program.departures` cuyo `priceDouble === program.fromPrice`. Si su `pricePrevious !== null && pricePrevious > priceDouble`, se muestra tachado (RF-53).
  - La promoción de la card es la de esa salida si existe; si no, la primera `promotion` no nula entre `program.departures`. Todas las promociones en `ProgramJson` ya están filtradas por vigencia (`isPromotionActive`).
  - «Últimas plazas» se muestra si `program.departures.some((d) => d.lastSeats)`.
  - Próxima salida: `program.departures[0]?.date ?? null` (`export.ts` y `editor.ts` ya ordenan `departures` por `date` ascendente).

### Módulos
- `src/lib/content/format.ts` (puro, sin BD, importable desde servidor y cliente):
  - `formatUsd(amount: number): string`: formato único USD en español (según P2).
  - `formatShortDate(isoDate: string): string`: `YYYY-MM-DD` → fecha corta legible en español (`es-PE`, `timeZone: "UTC"` para evitar desfases de día).
  - `formatMonthYear(isoDate: string): string`: `YYYY-MM-DD` → «Enero 2027» (lo reutiliza 004).
  - `safeHttpsUrl(value: string | null | undefined): string | null`: valida `URL` con protocolo `https:` y sin credenciales; devuelve `null` si es inválida (constitución art. 12).
  - `whatsappQuoteUrl(whatsapp: string | null | undefined, message: string): string | null`: normaliza el número a dígitos y construye `https://wa.me/{digitos}?text={encoded}` (lo reutiliza 004).
- `src/components/programs/program-card.tsx` (Server Component): renderiza el `<article>` completo de la card usando solo HTML semántico, `next/link`, `formatMtpe`, `format.ts` y tokens `--color-web-*`.

### Permisos
Componente puramente presentacional sin acceso a datos ni mutaciones. La autorización sigue en los cargadores que lo invocan:
- Web pública (003 Parte 2): solo programas `publicado` con al menos una salida disponible (RF-04).
- Vista previa (009 T19): exige sesión válida del CMS (`verifySession`) y carga el borrador con `previewProgram(id)`.

### Tests
Vitest con `renderToStaticMarkup` (mismo patrón que `src/app/page.test.tsx`, sin dependencias nuevas):
- `src/lib/content/format.test.ts`: pruebas de `formatUsd`, `formatShortDate` con `TZ=UTC` y `TZ=America/Lima`, `safeHttpsUrl` (acepta `https://`, rechaza `http://`, `javascript:`, malformadas) y `whatsappQuoteUrl`.
- `src/components/programs/program-card.test.tsx`: card completa, precio anterior tachado vs no tachado, etiquetas (`featuredLabel`, promoción, «Últimas plazas», «Crucero»), ausencia de «Agotado», las 3 acciones (con y sin `meganetUrl`), estado sin salidas (`departures: []`, `fromPrice: null`) y respaldo sin imagen.
- Cada tarea deja `npm run check` (`lint`, `typecheck`, `dup`, `knip`, `test`) en verde.

### Mapa de código
`src/lib/content/export.ts` (solo tipo `ProgramJson`), `src/lib/content/mtpe.ts`, `src/lib/content/format.ts` → `src/components/programs/program-card.tsx` → consumido por `src/app/admin/programas/[id]/vista-previa/page.tsx` (009 T19), `src/components/programs/program-detail.tsx` (004 Parte 1) y el futuro catálogo público `src/app/page.tsx` (003 Parte 2).
Al implementar T3 y T4 se actualiza la tabla de `docs/arquitectura/mapa-de-codigo.md` con `src/components/programs/` (componentes reutilizables) y `src/lib/content/format.ts` (utilidades puras).

## 7. Complejidad justificada
- **Sin dependencias nuevas.** HTML semántico, `next/link`, `Intl.NumberFormat` / `Intl.DateTimeFormat` nativos y Tailwind v4 con tokens.
- **Un solo modelo (`ProgramJson`).** No se crea un DTO paralelo `ProgramCardDto` (constitución art. 5); si en la Parte 2 el listado público necesita una consulta más ligera para 300 programas, se evaluará entonces con datos medidos.
- **Extracción de `src/lib/content/format.ts`.** Ya existen 3 formateadores locales en `src/app/admin/**` y entran 003 y 004; unificar en un módulo puro cumple la regla de tres (constitución art. 2) y evita disparos de `jscpd`.

## 8. Contrato de componente (sin endpoints nuevos)
No hace falta `api.md` en esta Parte 1: no se crea ningún endpoint HTTP ni ninguna Server Action. La fuente de datos sigue siendo `ProgramJson` documentado en `docs/specs/002-modelo-contenido/api.md` (y `previewProgram` en `src/lib/content/editor.ts` para T19). Si la Parte 2 añade un endpoint público de listado/búsqueda, creará `docs/specs/003-web-listado-programas/api.md` entonces.

## 9. UX
La tarea T1 entrega `docs/specs/003-web-listado-programas/ux.md` con:
- Anatomía exacta de la card tomando como referencia `docs/diseno/cms/capturas/17-vista-previa-card-catalogo.png` (y `01-inicio-salidas-tabla.png` para el precio anterior tachado de RF-53), adaptando el formato del código al estándar `MTPE-NNNNN` (009 R21) y excluyendo «Agotado».
- Estados: con imagen y sin imagen (respaldo de marca), con precio anterior tachado y sin él, sin salidas / sin precio (vista previa de borradores), con y sin `meganetUrl`, combinaciones de etiquetas (destacada, promoción con color de fondo/borde legible, últimas plazas, crucero) y títulos o listas de ciudades largas.
- Responsive en 360 px, 768 px y 1280 px, objetivos táctiles ≥ 44 × 44 px, recorrido con teclado y microcopy exacto en español.

La tarea T2 define los tokens `--color-web-*` en `src/app/globals.css` para 003 y 004. El Arquitecto revisa ambas tareas.

## 10. Tareas
Perfil M: ≤ 8 ficheros y ≤ 400 líneas de diff por tarea. El Arquitecto revisa las tareas de UX/UI y Frontend; el Auditor revisa si alguna tarea toca lógica de validación sensible. Tamaño: S ≤ 150 líneas, M ≤ 400.

| ID | Tarea | Dueño | Tipo | Criterios | Archivos previstos | Verificación | Ola | Tamaño | Sensible |
|---|---|---|---|---|---|---|---|---|---|
| T1 | `ux.md` de 003 Parte 1: anatomía de la card, estados, microcopy, responsive y accesibilidad | UX/UI | ux | R2–R7 (diseño y textos) | `docs/specs/003-web-listado-programas/ux.md` | Revisión del Arquitecto; grep de R4 | 1 | S | No |
| T2 | Tokens públicos `--color-web-*` en `src/app/globals.css` (compartidos con 004) | UX/UI | ux | R7 | `src/app/globals.css` | `npm run check`; revisión del Arquitecto; `--color-cms-*` intactos | 1 | S | No |
| T3 | Utilidades puras `format.ts` (`formatUsd`, fechas, `safeHttpsUrl`, `whatsappQuoteUrl`) y tests | Frontend | tarea | R2, R3, R5, R8 | `src/lib/content/format.ts`, `src/lib/content/format.test.ts`, `docs/arquitectura/mapa-de-codigo.md` | `npm test` con `TZ=UTC` y `TZ=America/Lima`; `npm run check` | 1 | S | No |
| T4 | Componente de servidor `ProgramCard` y tests | Frontend | tarea | R1–R8 | `src/components/programs/program-card.tsx`, `src/components/programs/program-card.test.tsx`, `docs/arquitectura/mapa-de-codigo.md` | `npm run check`; grep de R4; revisión del Arquitecto | 2 | M | No |

**Orden:**
1. **Ola 1 (en paralelo):** T1, T2 y T3. No comparten ficheros entre sí ni con la Ola 1 de 004 Parte 1. Necesitan aprobación de la spec y decisiones P1–P3 del Board.
2. **Ola 2:** T4 (necesita T1, T2 y T3). Al integrarse en `windows/continuidad`, desbloquea el bloque de «Programas relacionados» de 004 T5 y la pestaña «Card del catálogo» de 009 T19.

**Gotchas:**
- La captura `17-vista-previa-card-catalogo.png` muestra `MTPE 20210` (anterior a MEG-93); el formato oficial y obligatorio es `formatMtpe(code)` → `MTPE-20210` (spec 009 R21).
- Formatear fechas ISO `YYYY-MM-DD` siempre con `timeZone: "UTC"` (`new Date(`${iso}T00:00:00Z`)`) para que en `America/Lima` no retrocedan un día.
- El color de una promoción viene del CMS como hex (`promotion.color`): si se usa como fondo de insignia, asegurar contraste WCAG AA (texto calculado o estilo con acento de borde/punto sobre superficie de token definido en `ux.md`).
- `knip` comprueba exportaciones usadas: `program-card.test.tsx` importa `ProgramCard` y los tipos exportados; no añadir `ignore` a `knip` (constitución art. 9). Al integrar 004 T5 y 009 T19 tendrá además consumidores en producción.
- Nunca importar funciones con BD de `src/lib/content/export.ts` desde `program-card.tsx`: solo `import type { ProgramJson }`.

## Fuentes (consultadas el 2026-12-05)
- Requisitos del proyecto: `docs/producto/requisitos.md` (RF-01 a RF-04, RF-11, RF-13, RF-52, RF-53, RNF-04, RNF-08, RNF-10 a RNF-13) y `docs/producto/brief.md`.
- Capturas del prototipo: `docs/diseno/cms/capturas/17-vista-previa-card-catalogo.png`, `docs/diseno/cms/capturas/01-inicio-salidas-tabla.png` y guía `docs/diseno/cms/README.md` (§4).
- Modelo y contratos existentes: `docs/specs/002-modelo-contenido/spec.md`, `docs/specs/002-modelo-contenido/api.md`, `docs/specs/009-cms-gestion-programas/spec.md` (P4, R11, R21, T19), `docs/specs/009-cms-gestion-programas/ux.md` y código en `src/lib/content/{export,editor,completeness,mtpe,rules}.ts` @ `e2297f9`.
- Next.js App Router, «Server and Client Components»: https://nextjs.org/docs/app/getting-started/server-and-client-components (consultado el 2026-12-05).
- MDN Web Docs, «Intl.NumberFormat»: https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/NumberFormat (consultado el 2026-12-05).
- W3C, «Web Content Accessibility Guidelines (WCAG) 2.1»: https://www.w3.org/TR/WCAG21/ (consultado el 2026-12-05).
