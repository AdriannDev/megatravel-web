# Spec 003 · Web: listado, buscador y filtros (Parte 1 · componente reutilizable)

Estado: **Aprobada · 7cabff9 · 2026-12-05** · Decisión del Board (2026-12-05): preparar solo la card reutilizable del programa para desbloquear la vista previa T19 (spec 009, P4 y R11) y la futura portada pública; el resto de la spec 003 (listado, buscador y filtros) se especificará en la Parte 2.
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
| R5 | El sistema **deberá** ofrecer exactamente tres acciones en `ProgramCard`: «Reservar» (enlace a `meganetUrl` en nueva pestaña con `target="_blank"` y `rel="noopener noreferrer"`, solo si es `https://` válida), «Ver salidas» (enlace a `departuresHref`) y «Ver descriptivo» (enlace a `detailHref`). **Si** `meganetUrl` es nulo o no es `https://`, **entonces** el sistema **deberá** presentar «Reservar» como no disponible según `ux.md` sin emitir enlaces inseguros (`javascript:`, `http:`) ni vacíos (RF-52, constitución art. 12). | Tests de componente: con `meganetUrl` HTTPS válida, las 3 acciones enlazan a sus destinos y «Reservar» incluye `target="_blank"` y `rel="noopener noreferrer"`; con `meganetUrl` nulo o `javascript:alert(1)`, no existe `<a href>` para «Reservar». **Ajuste 022 (R16):** los textos pasan a «Ver más información», que enlaza a `detailHref`, y «Descargar descriptivo». |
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

### Prerrequisitos (decisiones del Board aprobadas el 2026-12-05 · `task_059881548a11`, `gate_b1930816f89a`)
| ID | Qué | Dueño | Ola |
|---|---|---|---|
| P1 | **Aprobada · Tokens públicos compartidos `--color-web-*` en `src/app/globals.css`:** definir la paleta pública `--color-web-*` (marca, CTA naranja de «Reservar», superficies y estados) en T2 de esta spec y reutilizarla en 004 sin tocar `--color-cms-*`. | Board | 1 |
| P2 | **Aprobada · Formato único de precios USD (RNF-13):** mostrar importes enteros sin decimales (`USD 1,499`) y 2 decimales cuando existan céntimos (`USD 1,499.50`) en `formatUsd`. | Board | 1 |
| P3 | **Aprobada · Imagen de la card antes de la spec 005:** hasta que 005/010 incorporen la Biblioteca Visual, mostrar un marcador visual con tokens y relación de aspecto reservada cuando falta imagen (`image` nulo), sin enlazar imágenes externas. | Board | 1 |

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
  - `formatUsd(amount: number): string`: formato único USD en español (`USD 1,499` en importes enteros y `USD 1,499.50` con céntimos; P2 aprobada).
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
1. **Ola 1 (en paralelo):** T1, T2 y T3. No comparten ficheros entre sí ni con la Ola 1 de 004 Parte 1. Spec y decisiones P1–P3 aprobadas por el Board el 2026-12-05.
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

---

# Parte 2 · Página pública de listado, buscador y filtros

Estado: **hecha en `develop` · enmendada en filtros, orden y acciones por la Spec 013 (pendiente de aprobación del Board, 2026-12-07)** · Base: Parte 1 integrada en `windows/continuidad` @ `28be6f8` · Decisión del Board (2026-12-05, chat del Orquestador): redactar 003/004 Parte 2 tras cerrar Parte 1 y 009.
> **Enmienda mínima (Board, 2026-12-07 · [`docs/specs/013-web-home-rediseno/spec.md`](../013-web-home-rediseno/spec.md)):** en `/`, los filtros (R11) pasan a calendario de rango `desde`/`hasta` + 9 grupos multiselección (`pais`, `zona`, `categoria_hotel` tomada de hoteles `program_hotels.hotel_category`, `aerolinea`, `promocion` incluyendo `nuevo` «Nuevo producto», `mes`, `duracion`, `naviera` y `destino` por ciudades con lista desplazable y buscador progresivo; sin Origen ni Programa; `categoria` sobre `program.categories` y `crucero=1` quedan retrocompatibles en URL), el orden por defecto (R12) pasa a `destacados` (empate por próxima salida), se añade el selector de vista `tarjetas`/`lista` y en `ProgramCard` (`variant="home"`) «Ver descriptivo» (R5) usa `programs.cafe_url` (omitido si falta, D1(a)) mientras «Ver salidas» enlaza a `/programas/[codigo]#salidas`.
Autor: Arquitecto · Requisitos que cubre (Parte 2): RF-01 (grilla pública), RF-02, RF-03, RF-04, RF-52, RF-53, RNF-03, RNF-04, RNF-07, RNF-08, RNF-10 a RNF-14 · ADR: ADR-001 a ADR-005 (aceptados). No hace falta un ADR nuevo: no entra ninguna dependencia npm (§7).

## 1. Problema y objetivo
La Parte 1 dejó el componente puro `ProgramCard`, las utilidades `format.ts` y los tokens `--color-web-*`, pero la portada pública `src/app/page.tsx` sigue siendo el esqueleto provisional de la spec 001 («Megatravel / Programas de viaje.»). El cliente final aún no puede explorar los programas publicados, buscar en su contenido completo ni combinar filtros por destino, zona, fecha, duración, categoría, promoción o crucero.

