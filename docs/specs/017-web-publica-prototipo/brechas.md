# Spec 017 · Análisis de brechas: web pública (portada + ficha) frente al prototipo

> Anexo de la spec 017. Las preguntas del §7 y el reparto del §6 quedan resueltos por `spec.md` §7 y el plan; donde este informe difiera, mandan la spec y el plan.

- Repo: `megatravel-web-final` @ `8af6740` (rama `feat/017-web-publica-prototipo`). Prototipo: `prototipos-mega-web` @ `7ab149e`.
- Abreviaturas: **P-home** = `operaciones-next/components/home/`, **P-cat** = `operaciones-next/components/home/catalog.ts`, **P-css** = `operaciones-next/app/home.css`, **L** = `prototipo landing/src/` (la ficha), **DM** = `operaciones-next/app/programas/[slug]/detail-model.ts`. **C** = `src/` del repo actual.
- **Origen de la ficha.** `operaciones-next` no tiene ficha propia: `app/programas/[slug]/page.tsx:1-4` importa `@landing/App` y sus CSS (`styles.css`, `responsive.css`), y `detail-client.tsx:20-23` lo monta como `<ProgramLanding embedded />` dentro de `PublicSiteFrame detail` (cabecera y pie de la portada). `DM` adapta los datos del CMS a `DetailData`. Por eso la ficha que vale es la de **L en modo `embedded`**: sin `SiteHeader` ni `SiteFooter` de L, así que los diálogos Buscar y Menú (solo se abren desde `SiteHeader`) no se pueden abrir y quedan fuera.
- Contrato de datos actual: `ProgramJson` (`C/lib/content/export.ts:20-72`), `CatalogQuery` y `CatalogFacetOptions` (`C/lib/content/public-catalog-params.ts:283-323`) y `PublishedProgramDetail` (`C/lib/content/public-detail.ts:25-33`), con `getProgramMedia` (hero, galería, visual, itinerario, pasajeros).

---

## 1. Portada (`/`)

### 1.1 Orden de secciones
Coincide: franja superior y cabecera → intro (antetítulo, H1, 5 beneficios, carrusel hero) → buscador → catálogo (encabezado y contador, pestañas de promoción, panel de filtros, banners, barra de resultados, rejilla con rompetráfico, paginación y nota legal) → Mega Blog → «Estamos cerca de tu agencia» → pie → WhatsApp flotante → popup. Prototipo: `P-home/home.tsx:176-237` y `chrome.tsx:305-311`. Actual: `C/app/page.tsx:75-129` y `C/components/public/site-shell.tsx:31-82`. **No hay que reordenar nada.**

### 1.2 Diferencias visibles