Al terminar esta Parte 2:
- La portada `/` muestra el catálogo real de programas en estado `publicado` que tengan al menos una salida disponible hoy según `isDepartureAvailable` en `settings.timezone` (RF-04, RNF-14), usando `ProgramCard` sin duplicar presentación.
- El usuario puede buscar en todo el contenido estructurado del programa (RF-02) y combinar los 7 filtros de RF-03, con resultados paginados y sincronizados en la URL (`searchParams`) para poder recargar o compartir la búsqueda.
- Los estados vacío (sin programas publicados), sin resultados (con acción directa «Limpiar filtros») y de error recuperable quedan resueltos con accesibilidad WCAG 2.1 AA y soporte mobile-first desde 360 px.
- Los cambios publicados desde el CMS y los retiros del cron `retire:departures` se reflejan en la web en ≤ 1 min (RNF-07) manteniendo un rendimiento compatible con RNF-08 en el volumen de 300 programas × 20 salidas (RNF-03).

## 2. Requisitos
Numeración a continuación de los requisitos R1–R8 de la Parte 1.

| ID | Requisito (EARS) | Criterio de aceptación |
|---|---|---|
| R9 | El sistema **deberá** renderizar en `/` el catálogo público con `ProgramCard` mostrando únicamente programas en estado `publicado` que tengan al menos una salida disponible hoy según `isDepartureAvailable` en `settings.timezone`, pasando `departuresHref="/programas/${code}#salidas"`, `detailHref="/programas/${code}"` e `image={null}` hasta 005/010 (RF-01, RF-04, RF-20 a RF-22, RF-52, RF-53, RNF-14). | Tests de `listPublishedCatalog` contra Postgres de test con `TZ=UTC` y `TZ=America/Lima`: excluye borradores, retirados, publicados sin salidas y publicados cuyas salidas tienen cupo 0 o fecha de retiro alcanzada. Test de `src/app/page.test.tsx`: cada card enlaza a `/programas/{code}` y `/programas/{code}#salidas` y conserva las 3 acciones de RF-52. |
| R10 | **Cuando** el usuario introduzca una consulta en el buscador (`?q=...`), el sistema **deberá** filtrar los programas publicados buscando sin distinguir mayúsculas ni tildes en todo el contenido estructurado del programa: código MTPE (`10038` o `MTPE-10038`), título, zona, países, ciudades, categorías, vuelo/ruta, itinerario (título y cuerpo de cada día), hoteles (país, ciudad, hotel y categoría), listas de incluye/no incluye/requisitos/condiciones, notas y tours opcionales (nombre y descripción). Múltiples términos en `q` se evaluarán en conjunción (`AND`) (RF-02, RNF-04). | Tests de `listPublishedCatalog`: coincidencia insensible a tildes y mayúsculas en cada bloque (p. ej. una palabra que solo aparece en un día del itinerario, un nombre de hotel, una ciudad, una nota o un código `MTPE-10038`/`10038`); consulta multi-término exige todos los términos; consultas con comillas, operadores SQL o texto vacío no fallan. **Sustituido en los campos y la coincidencia por 022 (R20).** |
| R11 | El sistema **deberá** ofrecer filtros combinables en conjunción (`AND`) entre sí y con `q` por: país (`pais`), zona (`zona`), mes de salida disponible (`mes` en formato `YYYY-MM`, según P5), tramo de duración en días (`duracion`: `1-7`, `8-14`, `15+`), categoría (`categoria`), promociones (`promocion`: cualquier promoción vigente `activas` o etiqueta concreta de promoción vigente hoy) y cruceros (`crucero=1`). Las opciones disponibles de país, zona, mes, categoría y promoción **deberán** derivarse únicamente de los programas publicados con salidas disponibles hoy (RF-03). | Tests de `listPublishedCatalog`: cada filtro aislado y combinaciones simultáneas (`q` + `pais` + `mes` + `duracion` + `promocion` + `crucero`); las facetas devueltas no incluyen países, zonas, meses ni promociones que solo pertenezcan a borradores, retirados o promociones caducadas. |
| R12 | El sistema **deberá** reflejar búsqueda, filtros activos, ordenación (`orden`: `proxima`, `precio_asc`, `precio_desc`, `duracion_asc`) y página actual (`pagina`) en los `searchParams` de `/` de modo que recargar o compartir la URL reproduzca exactamente los mismos resultados en SSR. Por defecto ordenará por próxima salida disponible ascendente (desempate por `mtpeCode` ascendente). | Tests de `parseCatalogParams` y `buildCatalogHref`: ida y vuelta determinista, omisión de valores vacíos o por defecto en la URL, normalización de valores desconocidos y renderizado SSR de `page.tsx` con `searchParams` prellenados. |
| R13 | **Mientras** el total de programas coincidentes supere el tamaño de página (`CATALOG_PAGE_SIZE = 12`), el sistema **deberá** paginar la grilla con enlaces `<Link>` a `?pagina=N` que conserven todos los filtros y orden activos, mostrando el recuento total y la posición actual (RNF-08, RNF-12). | Tests con 25 programas: página 1 devuelve 12, página 2 devuelve 12, página 3 devuelve 1; `pagina=0`, `-3` o `abc` normalizan a `1`; una página mayor que `totalPages` normaliza a `totalPages`; los enlaces preservan `q` y filtros. |
| R14 | **Si** no hay ningún programa publicado con salidas disponibles en el catálogo, **entonces** el sistema **deberá** mostrar el estado vacío de catálogo definido en `ux.md`. **Si** hay programas publicados pero la búsqueda o filtros activos devuelven 0 resultados, **entonces** el sistema **deberá** mostrar el estado «sin resultados» con los filtros activos y una acción directa «Limpiar filtros» hacia `/`. **Si** falla la lectura en servidor, **entonces** mostrará un estado de error recuperable con enlace de reintento sin filtrar errores internos de BD (constitución art. 13). | Tests de `src/app/page.test.tsx` cubriendo los tres estados: catálogo vacío, 0 resultados con enlace/acción a `/` y error capturado del cargador sin exponer trazas ni mensajes SQL. |
| R15 | **Cuando** una Server Action del CMS cree, modifique, cambie de estado o elimine un programa, salida, promoción o término de catálogo maestro, el sistema **deberá** invalidar inmediatamente la etiqueta de caché pública `public-catalog` (`updateTag("public-catalog")`). Asimismo, el cargador cacheado del catálogo **deberá** expirar en como máximo 60 segundos (`cacheLife({ stale: 30, revalidate: 60, expire: 60 })`) para reflejar los retiros del cron externo `retire:departures` y los cortes de fecha en `settings.timezone` en ≤ 1 min (RNF-07, ADR-001). | Inspección estática de `"use cache"`, `cacheTag("public-catalog")` y `cacheLife` en `public-catalog.ts`; tests verificando que el helper `invalidatePublicCatalog()` se invoca tras escrituras exitosas de las 4 zonas de acciones del CMS y no cuando se rechazan por permisos, validación o conflicto. |
| R16 | El cargador del catálogo **deberá** leer los programas publicados y sus tablas hijas mediante consultas agrupadas por lote (sin N+1 por programa) y ejecutar la búsqueda y el filtrado sobre 300 programas × 20 salidas sintéticos en ≤ 500 ms en servidor. La página `/` **deberá** renderizarse en SSR con `<Suspense>` compatible con `cacheComponents: true`, hidratando solo la isla de filtros y manteniendo el formulario operable sin JavaScript (`<form method="get" action="/">`) (RNF-03, RNF-08). | Test de volumen en `public-catalog.test.ts` con 300 programas × 20 salidas verificando latencia ≤ 500 ms; `npm run build` en verde con `cacheComponents: true`; inspección de `<form method="get" action="/">`. |
| R17 | La página pública de catálogo (cabecera con enlace a `/`, buscador, controles y panel de filtros, chips activos, resumen de resultados con `role="status"`, grilla de `ProgramCard`, paginación y pie con contacto de RF-15 si está configurado) **deberá** usar únicamente tokens `--color-web-*` de `src/app/globals.css`, funcionar desde 360 px sin desbordamiento horizontal, operarse por completo con teclado y cumplir WCAG 2.1 AA con objetivos táctiles ≥ 44 × 44 px (RNF-10, RNF-11, RNF-12, RNF-13). | `npm run check` en verde; revisión UX contra `ux.md` de Parte 2 sin P1; capturas a 360, 768 y 1280 px y comprobación de foco/teclado/axe en QA. |
| R18 | Toda entrada de `searchParams` **deberá** validarse y acotarse en el servidor (`q ≤ 120` caracteres, listas blancas para `duracion` y `orden`, regex `^\d{4}-(0[1-9]|1[0-2])$` para `mes`, entero positivo para `pagina`), todo texto se renderizará como texto plano de React (sin `dangerouslySetInnerHTML`), no se expondrán borradores, retirados, `origin` ni IDs internos, y no se añadirá ninguna dependencia npm nueva (RNF-04, constitución arts. 7 y 12). | `git diff -- package.json package-lock.json` vacío; tests con `searchParams` malformados o payloads XSS; `grep -rniE "programado\|agotado" src/app/page.tsx src/components/programs src/components/public src/lib/content/public-catalog*` sin resultados. |

## 3. No debe cambiar
- El contrato visual y funcional de `ProgramCard` de la Parte 1 (el ajuste P2 de `<a>` → `next/link` en «Ver salidas» y «Ver descriptivo» se ejecuta en 004 Parte 2 T7 para evitar ediciones concurrentes en el mismo archivo).
- El contrato de `ProgramJson`, `serializeProgram`, `getPublishedProgramJson` y `GET /api/programas/[codigo]` (`src/lib/content/export.ts` y `docs/specs/002-modelo-contenido/api.md`).
- Los tokens `--color-cms-*` en `src/app/globals.css`, `src/app/layout.tsx` (que envuelve también `/admin`) y todas las rutas y guardas de `/admin` (solo se añade la llamada no invasiva a `invalidatePublicCatalog()` tras escrituras exitosas).
- `src/lib/content/rules.ts`, `time.ts`, `mtpe.ts`, `completeness.ts`, el esquema de BD actual (`src/db/schema/**`) si el Board aprueba P4 opción A, y `docs/diseno/**` / `docs/producto/**`.

## 4. Fuera de alcance y dependencias
| Fuera | Va en | Dependencia / punto de enganche |
|---|---|---|
| Ruta pública `/programas/[codigo]`, su cargador de detalle, relacionados y ajuste P2 `next/link` de `ProgramCard` | 004 · Parte 2 | 003 enlaza sus cards a `/programas/{code}` y `/programas/{code}#salidas`, y comparte `PublicShell` y el snapshot cacheado |
| Banners y popups en portada (RF-05, RF-39), Mega Blog por RSS (RF-70) e imágenes reales de la card (Biblioteca Visual y R2) | 005 y 010 | `page.tsx` reserva la estructura superior/inferior limpia para montar banners y Mega Blog sin reescribir la grilla, y pasa `image={null}` a `ProgramCard` hasta 005 |
| Documentos descargables (Word, PDF sin marca, condiciones) | 006 | Sin impacto directo en la grilla de 003 |
| URLs amigables con slug, meta/Open Graph avanzados, `sitemap.xml`, analítica y banner de cookies | 007 | Cuando 007 añada slugs, solo cambia `detailHref`/`departuresHref` pasados a `ProgramCard`; 003 deja un `<title>` básico en español |
| Configuración global editable (`settings`: WhatsApp, email, teléfono, aviso legal) y su invalidación de caché | 008 | 003 muestra en el pie el contacto devuelto por `getAgencyConfig()` (definido en 004 Parte 2 T8), que 008 pasará a leer de `settings` |
| Endpoint REST `GET /api/programas` para chatbot futuro | RF-50 (futuro) | Si se necesita más adelante, expondrá el mismo cargador `listPublishedCatalog` |