| # | Elemento | Prototipo | Actual | Dato necesario · ¿existe tras la 015? |
|---|---|---|---|---|
| H1 | **Fila Origen/Destino** de la tarjeta | `home.tsx:55-58`: avión «Origen: `next.origin` o "Por confirmar"» y pin «Destino: `program.destination`» (se oculta si no hay destino) | `program-card.tsx:245-251`: **«Desde Lima» fijo** (`:247`) y destino = `cities[0] ?? countries[0]` (`:218`) | `ProgramJson.origin` ✅ y `ProgramJson.destination` ✅ (en el programa, no en la salida) |
| H2 | **Condición de precio** | `home.tsx:23,66`: `best.priceCondition` de la salida más barata, o «Por persona en habitación doble» si falta | `program-card.tsx:290`: texto fijo | `departures[].priceCondition` ✅ (NOT NULL, con ese mismo valor por defecto, `db/schema/catalog.ts:102`) |
| H3 | Etiqueta de fecha | `home.tsx:59`: «Próxima salida», en caja de fondo `#edf3ff` (`P-css:146`) | `program-card.tsx:258`: «Salida:», entre filetes | — |
| H4 | «Consulta disponibilidad con un asesor» | `home.tsx:60`: «con un asesor» es un **enlace** a WhatsApp | `program-card.tsx:264-266`: texto sin enlace | `agency.contact.whatsapp` ✅ en `page.tsx:57`, pero **no llega a la tarjeta**: falta una prop |
| H5 | Precio | `home.tsx:64-65`: «Desde» + precio + anterior tachado en la misma línea | `program-card.tsx:276-283`: «Antes» apilado | `pricePrevious` ✅ |
| H6 | Botón Reservar | `home.tsx:69-70`: «Reservar»; **sin `bookingUrl` va a `detalle#salidas`** | `program-card.tsx:299-308`: «Reservar en Meganet» con icono; sin URL se muestra desactivado | `bookingUrl` ✅ |
| H7 | «Ver descriptivo» | `home.tsx:73-74`: sin `descriptionUrl` enlaza a `detalle#descriptivo` | `program-card.tsx:313`: sin URL se oculta | `descriptionUrl` ✅ |
| H8 | Insignia de la tarjeta | `home.tsx:25-27,40`: chip amarillo `#ffdb54` arriba a la izquierda (`P-css:117`) con la **promoción de tarjeta** (`cardPromotionIds` que además está en alguna salida) o la etiqueta «Nuevo» | `program-card.tsx:159-168,361`: cinta diagonal roja `#b61022` con «NUEVO» o Flash Sale. **No usa `cardPromotions`** | `ProgramJson.cardPromotions` ✅, que ninguna pantalla pública usa todavía |
| H9 | Tarjeta destacada | `home.tsx:24,28`: id de programa fijo (`prog-20193`) con degradado naranja y botones amarillo y crema (`P-css:161-178`) | Estilo `flash_sale` de la promoción (`program-card.tsx:214,323-325`) | ✅ (se mantiene la regla actual, ver §5) |
| H10 | «Últimos cupos» | El prototipo **no lo muestra** en la tarjeta | `program-card.tsx:185-198`: bloque «¡Últimas plazas!» | `departures[].lastSeats` ✅. Hay que cambiar el texto a «Últimos cupos» |
| H11 | **Filtros** (orden y grupos) | `P-cat:8-18`, `home.tsx:96-106`: Fecha (desde/hasta), Zona, Destino, **Origen**, Mes, **Programa**, Aerolínea, Categoría (del programa), Naviera y Promoción (abierta por defecto). Origen y Programa: `P-cat:107,109`; filtrado: `P-cat:126-132` | `catalog-filters.tsx:81-93`: Fecha, Zona, Destino (destino **y ciudades**, con buscador), **País**, Mes, **Duración**, Categoría (**de hotel**), Aerolínea, Naviera y Promoción. **Faltan Origen y Programa** | **❌ Falta añadirlos**: parámetros `origen` y `programa` en `CATALOG_LISTS`, `CatalogQuery` y `VALID` (`public-catalog-params.ts:278-308,358-362`); facetas `origins: string[]` y `programs: {value: code, label: title}[]` (`:310-323`); el filtro en `matchesFilters` (`public-catalog.ts:324-342`) y el cálculo en `facetsOf` (`:366-394`). Los datos (`origin`, `code` y `title`) ✅ |
| H12 | Paginación | `home.tsx:110-121`: números con «…» y flechas | `catalog-filters.tsx:183-187`: «Página anterior · Página X de Y · Página siguiente» | ✅ (`page` y `totalPages`) |
| H13 | Pestañas de promoción | `home.tsx:195`: la primera dice «Todas las salidas» | `catalog-filters.tsx:222`: «Todos los programas» | — |
| H14 | Contador del catálogo | `home.tsx:192`: icono de avión | `catalog-filters.tsx:217-219`: punto verde, oculto en móvil | — |
| H15 | Texto del encabezado | `home.tsx:191`: «Una salida, una oportunidad. Encuentra la ideal…» | `home-copy.ts:30`: «Un programa, una oportunidad. Encuentra el ideal…» | — |
| H16 | Banners del final del catálogo | `home.tsx:205-208`: se ven siempre, en pareja 1,4fr / 1fr | `catalog-filters.tsx:249`: solo sin filtros activos (chips) y con resultados; pareja 900fr / 640fr (`promo-banner-strip.tsx:20`) | ✅ banners |
| H17 | Rompetráfico | `home.tsx:224`: tras la 6.ª tarjeta y **solo si la página tiene más de 6** | `page.tsx:118`: tras `min(6, n)`, aunque haya 6 o menos | ✅ |
| H18 | Sin resultados | `home.tsx:226-227`: icono de lupa, «No encontramos programas», «Prueba otro destino, ajusta las fechas o limpia los filtros.» y botón «Limpiar filtros» | `page.tsx:103-109`: carácter «⌕» y otros textos | — |
| H19 | Nota legal | `home.tsx:229`: siempre | `catalog-filters.tsx:188`: solo si hay resultados | — |
| H20 | Filtros en móvil | `home.tsx:199-203`, `P-css:298-302`: panel en línea con botón «X» | Hoja inferior `<dialog>` (`catalog-filters.tsx:234-243`) | — (se mantiene la actual; P3) |
| H21 | Beneficios en móvil | `P-css:287,313`: rejilla estática de 3 y 2 columnas | `hero-benefits.tsx:41-58,71`: fila con desplazamiento automático y Pausa | — (P3) |
| H22 | Proporción del hero | `P-css:43`: 16/3 | `home-hero-banner.tsx:72`: proporción natural del arte | — (P3) |

### 1.3 Tonos (portada)
- **Reservar**: el prototipo usa fondo `#ff7420` con **texto oscuro `#291400`** (`P-css:61`). La versión actual pone texto blanco, la desviación AA D4(a) de la 013 (`program-card.tsx:295`).
- Acento de filtros (casillas, contador, insignia): prototipo azul `#0049fc` (`P-css:92,95`); actual azul marino `#063b80` (`catalog-filters.tsx:24,135`).
- Antetítulo `#566b84` (`P-css:31`) frente a `--color-home-eyebrow: #6f8198`. Texto atenuado `#526479` (`P-css:6`) frente a `#52677f`.
- Insignia amarilla `#ffdb54` con texto `#3a2203` (`P-css:117`) frente a cinta roja `#b61022` con texto `#ffd43b`. Chip de duración en lista `#edf3ff` con texto `#0042cd` (`P-css:186`).
- Tarjeta destacada: «Ver salidas» en `#fff4e7` con texto `#822708` (`P-css:175`). En el Flash Sale actual va en azul marino (`program-card.tsx:309-311`).

### 1.4 Adaptación al ancho
- Columnas de la rejilla: prototipo 3 → 2 (≤960 px) → 1 (≤530 px) (`P-css:110,260,319`); actual 3 (>1100) → 2 (481-1100) → 1 (`page.tsx:25`). Diferencia menor.
- En móvil el prototipo **reduce la letra** de la tarjeta entre 760 y 480 px, hasta 6,5 px en los metadatos (`P-css:267-275`). **No copiarlo**: incumple la legibilidad de RNF y la actual ya está bien.
- Vista de lista: equivalente.