## 5. Inventario de reutilización
Consultas ejecutadas con `graphify query` el 2026-12-05 sobre `graphify-out/graph.json` (1440 nodos): `graphify query "programas publicados export busqueda ProgramCard"`, `graphify query "getPublishedProgramJson serializeProgram export.ts"`, `graphify query "searchPrograms programs departures settings catalog.ts"`, `graphify query "revalidateTag revalidatePath cache"` y `graphify query "actions.ts admin mutations"`.

| Necesidad | Búsqueda | Existe | Ruta | Decisión |
|---|---|---|---|---|
| Card de programa y contrato único | `graphify query "programas publicados export busqueda ProgramCard"` | Sí (`ProgramCard`, `ProgramCardProps`) | `src/components/programs/program-card.tsx` | Reutilizar directamente en la grilla de `/` |
| Tipo `ProgramJson` y serializador puro con disponibilidad | `graphify query "getPublishedProgramJson serializeProgram export.ts"` | Sí (`ProgramJson`, `ProgramRows`, `serializeProgram`, `plain`) | `src/lib/content/export.ts` | Reutilizar `serializeProgram` por lote en `public-catalog.ts` para conservar un solo modelo (constitución art. 5) |
| Reglas de disponibilidad, precio «desde» y promociones | `graphify query "getPublishedProgramJson serializeProgram export.ts"` | Sí (`isDepartureAvailable`, `fromPrice`, `isPromotionActive`, `showsLastSeats`) | `src/lib/content/rules.ts` | Reutilizar indirectamente vía `serializeProgram` (misma fuente de verdad con `settings.timezone`) |
| Reloj en zona horaria de la agencia | `graphify query "getPublishedProgramJson serializeProgram export.ts"` | Sí (`hoursSince`, `todayIn`) | `src/lib/content/time.ts` | Reutilizar el patrón `now` basado en `hoursSince` sin usar `new Date()` fuera de `time.ts` (002 R16) |
| Parseo y formato MTPE (`MTPE-10038` / `10038`) | `graphify query "searchPrograms programs departures settings catalog.ts"` | Sí (`parseMtpe`, `formatMtpe`) | `src/lib/content/mtpe.ts` | Reutilizar `parseMtpe` en la búsqueda de RF-02 para encontrar códigos con o sin prefijo |
| Formato de meses en el selector de fecha | `graphify query "getPublishedProgramJson serializeProgram export.ts"` | Sí (`formatMonthYear`) | `src/lib/content/format.ts` | Reutilizar para etiquetar las opciones `YYYY-MM` del filtro de mes («Enero 2027») |
| Completitud de bloques del CMS | `graphify query "getPublishedProgramJson serializeProgram export.ts"` | Sí (`completeness`) | `src/lib/content/completeness.ts` | **No reutilizar para RF-04**: evalúa X/9 del editor (acepta borradores y fija bloques 3/8 en `false`); la visibilidad pública depende solo de `state = "publicado"` y `departures.length > 0` tras `serializeProgram` |
| Patrón de carga en lote y plegado sin tildes | `graphify query "searchPrograms programs departures settings catalog.ts"` | Sí (`listPrograms`, `fold` en `searchPrograms`) | `src/lib/content/editor.ts` | Replicar el patrón de consultas paralelas agrupadas por `programId` y la normalización NFD sin acentos en `public-catalog.ts` |
| Invalidación de caché en acciones del CMS | `graphify query "revalidateTag revalidatePath cache"` y `"actions.ts admin mutations"` | No existe caché pública aún; 4 archivos de acciones del CMS | `src/app/admin/{programas,salidas,promociones,catalogos}/actions.ts` | Crear helper único `src/lib/content/cache.ts` (`PUBLIC_CATALOG_TAG`, `invalidatePublicCatalog`) e invocarlo tras escrituras exitosas en esos 4 archivos |
| Modo de caché de Next.js 16 | Inspección de `next.config.ts` | Sí (`cacheComponents: true`, `partialPrefetching: true`) | `next.config.ts` | Usar `"use cache"`, `cacheTag`, `cacheLife`, `updateTag` y `<Suspense>` (sin `export const revalidate` ni `dynamic` incompatibles) |

## 6. Diseño

### Prerrequisitos y decisiones abiertas para el Board
| ID | Qué | Opciones | Recomendación | Dueño | Ola |
|---|---|---|---|---|---|
| P4 | **Motor de búsqueda de RF-02 (sin dependencias npm nuevas)** | **(a)** Snapshot publicado cacheado en servidor (`"use cache"`, ≤ 60 s) con búsqueda multi-término (`AND`) insensible a mayúsculas y tildes (`fold` NFD, como `editor.ts`) + coincidencia por código `MTPE-NNNNN` sobre todo el contenido de RF-02. Cero migraciones, soporta prefijos (`Estam` → `Estambul`) y responde en < 20 ms para 300 programas (RNF-08); supone una desviación acotada respecto a FTS de ADR-001 para el volumen de RNF-03.<br>**(b)** FTS nativo de PostgreSQL con extensión `unaccent` (`spanish_unaccent`, `websearch_to_tsquery`) en migración `0005`, literal a ADR-001; aporta stemming español, pero añade migración SQL, verificación de `CREATE EXTENSION unaccent` en Railway y manejo aparte de prefijos/MTPE. | **Opción (a)**: cero migraciones, prefijos naturales para ciudades/hoteles, latencia < 20 ms en 300 programas y misma interfaz `listPublishedCatalog` para pasar a FTS si el catálogo supera RNF-03. | Board | Antes de Ola 1 |
| P5 | **Filtro de fecha de salida (RF-03) y paginación** | **(a)** Filtro por **mes de salida** (`mes=YYYY-MM`, derivado de salidas disponibles, coherente con Inicio y el calendario del detalle), tramos de duración (`1-7`, `8-14`, `15+` días) y **paginación por URL** (`?pagina=N`, 12 cards por página, SSR puro y compartible).<br>**(b)** Rango libre de fechas (`desde`/`hasta` con dos inputs `date`) y carga incremental («Ver más» en cliente). | **Opción (a)**: más clara para el cliente de bloqueos (salidas por mes), sin estados muertos, URL compartible y menor peso de HTML/JS para RNF-08. | Board | Antes de Ola 1 |

### Contrato de datos y parámetros de URL
Tipos puros compartibles entre cliente y servidor en `src/lib/content/public-catalog-params.ts`:

```ts
export const CATALOG_PAGE_SIZE = 12;

export type CatalogDurationRange = "1-7" | "8-14" | "15+";
export type CatalogSort = "proxima" | "precio_asc" | "precio_desc" | "duracion_asc";

export type CatalogQuery = {
  q: string;
  pais: string | null;
  zona: string | null;
  mes: string | null;        // "YYYY-MM"
  duracion: CatalogDurationRange | null;
  categoria: string | null;
  promocion: string | null;  // "activas" o etiqueta exacta de promoción vigente
  crucero: boolean;
  orden: CatalogSort;
  pagina: number;            // entero >= 1
};

export type CatalogFacetOptions = {
  countries: string[];
  zones: string[];
  months: string[];          // "YYYY-MM" ordenados ascendente
  categories: string[];
  promotions: string[];      // etiquetas de promociones vigentes hoy
  hasCruises: boolean;
};

export type CatalogPageResult = {
  items: ProgramJson[];      // página actual (máximo CATALOG_PAGE_SIZE)
  total: number;             // total tras aplicar q y filtros
  catalogTotal: number;      // total de programas publicados con salidas disponibles (distingue vacío vs sin resultados)
  page: number;              // página efectiva normalizada
  totalPages: number;        // 0 si total === 0; si no, Math.ceil(total / CATALOG_PAGE_SIZE)
  facets: CatalogFacetOptions;
};
```

Parámetros de URL en `/` (todos opcionales; vacíos o por defecto se omiten al construir URLs):
| Parámetro | Ejemplo | Regla de validación en servidor |
|---|---|---|
| `q` | `?q=estambul+crucero` | `trim()`, longitud ≤ 120 caracteres; vacío → `""` |
| `pais` | `?pais=Turqu%C3%ADa` | String no vacío ≤ 80 caracteres; si no coincide con ningún país publicado, devuelve 0 resultados sin error |
| `zona` | `?zona=Medio+Oriente` | String no vacío ≤ 80 caracteres |
| `mes` | `?mes=2027-01` | Regex `/^\d{4}-(0[1-9]|1[0-2])$/`; inválido → `null` |
| `duracion` | `?duracion=8-14` | Lista blanca `1-7 \| 8-14 \| 15+`; inválido → `null` |
| `categoria` | `?categoria=Cl%C3%A1sico` | String no vacío ≤ 80 caracteres |
| `promocion` | `?promocion=activas` o `?promocion=FLASH+SALE` | `"activas"` o etiqueta ≤ 80 caracteres |
| `crucero` | `?crucero=1` | `"1"` o `"true"` → `true`; otro valor → `false` |
| `orden` | `?orden=precio_asc` | Lista blanca `proxima \| precio_asc \| precio_desc \| duracion_asc`; defecto `proxima` |
| `pagina` | `?pagina=2` | Entero positivo; inválido o `< 1` → `1` |