---

## 2. Ficha del programa (`/programas/[codigo]`)

Marco: el prototipo usa la **misma cabecera y pie que la portada** (`chrome.tsx:57-79`, con el modo `detail`: salto «Saltar al programa», enlace a `/#catalogo` y sin «Estamos cerca»). La ficha actual usa el **`PublicShell` antiguo `default`** (`site-shell.tsx:84-108`, tokens `web-*`) y ninguna sección carga `font-home` (`program-detail.tsx:71`). **Brecha estructural**: hace falta una variante `detail` de `PublicShell` sin el contenedor `homeWidth`, porque las secciones de la ficha ocupan todo el ancho con fondos alternos.

### 2.1 Inventario en orden (prototipo → actual)

| # | Sección | Prototipo (L) | Interacciones | Equivalente actual | Datos: necesarios / disponibles |
|---|---|---|---|---|---|
| D1 | Migas | `Presentation.tsx:30-44`: Inicio › Bloqueos › Zona › Título; en móvil «‹ Bloqueos / Zona» | — | `app/programas/[codigo]/page.tsx:40-49` (Inicio › zona › título + «Volver al catálogo») | `zones[0]` ✅ |
| D2 | Encabezado y CTA | `Presentation.tsx:180-189`: antetítulo con las zonas unidas por « · » + código MTPE, H1, «Reservar Ahora» (naranja) y «Contactar Asesor» (azul, **abre el ContactDialog**). Se ocultan en ≤760 px (`responsive.css:66`) | Botón → diálogo | `program-detail.tsx:72-87`: «Reservar ahora» y «Contactar asesor», que **va directo a WhatsApp** | `zones` ✅, `bookingUrl` ✅, contacto ✅ |
| D3 | **Galería y modal** | `Presentation.tsx:46-83`: foto principal clicable, contador «1 / N», botón Reproducir (móvil) y hasta 6 miniaturas (la 3.ª reproduce; la 6.ª muestra «+N fotos»). Sin fotos: «Galería en preparación». Modal en `ProgramDialogs.tsx:57-125` | Modal: flechas, **← →**, **deslizar** (puntero ≥45 px), **pase automático de 2,8 s** con Pausa/Reproducir, pie «i / N · etiqueta», Escape y clic fuera cierran (`common.tsx:39-98`), el foco vuelve al disparador | `program-detail.tsx:89-94`: hero + rejilla estática, **sin modal** | `media.heroImage` y `media.gallery` ✅ (`program-media.ts`); etiqueta = `alt` ✅ |
| D4 | **Países con banderas** y ciudades | `Presentation.tsx:85-99`: lista de países con bandera (svg o emoji) y «Ciudades: a - b» | — | `program-detail.tsx:133-136`: solo texto | **❌ Falta en el contrato**: `countries` es `string[]` (`export.ts:29`). En BD existen `countries.iso2` y `flag_key` (carpeta `paises_banderas`), pero no se exponen |
| D5 | Herramientas | `Presentation.tsx:101-119`: Word, PDF, Contenido para redes, Imprimir, Copiar enlace (aviso), Compartir (`navigator.share`, con copiar → LinkDialog como respaldo, `App.tsx:120-139`) | Aviso emergente (`App.tsx:197`); diálogos Social y Link | `ProgramActionBar` (`action-bar.tsx`): Imprimir, Copiar y panel Compartir; Word, PDF y Redes ocultos hasta la 006 | Word y PDF necesitan `docx` y `jspdf` → **006 y ADR** (§3). Redes = descarga de 4 fotos de la galería (`ProgramDialogs.tsx:140-154`) |
| D6 | Estadísticas | `Presentation.tsx:196-200`: días, noches, países y ciudades, con icono | — | `program-detail.tsx:96-102`, sin iconos | ✅ |
| D7 | Panel de precio | `Presentation.tsx:201-205`: «Desde USD X / Por persona en habitación doble» (sin precio anterior) | — | `program-detail.tsx:103-114` (con precio anterior tachado) | `fromPrice` ✅ y `pricePrevious` ✅ |
| D8 | **Vuelo con logo de la aerolínea** | `Presentation.tsx:206-213`: icono de avión, título (`flightLabel`, o el nombre de la aerolínea), descripción (`airRoute`) y **logo** (`DM:105,165`, solo la primera aerolínea) | — | `program-detail.tsx:65,115-117`: líneas de texto con los nombres de aerolínea | `flightLabel` y `airRoute` ✅; **❌ falta el logo**: `airlines` es `string[]` (`export.ts:30`). En BD existen `airlines.logo_key`, `logo_bg`, `iata` y `color` |
| D9 | Resumen de fechas | `Presentation.tsx:121-166`: acordeón «N fechas de salida» (**cerrado en ≤760 px**), meses con chips de día (en naranja si hay últimos cupos). Un chip **elige la salida, cambia el mes del calendario y lleva el foco a su fila** (`App.tsx:96-99`). Enlace «Ver salidas con precios» | `aria-expanded`, `matchMedia` | `program-detail.tsx:118-130`: lista estática no interactiva | `departures[].date` y `lastSeats` ✅ |
| D10 | **Navegación fija** | `App.tsx:31-67`: barra pegajosa con título y MTPE, anclas (Salidas, Incluye, Itinerario, Tarifas, Opcionales, Experiencias y Relacionados, solo las que tienen contenido, `detailData.tsx:327-338`), **seguimiento del scroll** (`aria-current="location"`, umbral de 145 px) y botón «Reservar». Se oculta en ≤760 px | Scroll pasivo + rAF | **No existe** | Secciones visibles según los datos ✅ |
| D11 | **Salidas y calendario** | `Departures.tsx:244-338` (calendario) y `:340-428` (lista) | Calendario: anterior y siguiente **solo entre meses con salidas**, `<select>` con los 12 meses del año (sin salidas: desactivados con «—») y grupo «Otros años»; días con salida como botones `aria-pressed`; leyenda Disponible / Últimos cupos. Lista: **solo el mes elegido**, con el conmutador «Ver las N salidas de AAAA» / «Ver solo las salidas de mes» (`aria-expanded`). La fila elegida se resalta (`#f0f5ff` + filete azul) | `departures-calendar.tsx:77-210`: anterior y siguiente pasan **por cualquier mes**, sin `<select>`; elegir un día **filtra la lista a esa fecha**; por defecto muestra todas las salidas | ✅ fecha, regreso y precio |
| D11a | Fila de salida | `Departures.tsx:340-375`: «Lun 14 ene. 2027», «Regreso: …», «**N cupos disponibles**», «Desde USD X» (sin precio anterior), insignias «Disponible» (verde) o «Últimos cupos» (naranja con icono) + promoción (icono `Tag`), «Reservar» y «Cotizar ahora» (WhatsApp con la fecha, `site.ts:29-42`) | — | `departures-calendar.tsx:25-75`: «Disponibilidad: N», «Últimas plazas», precio anterior tachado | `quota` (disponibles; null si es privado) ✅, `lastSeats` ✅, `promotion` ✅. **Garantizadas ❌** (no están en el contrato, ver Q5) |
| D11b | Encabezado de Salidas | `Departures.tsx:388-392`: antetítulo «Salidas 2027 · N fechas», título, descripción = `priceCondition` de la primera salida visible | — | `departures-calendar.tsx:95,134`: texto de condición fijo | `priceCondition` ✅ |
| D12 | Incluye / No incluye + **reel** | `ProgramSections.tsx:11-66`: listas con iconos ✓ y ✗; «Ver descriptivo original» (`descriptionUrl`); tarjeta estilo Instagram (avatar MT, «Ver publicación», portada de vídeo, imagen o red social con botón de play, acciones decorativas Me gusta y Guardar, pie de foto) | Enlaces externos; botones `aria-pressed` decorativos | `program-detail-sections.tsx:53-56,74-85` (listas + `VisualResource` con embed o imagen) | `includes` y `excludes` ✅, `reel {url, caption}` ✅, `embedUrl` ✅, `media.visualImage` ✅. La portada de un reel social usa `gallery[0]` (`DM:131`) ✅. No hay vídeo subido para `visual` (`getProgramMedia` filtra `kind = image`) |
| D12b | Requisitos | **No existe en el prototipo** | — | `program-detail-sections.tsx:53-55` («Requisitos del viaje») | `requirements` ✅ (se mantiene, §5) |
| D13 | **Itinerario y modal** | Vista previa: `ProgramSections.tsx:68-128`, línea de tiempo numerada de **los 3 primeros días**, «N días más» y botón «Ver itinerario completo». Carrusel de fotos con anterior/siguiente, puntos, etiqueta «Foto: x» y pie con `aria-live`. Modal: `ProgramDialogs.tsx:10-35`, cronología completa + pie («El orden de las visitas puede variar…», «Descargar PDF» y «Cotizar ahora») | Modal; carrusel | `program-detail-sections.tsx:86-99`: itinerario completo en línea y fotos apiladas | `itinerary` ✅, `media.itineraryPhotos` (con pie) ✅. La línea «alojamiento» (`timeline-stay`) **no tiene dato** (solo existe en los datos de ejemplo del prototipo) → se omite. «Descargar PDF» → 006 |
| D14 | Hoteles | `ProgramSections.tsx:156-183`: tabla en escritorio y **lista en móvil** (`responsive.css`), categoría en chip «estrellas», `hotelNotes` debajo | — | `program-detail-sections.tsx:100-113`: tabla adaptable; notas fusionadas en un solo «Ten en cuenta» (`:61,110-112`) | `hotels` y `hotelNotes` ✅ |
| D15 | Tarifas | `ProgramSections.tsx:130-154,184-188`: tabla + `rateNotes`. Truco «Niño (2 a 11 años)» (`:146`) | — | Tabla «Tarifas» | `rates` y `rateNotes` ✅ |
| D16 | **Suplementos y modal** | `ProgramSections.tsx:189-195`: **solo 2 filas** + «Ver suplementos completos». Modal en `ProgramDialogs.tsx:37-55`: tabla completa, «Ten en cuenta», «Los importes se reconfirman…» y botón «Entendido» | Modal | Tabla completa en línea | `supplements` y `supplementNotes` ✅ |
| D17 | Tours opcionales | `ProgramSections.tsx:210-243`: **carrusel** con flechas y puntos (`Carousel.tsx`); tarjeta con imagen, etiqueta de ciudad, antetítulo, título, descripción recortada y «USD X por persona» | Desplazamiento con snap, flechas, puntos | `program-detail-sections.tsx:114-122`: rejilla sin imagen | `name`, `body` y `amount` ✅; **❌ falta ciudad e imagen**: `tour_catalog.city` y `media_asset_id` existen en BD, pero `optionalTours` no los expone (`export.ts:66`); los tours propios (`optional_tours`) no tienen esas columnas |
| D18 | Experiencias de pasajeros | `ProgramSections.tsx:247-303`: pista con **desplazamiento automático** (IntersectionObserver; se para con hover o foco y con movimiento reducido), botón Pausar/Reanudar; el clic abre el **GalleryDialog** | Modal | `program-detail-sections.tsx:123-129`: rejilla estática | `passengerPhotos` (con pie) ✅ |
| D19 | **Relacionados y modal** | `ProgramSections.tsx:315-356`: carrusel de tarjetas (imagen, duración, país, código, título, ruta, «Desde USD X» y «Ver detalles» que abre el **RelatedDialog**, `ProgramDialogs.tsx:156-169`: imagen, ruta, precio, «Ver programa y salidas» (`/programas/x#salidas`) y «Cotizar programa»). Subtítulo `relatedSubtitle`. Hasta **8**; manuales, o automáticos por **cualquier zona compartida** (`DM:91-93,178`) | Carrusel; modal | `program-detail-sections.tsx:130-133`: `ProgramCard` `default` (aspecto antiguo); hasta **4**; automáticos por **la primera zona** (`public-detail.ts:35,127-132`) | `relatedPrograms` (`ProgramJson` + imagen) ✅; `relatedSubtitle` ✅ |
| D20 | Condiciones y aviso legal | `ProgramSections.tsx:358-372`: «Condiciones del programa» + botón «Ver términos y condiciones generales» (**URL fija** `site.ts:25-27`) + aviso de precios con icono | Enlace externo | `program-detail-sections.tsx:134-139` (`conditionsUrl` sale de `downloads`, que llega vacío) | `conditions` y `legalNotice` ✅; **❌ no hay fuente para la URL de términos generales** (§7) |
| D21 | Contacto comercial | **No es una sección**: se resuelve con el **ContactDialog** (`ProgramDialogs.tsx:127-138`: WhatsApp, Llamar y correo) y el pie | Modal | `program-detail-sections.tsx:140-145`: sección al final | `agency.contact` {whatsapp, email, phone} ✅ |
| D22 | **Barra móvil** | `App.tsx:192-196`, `responsive.css:99-104`: fija abajo en ≤760 px, con «Desde USD X», «Cotizar» (WhatsApp) y «Reservar»; añade relleno inferior a la página (`P-css:266`) y respeta el área segura | — | **No existe** | `fromPrice` y `bookingUrl` ✅, WhatsApp ✅ |
| D23 | Ancla al cargar | `App.tsx:85-88`: hace scroll a `#hash` (p. ej. `#salidas` desde la tarjeta) | — | `detail-focus.tsx` (enfoca el H1 o el ancla) | — |
| D24 | Impresión | `styles.css:532-545`: oculta el marco, la navegación, la barra móvil y el reel | — | Clases `print:` dispersas | — |