### Módulos
- `src/lib/content/cache.ts` (solo servidor): define `PUBLIC_CATALOG_TAG = "public-catalog"`, `programTag = (code: number) => \`public-program-\${code}\`` y `invalidatePublicCatalog()` que llama a `updateTag(PUBLIC_CATALOG_TAG)` (capturando de forma acotada únicamente la ausencia de contexto Next.js en ejecuciones fuera de servidor, p. ej. Vitest directo, sin silenciar otros errores). Lo invocan tras escrituras exitosas `src/app/admin/{programas,salidas,promociones,catalogos}/actions.ts`.
- `src/lib/content/public-catalog-params.ts` (puro, cliente y servidor, sin BD): `CATALOG_PAGE_SIZE`, tipos de consulta, `parseCatalogParams(raw)` y `buildCatalogHref(query)` (que resetea `pagina` a `1` cuando cambian `q` o los filtros).
- `src/lib/content/public-catalog.ts` (solo servidor):
  - `loadPublishedCatalogSnapshot()`: función con `"use cache"`, `cacheTag(PUBLIC_CATALOG_TAG)` y `cacheLife({ stale: 30, revalidate: 60, expire: 60 })`. Ejecuta consultas agrupadas en paralelo (`Promise.all`) para programas `publicado`, sus taxonomías, salidas `publicado` con promociones, itinerario, hoteles, listas y tours opcionales; serializa cada programa con `serializeProgram(rows, clock)`; descarta los que queden con `departures.length === 0` (RF-04); y precalcula la cadena normalizada `searchText` (sin tildes, minúsculas) concatenando todos los campos de RF-02. (Si el Board elige P4 opción B, esta misma función o `listPublishedCatalog` delega la búsqueda de `q` a PostgreSQL `spanish_unaccent`.)
  - `filterCatalogSnapshot(snapshot, query)` (función pura exportada para tests unitarios y benchmark de 300 × 20 sin BD): aplica `q`, los 7 filtros, ordenación, paginación y cálculo de `facets`.
  - `listPublishedCatalog(rawParams)`: coordina `parseCatalogParams`, `loadPublishedCatalogSnapshot()` y `filterCatalogSnapshot`.
- `src/components/public/site-shell.tsx` (Server Component reutilizable por `/`, `/programas/[codigo]` y `not-found.tsx`): cabecera pública con identidad Megatravel (enlace a `/`) y navegación base, `<main>` y pie de página público con el contacto de RF-15 cuando se reciba por prop `contact` (sin importar `src/db`).
- `src/components/programs/catalog-filters.tsx` (`"use client"`, isla mínima): envuelve el buscador y los 7 filtros dentro de `<form method="get" action="/">` (funciona sin JS), sincroniza cambios con `router.push(buildCatalogHref(...))` vía `useTransition` (indicando estado ocupado sin bloquear la lectura), ofrece chips eliminables por filtro activo, botón «Limpiar filtros» y control desplegable/panel en móvil (360 px).
- `src/app/page.tsx` (Server Component): lee `searchParams` dentro de un límite `<Suspense>` (compatible con `cacheComponents: true`), llama a `listPublishedCatalog` y `getAgencyConfig()` (opcional/defensivo si falla), renderiza `PublicShell`, `CatalogFilters`, anuncio de resultados (`role="status"`), grilla responsive de `ProgramCard`, paginación con `<Link>` y estados vacío / sin resultados / error.

### Refresco de contenido publicado (RNF-07) y rendimiento (RNF-08)
- **Única instancia (ADR-001):** Next.js 16 corre en 1 servicio `next start` en Railway con `cacheComponents: true`.
- **Doble garantía para RNF-07 (≤ 1 min):**
  1. **Cambios desde el CMS (< 1 s):** las Server Actions de programas, salidas, promociones y catálogos invocan `updateTag("public-catalog")` tras confirmar la escritura, invalidando el snapshot de inmediato.
  2. **Cambios externos o temporales (≤ 60 s):** el cron `retire:departures` corre en un servicio Railway separado y los cortes de fecha/promociones ocurren a medianoche en `America/Lima`; `cacheLife({ stale: 30, revalidate: 60, expire: 60 })` garantiza que ninguna copia en caché supere 60 segundos sin revalidarse.
- **Rendimiento (RNF-08):**
  - El HTML inicial entrega solo 12 cards (`CATALOG_PAGE_SIZE`), no 300, protegiendo LCP ≤ 2,5 s en móvil 4G.
  - Las búsquedas y combinaciones de filtros operan sobre el snapshot cacheado (en ~1–2 MB para 300 programas × 20 salidas) sin disparar consultas SQL N+1, con respuesta prevista < 20 ms (margen > 25× sobre el umbral de 500 ms).
  - La única isla cliente (`CatalogFilters`) no incluye `ProgramCard` ni los datos de itinerario/hoteles: solo recibe `query` y `facets` ligeros.

### Permisos
Ruta pública sin sesión (`RF-24`). El cargador filtra obligatoriamente `programs.state = "publicado"` y `departures.state = "publicado"` + `isDepartureAvailable`, y nunca lee `users`, `sessions`, `quota_history`, `state_changes` ni `origin`. Las acciones del CMS conservan intactas sus guardas `requireRole` (`guard.test.ts`).

### Tests
Vitest (sin dependencias nuevas):
- `src/lib/content/cache.test.ts`: `invalidatePublicCatalog()` llama a `updateTag("public-catalog")` y las acciones del CMS la disparan solo tras éxito (mock de `next/cache` o spy en pruebas de acciones).
- `src/lib/content/public-catalog.test.ts`:
  - Unitarios puros de `parseCatalogParams` / `buildCatalogHref` (parámetros válidos, inválidos, XSS, límites, paginación).
  - Integración contra Postgres de test (`TZ=UTC` y `TZ=America/Lima`): RF-04 (borrador, retirado, cupo 0, vencido por anticipación), RF-02 (título, país, ciudad, itinerario, hotel, incluye, notas, tour opcional, código MTPE, tildes/mayúsculas, multi-término), RF-03 (cada filtro y combinaciones), facetas sin valores muertos, ordenación y paginación.
  - Prueba de rendimiento sintética con 300 programas × 20 salidas verificando tiempo de búsqueda y filtrado ≤ 500 ms.
- `src/components/public/site-shell.test.tsx` y `src/components/programs/catalog-filters.test.tsx`: renderizado, formulario `method="get"`, chips de filtros activos, limpieza y accesibilidad.
- `src/app/page.test.tsx`: sustituye el test provisional de 001 por cobertura de grilla con `ProgramCard`, paginación, catálogo vacío, sin resultados con «Limpiar filtros» y estado de error.
- Cada tarea deja `npm run check` en verde y T9 verifica además `npm run build`.

### Mapa de código
`src/db/schema/*` → `src/lib/content/{export, rules, time, mtpe, cache, public-catalog-params, public-catalog}.ts` → `src/components/public/site-shell.tsx` y `src/components/programs/{program-card, catalog-filters}.tsx` → `src/app/page.tsx`.
T7 y T8 actualizan `docs/arquitectura/mapa-de-codigo.md` con `src/components/public/` (marco público compartido) y los módulos de catálogo público en `src/lib/content/`.

## 7. Complejidad justificada
| Excepción | Motivo | Alternativa descartada | ADR |
|---|---|---|---|
| Isla cliente `CatalogFilters` sobre `<form method="get">` | Mejorar la fluidez al aplicar/quitar filtros y chips en RF-03, abrir el panel móvil accesible y mantener URL sincronizada sin recargar toda la página | Recarga completa por cada cambio de `<select>` o convertir toda la página `/` a `"use client"` (perjudica LCP de RNF-08) | No requiere ADR (patrón App Router, ADR-001) |
| Snapshot publicado cacheado con `fold()` en servidor (si Board aprueba P4 opción A) | Evita migración SQL y dependencia de `CREATE EXTENSION unaccent`, soporta búsqueda por prefijo y responde < 20 ms en el volumen de RNF-03 (≤ 300 programas) con 1 sola instancia | Motor externo (Meilisearch/Algolia: viola RNF-02 y art. 7) o consultas SQL N+1 | Decisión P4 del Board (documenta ajuste menor a ADR-001 para ≤ 300 programas) |
| Componente `PublicShell` en `src/components/public/` | Evita duplicar cabecera y pie públicos en 3 consumidores reales (`/`, `/programas/[codigo]` y `not-found.tsx`, regla de tres art. 2) sin contaminar `src/app/layout.tsx` (que envuelve `/admin`) | Mover `src/app/page.tsx` a un route group `(public)` o repetir cabecera/pie en cada ruta | No requiere ADR |

## 8. Contrato HTTP / URL (sin endpoint JSON nuevo)
No hace falta crear `docs/specs/003-web-listado-programas/api.md` ni un endpoint REST `GET /api/programas`: la página `/` consulta `listPublishedCatalog` directamente en servidor a partir de sus `searchParams` (§6), manteniendo SSR puro, URL compartible y cero capa HTTP redundante (constitución arts. 1 y 4). El contrato de datos público sigue siendo `ProgramJson` (`docs/specs/002-modelo-contenido/api.md`).

## 9. UX
La tarea T5 añade la sección «Parte 2» a `docs/specs/003-web-listado-programas/ux.md` (sin reescribir la Parte 1 aprobada) cubriendo:
- Composición de la portada pública: cabecera (identidad Megatravel y navegación base), hueco limpio reservado para banners de 005, buscador principal, barra/panel de los 7 filtros combinables de RF-03, selector de ordenación, barra de chips activos con «Limpiar filtros», recuento anunciado (`role="status"`), grilla responsive de `ProgramCard` (1 col en 360 px, 2 en 768 px, 3–4 en 1280 px), paginación y pie de página público con contacto RF-15.
- Estados: catálogo vacío (sin programas publicados), sin resultados para los filtros actuales (con «Limpiar filtros»), estado de carga/transición (`<Suspense>` y `useTransition`) y error recuperable.
- Interacción con teclado (incluyendo apertura/cierre con Escape del panel de filtros en 360 px, chips eliminables y paginación), objetivos táctiles ≥ 44 × 44 px, contraste AA con tokens `--color-web-*` y microcopy exacto en español (sin «Agotado» ni «programado»).

## 10. Tareas
Perfil M: ≤ 8 ficheros y ≤ 400 líneas de diff por tarea. El Arquitecto revisa UX/UI y Frontend; el Auditor revisa T6 y T7 (invalidación en acciones del CMS y validación de `searchParams` / aislamiento de borradores). Tamaño: S ≤ 150 líneas, M ≤ 400. Numeración a continuación de T1–T4 de la Parte 1.