### 2.2 Teclado y accesibilidad que trae el prototipo
- Diálogos con `<dialog>.showModal()`, `aria-labelledby`, Escape (`onCancel`), clic en el fondo solo si el gesto empezó fuera, foco inicial en el botón Cerrar o en `[data-initial-focus]` y foco devuelto al disparador (`common.tsx:39-98`).
- Galería con ← y →. `aria-live` en la galería y en el pie del itinerario.
- Calendario con `aria-pressed` y opciones desactivadas con su `aria-label`.
- Carruseles con flechas desactivadas en los extremos, puntos `aria-current` y pista `tabIndex=0`.
- `prefers-reduced-motion` desactiva el pase automático y el scroll suave.
- Cuidado: los botones de punto miden 16 × 32 px en móvil (`responsive.css`), por debajo del mínimo de 44 px de la 013 R9. Hay que ampliarlos.

---

## 3. Tokens, fuentes, iconos y dependencias

| Aspecto | Prototipo (ficha L / portada P-css) | Actual `globals.css` | Brecha |
|---|---|---|---|
| Azul, azul marino, naranja, acento | `--blue #0049fc`, `--navy #063b80`, `--orange #ff7420`, `--orange-mark #ed7424` (`styles.css:15-18`) | `--color-home-blue`, `-navy`, `-orange`, `-accent` ✅ | — |
| Tinta | `--ink #152d49`, `--ink-strong #051d2e` | `home-ink-body`, `home-ink` ✅ | — |
| Grises | `--secondary #475569`, `--muted #64748b`, `--eyebrow #6f8198` | `mt-secondary`, `home-catalog-muted`, `home-eyebrow` ✅ (sin alias `home-*` para `#475569`) | Alias opcional |
| Líneas y fondos | `--line #e0e7ef`, `--line-strong #d4dfec`, `--tint #edf3fa`, `--alt #f6f8fb` | `home-border`, `home-outline-border`, `home-outline-hover`, `home-bg` ✅ | — |
| **Estados de salida** | `--green-bg #e8f6ee`, verde `#146c3c` sobre `#b9e8cc` (Disponible); `--few-bg rgba(255,84,32,.21)`, `--few-line #e30a17`, `--few #7f5200` (Últimos cupos); fila elegida `#f0f5ff`; promoción = tint + navy (`styles.css:29-34,272,292-295`) | **No existen** (`home-last-seats-*` es otro rojo) | **Añadir tokens** |
| Foto de fondo | `#6b4a3a` (`.hero-media`), `#e8efff`, `#e4edff` (pie) | — | Añadir solo los que se usen |
| Hover del azul | `#003bd0` (L) / `#003cca` (P-css:60) | `home-blue-hover #0039c7` | P3 |
| Radios | 4, 5, 7, 8, 9, 10, 11, 12, 24 px, 99px, 50 % | `home-sm 5`, `md 7`, `card 9`, `lg 10`, `xl 12` | Faltan 4, 8, 24 px y «full» (o se usan las utilidades de Tailwind) |
| Sombras | barra fija `0 4px 12px rgba(21,45,73,.05)`; diálogo `0 22px 66px rgba(5,29,46,.24)`; barra móvil `0 -6px 20px rgba(21,45,73,.08)`; botón play `0 3px 18px rgba(5,29,46,.18)`; tarjetas `0 4px 16px rgba(21,45,73,.07)` y `0 4px 18px rgba(5,29,46,.16)`; fondo del diálogo `rgba(5,29,46,.55)` (`styles.css:233,461`, `responsive.css:46,99`) | `home-modal`, `home-card*`, `home-banner`… (otros valores) | Añadir `--shadow-detail-*` |
| Tipografía | «Inter Variable» con `@fontsource-variable/inter`; ficha base **16 px**, portada 14 px | Inter con `next/font/google` (`--font-home`, `layout.tsx:2-8`) ✅ | **Sin dependencia nueva**: se usa `--font-home` |
| Anchos | Ficha: `--gutter clamp(24px,4.167vw,60px)`, `--section-y 80px`; portada `min(1280px, 100% − 64px)` | `homeWidth` en `site-shell.tsx` | La ficha necesita contenedor y espaciado propios |
| Iconos | Portada: lucide (`Plane`, `MapPin`, `CalendarDays`…). Ficha: **unos 50 SVG/PNG propios** en `<img>` (`L/media.ts`, `common.tsx:5-7`) + lucide `Tag`, `Play` y `Phone` | Lucide **aprobado** (ADR-007, `lucide-react@0.511.0` en `package.json`); la portada usa SVG en línea (`catalog-icons.tsx`) | Usar **lucide-react** para los pictogramas (check, x, calendar, globe, pin, bed, download, share, link, printer, file-text, chevron, play, pause, x-circle, notice → `Info`, etc.). No copiar los SVG decorativos a `public/` |
| **Otras dependencias** | `docx@^9.5.1` y `jspdf@^4.2.0` (`L/download.ts:30,62`, descarga Word y PDF desde el cliente); `@fontsource-variable/inter`; `recharts` (solo Operaciones) | — | `docx` y `jspdf` **requieren ADR** y son de la **spec 006** (diseño §9 fila 006): **fuera de la 017**. `@fontsource` no hace falta. No hay más dependencias en las páginas públicas |