| ID | Tarea | Dueño | Tipo | Criterios | Archivos previstos | Verificación | Ola | Tamaño | Sensible |
|---|---|---|---|---|---|---|---|---|---|
| T5 | `ux.md` de 003 Parte 2: portada, buscador, filtros combinables, chips, paginación, cabecera/pie y estados | UX/UI | ux | R9–R14, R17 (diseño y textos) | `docs/specs/003-web-listado-programas/ux.md` | Revisión del Arquitecto; grep de R18 | 1 | M | No |
| T6 | Helper de caché `cache.ts` e invalidación `updateTag("public-catalog")` en acciones del CMS | Backend | tarea | R15 | `src/lib/content/cache.ts`, `src/lib/content/cache.test.ts`, `src/app/admin/programas/actions.ts`, `src/app/admin/salidas/actions.ts`, `src/app/admin/promociones/actions.ts`, `src/app/admin/catalogos/actions.ts` | `npm run check`; `guard.test.ts` en verde; tests de invalidación | 1 | S | Sí (acciones CMS) |
| T7 | Cargador `public-catalog.ts`, parseo de URL `public-catalog-params.ts`, caché `"use cache"` y tests (incl. 300 × 20) | Backend | tarea | R9–R13, R15, R16, R18 | `src/lib/content/public-catalog.ts`, `src/lib/content/public-catalog-params.ts`, `src/lib/content/public-catalog.test.ts`, `docs/arquitectura/mapa-de-codigo.md` | `npm test` con `TZ=UTC` y `TZ=America/Lima`; benchmark 300 × 20 ≤ 500 ms; `npm run check` | 1 | M | Sí (filtros públicos y aislamiento de borradores) |
| T8 | Marco público `PublicShell` e isla `CatalogFilters` (buscador, 7 filtros, chips, orden y paginación) | Frontend | tarea | R10–R13, R17, R18 | `src/components/public/site-shell.tsx`, `src/components/public/site-shell.test.tsx`, `src/components/programs/catalog-filters.tsx`, `src/components/programs/catalog-filters.test.tsx`, `docs/arquitectura/mapa-de-codigo.md` | `npm run check`; teclado, 360/768/1280 px, `<form method="get">` | 2 | M | No |
| T9 | Página pública `/` (`src/app/page.tsx`) con `<Suspense>`, grilla `ProgramCard`, estados vacío/sin resultados/error y tests | Frontend | tarea | R9–R18 | `src/app/page.tsx`, `src/app/page.test.tsx` | `npm run check` y `npm run build` (`cacheComponents: true`); revisión del Arquitecto y QA | 3 | M | No |

**Orden (coordinado con 004 Parte 2):**
1. **Ola 1 (en paralelo, sin archivos compartidos con 004 T6–T7):** T5, T6 y T7 (tras aprobación del Board de P4 y P5).
2. **Ola 2 (en paralelo con 004 T8):** T8 (necesita T5, T7 y `004 T6` para unificar cabecera/pie).
3. **Ola 3 (en paralelo con 004 T9):** T9 (necesita T5, T7, T8, 004 T7 `next/link` en `ProgramCard` y 004 T8 `getAgencyConfig` para el contacto del pie).

**Gotchas:**
- `next.config.ts` tiene `cacheComponents: true`: leer `searchParams` en `src/app/page.tsx` sin envolverlo en `<Suspense>` rompe `npm run build`. No usar `export const dynamic` ni `export const revalidate` (incompatibles con `cacheComponents: true`).
- `updateTag` solo se ejecuta dentro de Server Actions en runtime de Next.js; en Vitest al invocar acciones directamente sin request store, `cache.ts` debe manejar la ausencia de contexto o permitir verificación limpia sin romper la suite de 636 tests existente.
- No incluir `src/lib/content/public-catalog.ts` desde `catalog-filters.tsx` (`"use client"`): el cliente solo importa `public-catalog-params.ts` (puro, sin BD).
- Al generar las consultas en lote para 300 programas, usar `inArray(table.programId, publishedIds)` cuando `publishedIds.length > 0` (si está vacío, devolver `[]` directamente sin lanzar `IN ()` en SQL).
- No repetir la lógica de disponibilidad a mano en SQL ni en filtros: delegar siempre en `serializeProgram` (`isDepartureAvailable`, `fromPrice`, `isPromotionActive`) para garantizar la zona horaria única `settings.timezone` (RNF-14).

## Fuentes (consultadas el 2026-12-05)
- Requisitos del proyecto: `docs/producto/requisitos.md` (RF-01 a RF-04, RF-20 a RF-22, RF-52, RF-53, RNF-03, RNF-04, RNF-07, RNF-08, RNF-10 a RNF-14) y `docs/producto/brief.md`.
- Decisiones y arquitectura: `docs/arquitectura/adr/ADR-001-stack.md`, `docs/arquitectura/constitucion.md`, `docs/arquitectura/mapa-de-codigo.md`, `docs/roadmap.md` y `docs/estado.md`.
- Capturas del prototipo: `docs/diseno/cms/capturas/01-inicio-salidas-tabla.png`, `docs/diseno/cms/capturas/17-vista-previa-card-catalogo.png` y `docs/diseno/web/detalle-programa.png`.
- Código base vigente @ `28be6f8`: `next.config.ts`, `src/lib/content/{export,rules,time,mtpe,format,editor,completeness}.ts`, `src/components/programs/program-card.tsx`, `src/app/page.tsx` y `src/app/admin/{programas,salidas,promociones,catalogos}/actions.ts`.
- Next.js 16 App Router, «Cache Components» (`cacheComponents`, `"use cache"`, `cacheTag`, `cacheLife`): https://nextjs.org/docs/app/getting-started/cache-components (consultado el 2026-12-05).
- Next.js 16 API Reference, «`updateTag`» y «`revalidateTag`»: https://nextjs.org/docs/app/api-reference/functions/updateTag y https://nextjs.org/docs/app/api-reference/functions/revalidateTag (consultado el 2026-12-05).
- PostgreSQL Documentation, «Full Text Search» y «`unaccent`»: https://www.postgresql.org/docs/current/textsearch.html y https://www.postgresql.org/docs/current/unaccent.html (consultado el 2026-12-05).
- W3C, «Web Content Accessibility Guidelines (WCAG) 2.1»: https://www.w3.org/TR/WCAG21/ (consultado el 2026-12-05).