---

## 4. Recursos gráficos (imágenes, logos, banderas)

| Recurso del prototipo | Ruta | Fuente en la app actual |
|---|---|---|
| Fotos de galería, hero e itinerario | `public/media/{balloons,istanbul,dubai,mykonos,pamukkale,…}.png` (mapeadas en `DM:13-26`) | `program_media` (ranuras `hero`, `gallery`, `itinerary`, `passenger`, `visual`, `card`) → `getProgramMedia` / `getProgramCardImages` (R2, `publicMediaUrl`) ✅ |
| Banderas | `public/media/{turkey,greece,uae}-flag.svg`, emoji como respaldo (`DM:28-32,162-164`) | `countries.flag_key` (carpeta R2 `paises_banderas`) + `countries.iso2`. **Exponer** `{name, iso2, flagUrl}`. Respaldo propuesto: emoji calculado desde `iso2` y, si no hay ninguno, solo el nombre |
| Logo de aerolínea | `public/media/airline.png` (TK fijo, `DM:165`) | `airlines.logo_key` (carpeta R2 `aerolineas`) + `logo_bg` (por defecto `#f8fafc`). **Exponer** `{name, iata, logoUrl, logoBg}` |
| Imagen y ciudad del tour | `imageUrl` y `city` del tour (`DM:108-113`); respaldo `guest-athens.png` | `tour_catalog.media_asset_id` y `city`. Los tours propios no tienen imagen: sin imagen → marcador de posición con estilo, **sin foto de ejemplo** |
| Portada del reel | `reel.png` o `gallery[0]` (`DM:131`) | `gallery[0]` o `media.visualImage` |
| Logo y favicon | `/logo-megatravel.png`, `/media/footer-logo.png` | `public/megatravel-logo.png` ✅ (pie según `site-shell.tsx`) |
| Pictogramas (unos 50 svg) | `public/media/*.svg` | **lucide-react** (ADR-007), sin copiar recursos |
| Fotos de ejemplo de experiencias y tours | `media.bosphorus`, `sampleGuestPhotos`, `sampleTours` (`DM:168,176`) | **No se usan**: si la lista está vacía, la sección se oculta |

---

## 5. Conflictos con las decisiones del proyecto (y qué hacer)

| Conflicto en el prototipo | Dónde | Qué hacer |
|---|---|---|
| Moneda por salida (USD/PEN), «S/» y el más barato calculado por moneda | `P-cat:70-71,135` (`priceLabel` y `comparable`), `L/program.ts:36-40` (`formatPrice` con PEN), `DM:59-63,80`, `ProgramDialogs.tsx:39,45` («Importes adicionales en {currency}»), tours con `currency` | **Solo USD**: `formatUsd` en todas partes (`C/lib/content/format.ts:17`), sin campo de moneda en el contrato; el subtítulo del modal de suplementos dice siempre «en USD» |
| Origen por salida | `home.tsx:56` (`next.origin`), `P-cat:107` (faceta sobre las salidas), `P-cat:131` (filtro por salida), `L/program.ts:54` (`Departure.origin`) | Usar **`program.origin`**: el filtro `origen` se aplica al programa; el texto de respaldo es «Por confirmar» si es nulo |
| Aerolínea: solo la primera de la salida o el programa | `DM:105` | Aerolíneas **del programa** (`program_airlines`): mostrar todos los logos (normalmente uno) |
| Número de cupos siempre visible | `Departures.tsx:354` | Respetar **`quota_visible`** (`quota = null` → no se muestra número, solo «Disponible» o «Últimos cupos») (diseño §5) |
| Salidas agotadas | El prototipo ya las oculta (`cms-prototipo getPublicDepartures`: `availableSeats > 0`), pero conserva CSS e icono `sold-out` | Se mantiene el filtro en el servidor (`isDepartureAvailable`, `rules.ts:29-37`): **nunca** mostrar «Agotado». Sobra el refiltrado de `quota > 0` en el cliente (`program-detail.tsx:55`, `departures-calendar.tsx:82`) |
| «Últimos cupos» solo por el indicador manual | `DM:84` (`status: lastSeats ? 'few'`) | Usar `departures[].lastSeats` de `export.ts:158-161` (`showsLastSeats`: umbral **o** forzado). Cambiar el texto «Últimas plazas» por «**Últimos cupos**» en la tarjeta, el calendario y la leyenda (`program-card.tsx:193`, `departures-calendar.tsx:39,162,182`) |
| Contenido de ejemplo cuando faltan datos (itinerario, hoteles, tarifas, tours, fotos, reel de Instagram) | `cms-prototipo/.../programDetailExamples.ts:117-170`, `DM:121-140,168,176`, `detailData.tsx:217-224` | **No reproducirlo**: un bloque vacío se oculta (RF-09) |
| Tarjeta destacada por id fijo | `home.tsx:24` | Mantener el estilo `flash_sale` de la promoción (013) |
| Contacto, teléfono, correo y WhatsApp fijos | `chrome.tsx:8`, `DM:152-154`, `L/site.ts:7-8` | `settings.whatsapp` + `AGENCY_CONTACT_EMAIL` y `_PHONE` (`public-detail.ts:61-77`). Sin WhatsApp configurado se ocultan «Cotizar» y «Cotizar ahora» |
| URL de términos generales fija (heyzine) | `L/site.ts:25-27` | Ver la pregunta Q4 |
| Precio anterior oculto en la ficha | `Presentation.tsx:201-205`, `Departures.tsx:356-359` | Mantener el tachado (RF-53) en el precio y en las filas: no contradice ninguna decisión. Rutinario |

---

## 6. Reparto propuesto en tareas

La regla de ownership es que ninguna tarea toque los archivos de otra. Primero va T1; después T2, T3 y T4 en paralelo. T3 integra los componentes de T4 mediante las props fijadas en `ux.md` y `api.md` de la 017, y se fusiona la última.

| Tarea | Alcance | Archivos (ownership exclusivo) | Depende de |
|---|---|---|---|
| **T1 · Contrato y base** | (a) Filtros `origen` y `programa`: parámetros, validación, facetas, filtrado y URL canónica. (b) `PublishedProgramDetail` ampliado **sin tocar `ProgramJson`** (contrato del API 002): `countries[] {name, iso2, flagUrl}`, `airlines[] {name, iata, logoUrl, logoBg}`, `tours[] {…, city, image}` y relacionados (límite 8, cualquier zona, decisión rutinaria del §7) y, si se aprueba Q5 b), las plazas garantizadas. (c) Tokens nuevos en `globals.css` (estados de salida, sombras y radios de la ficha, ajustes de tonos de la portada si se aprueban). (d) Variante `PublicShell variant="detail"` (cabecera y pie de la portada, salto a `#detalle`, `/#catalogo`, sin «Estamos cerca», contenedor a todo el ancho). (e) Formateador de fecha de salida «Lun 14 ene. 2027» | `src/lib/content/public-catalog-params.ts` (+test), `src/lib/content/public-catalog.ts` (+test), `src/lib/content/public-detail.ts` (+test), `src/lib/media/program-media.ts` (+test, si la imagen del tour va allí), `src/lib/content/format.ts` (+test), `src/app/globals.css`, `src/components/public/site-shell.tsx` (+test) | — |
| **T2 · Portada** | H1-H19: tarjeta (fila Origen/Destino, condición, «Próxima salida», enlace al asesor, insignia `cardPromotions`, comportamiento de Reservar y Descriptivo según Q2, «Últimos cupos», tonos según Q3); filtros Origen y Programa (Programa con el mismo buscador progresivo que Destino); paginación numerada; textos; rompetráfico solo si la página tiene más de 6; banners siempre visibles; estado vacío; datos de demostración con origen, destino y condición | `src/components/programs/program-card.tsx` (+test), `src/components/programs/catalog-filters.tsx` (+test), `src/components/programs/catalog-icons.tsx`, `src/app/page.tsx` (+test), `src/lib/content/home-copy.ts`, `src/lib/content/home-demo.ts` | T1 (a, c) |
| **T3 · Ficha: estructura y secciones** | D1, D2, D4, D6-D8, D9 (marcado), D12-D21 en versión estática: encabezado, resumen, banderas, vuelo con logos, Incluye + reel, vista previa del itinerario (3 días), hoteles (tabla y lista), tarifas, 2 suplementos, tarjetas de tours y relacionados, condiciones y aviso; quitar la sección «Contacto comercial» y el `ProgramCard variant="default"` (knip); `page.tsx` con `PublicShell variant="detail"`; integra las islas de T4 | `src/components/programs/program-detail.tsx` (+test), `src/components/programs/program-detail-sections.tsx`, `src/components/programs/visual-resource.tsx` (+test), `src/app/programas/[codigo]/page.tsx` (+test), `detail-focus.tsx` (+test) | T1 (b, c, d); fusión tras T4 |
| **T4 · Ficha: islas interactivas** | Componente `DetailDialog` común; galería + modal (←/→, deslizar, pase automático, `prefers-reduced-motion`); navegación fija con seguimiento del scroll; barra móvil; modales de itinerario, suplementos, relacionados y contacto; calendario D11 (meses con salidas, `<select>`, lista por mes con «Ver las N salidas», fila elegida, chips del resumen → fila); carrusel común (tours, relacionados, fotos del itinerario); experiencias con desplazamiento automático y modal; avisos de copiar y compartir (`navigator.share`) | `src/components/programs/departures-calendar.tsx` (+test), `src/components/programs/action-bar.tsx` (+test) y **archivos nuevos** `src/components/programs/detail/{dialog,gallery,program-nav,mobile-booking,detail-dialogs,carousel,experiences}.tsx` (+tests) | T1 (c, e) |

Cierre: QA a 360, 768 y 1280 px contra el prototipo, más teclado, axe y una comprobación de que `GET /api/programas/[codigo]` no cambia (`toStrictEqual`). Ejecutar `npm run check && npm run build`.

---

## 7. Preguntas abiertas para el responsable de producto (solo las que cambian el resultado)

**Q1 · Grupos de filtros de la portada.** El prototipo tiene 9 grupos: Zona, Destino, Origen, Mes, Programa, Aerolínea, Categoría del programa, Naviera y Promoción. La versión actual tiene País, Duración y Categoría de hotel, y no tiene Origen ni Programa.
- a) Añadir Origen y Programa y conservar los actuales (11 grupos; las URL de la 013 siguen funcionando).
- b) Igualar el prototipo: quitar País y Duración, Categoría pasa a ser la del programa y Destino solo el destino (las URL antiguas `pais`, `duracion` y `categoria_hotel` se ignoran).
- c) Una mezcla: añadir Origen y Programa, quitar Duración y mantener País y Categoría de hotel.

**Q2 · Reservar y Descriptivo cuando el programa no tiene URL.**
- a) Como el prototipo: Reservar lleva a `#salidas`, Descriptivo a `#descriptivo` y el texto es «Reservar».
- b) Como ahora (013): Reservar desactivado con «Reserva no disponible», Descriptivo oculto y el texto «Reservar en Meganet».

**Q3 · Tonos: ¿manda el prototipo sobre la referencia de la 013 (bloqueosmegatravel.pe, D4(a))?**
- a) Prototipo completo: Reservar naranja con texto oscuro `#291400` (además elimina una desviación AA), insignia amarilla `#ffdb54`, acento azul en los filtros y caja de fecha `#edf3ff`.
- b) Solo los cambios de contenido (Origen/Destino, condición, filtros) y mantener los tonos de la 013.
- c) Prototipo, pero conservando la cinta «Nuevo» y el estilo Flash Sale actuales.

**Q4 · Enlace «Ver términos y condiciones generales».** El prototipo usa una URL fija; hoy no hay de dónde sacarla.
- a) Nuevo campo `settings.general_terms_url`, editable en Configuración. Necesita migración y toca el CMS, así que amplía el alcance.
- b) Constante en el código, con la URL que indique Producto.
- c) Ocultarlo hasta la spec 006 (documentos).

**Q5 · Cupos por salida en la web.** D3 de la 016 dice que se muestran las disponibles.
- a) Solo «N cupos disponibles» cuando `quota_visible` está activo; si no, solo la insignia.
- b) Además, «Garantizadas: N». Hay que exponer `initial_quota + Σ movimientos` en el contrato público.
- c) Mostrar siempre las disponibles, ignorando `quota_visible`, como el prototipo.

Decisiones rutinarias (las tomo salvo que se diga otra cosa):
- Se mantiene «Requisitos del viaje», bajo No incluye.
- Relacionados: hasta 8, por cualquier zona compartida.
- Banderas: `flag_key`; si no hay, emoji desde `iso2`; si tampoco, solo el nombre.
- Todos los logos de aerolínea del programa.
- «Últimos cupos» se mantiene en la tarjeta de la portada con el texto nuevo.
- Hoja inferior de filtros en móvil y beneficios con desplazamiento automático, como ahora.
- Word, PDF, «Contenido para redes» y «Descargar PDF» del itinerario quedan para la 006 (ocultos).
- Se omite la línea «alojamiento» del itinerario, porque no hay dato.
- Se mantiene el precio anterior tachado en la ficha.
- Puntos del carrusel de al menos 44 × 44 px.
