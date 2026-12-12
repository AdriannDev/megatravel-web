# Spec 015 · Modelo del CMS alineado al prototipo

Estado: **aprobada** por el responsable (2026-12-11)
Diseño de origen: `docs/superpowers/specs/2026-12-11-prototipo-fidelidad-y-operaciones-design.md` (§2 regla de prioridad, §9 fase 2).
Referencia: `prototipos-mega-web` @ `7ab149e` — `cms-prototipo/src/types/cms.ts`, `cms-prototipo/src/utils/programHelpers.ts`, `cms-prototipo/src/context/CMSContext.tsx`, `cms-prototipo/src/data/mockData.ts`, `operaciones-next/components/home/{home,catalog}.ts(x)`, `operaciones-next/app/programas/[slug]/detail-model.ts`.
Plan: `docs/superpowers/plans/2026-12-11-015-modelo-cms-prototipo.md`. Sin dependencias npm nuevas.

## 1. Problema y objetivo

El modelo de datos del CMS sigue las specs 002, 005, 009 y 013. El prototipo, que manda también en datos y reglas, tiene otro modelo: días de retiro por salida, varias zonas y un destino por programa, tours compartidos, condiciones y aviso legal por programa, tres listas de notas, promoción con nombre interno y fechas opcionales, cinco ubicaciones de banner, ciudades por país, etc.

Al terminar esta spec, la base de datos, el dominio (`src/lib/content`, `src/lib/media`), el contrato público (`ProgramJson`) y las pantallas actuales del CMS y de la web pública trabajan con el modelo del prototipo. **No es un rediseño**: las pantallas se adaptan lo mínimo para seguir funcionando con los campos nuevos; su aspecto final llega con las specs 017 y 018. El cupo y Operaciones quedan fuera (spec 016).

Excepciones aprobadas al prototipo: precios **siempre en USD**; **aerolínea y origen en el programa**; roles y permisos según la spec 014.

Todos los datos actuales son ficticios: las migraciones pueden convertir o reiniciar datos sin conservarlos.

## 2. Cambios de modelo

Migración única `drizzle/0009_modelo_prototipo.sql` (sin tocar `0000`–`0008`).

**Programas (`programs`)**

| Cambio | Detalle |
|---|---|
| Varias zonas | Tabla `program_zones(program_id, zone_id, position)`; se borra `programs.zone_id` (los datos pasan a `position 1`). |
| Destino | Catálogo `destinations(id, name, …)` con `audit()` y `programs.destination_id` nulo. Si un programa no tiene zonas, se muestra el destino cuando este coincide con una zona (`programHelpers.ts:5-8`). |
| Categoría única | `programs.category_id` nulo (FK `categories`); se borra `program_categories`. Sin categoría: «Crucero» si tiene naviera, si no «Circuito». |
| Crucero | Se borra `is_cruise`; es crucero si `cruise_line_id` no es nulo. |
| Enlaces | `meganet_url` → `booking_url`, `cafe_url` → `description_url` (renombrado). |
| Reel | `reel_url`, `reel_caption` (texto nulo). |
| Notas | `hotel_notes`, `rate_notes`, `supplement_notes` (`text[]`); se borra `notes_keep_in_mind`. |
| Condiciones | Las condiciones son filas `program_list_items` de tipo `condicion`; `use_global_conditions boolean NOT NULL DEFAULT true`, `legal_notice` nulo; se borra `notes_conditions`. |
| Relacionados | `related_subtitle` nulo. |
| Promociones de tarjeta | Tabla `program_card_promotions(program_id, promotion_id, position)`. Solo admite promociones asignadas a alguna salida no retirada del programa; al clonar se vacía. |
| Se borran | `featured_label`, `featured_priority`, `retirement_lead_days` (pasa a la salida). |
| Se mantienen | `new_badge_ends_on` (013 R3), `origin` (excepción), `state` con `retirado`, `program_list_items` de tipo `requisito`. |

**Salidas (`departures`)**

| Cambio | Detalle |
|---|---|
| Días de retiro | `retirement_lead_days integer NOT NULL DEFAULT 30 CHECK (retirement_lead_days BETWEEN 0 AND 365)`. Al migrar, cada salida toma el valor de su programa hasta un máximo de 365. |
| Condición de precio | `price_condition text NOT NULL DEFAULT 'Por persona en habitación doble'`. |
| Prioridad | `priority integer` nulo, `>= 1`. **Gana el número mayor** en el orden «Destacados» (`catalog.ts:137,143` del prototipo); el programa usa la prioridad máxima de sus salidas disponibles. |

**Promociones (`promotions`)**: `name text NOT NULL` (nombre interno; al migrar copia `label`); `starts_on` y `ends_on` nulos (sin fecha = sin límite), conservando el check de rango cuando ambas existen; `style` y `version` se mantienen.

**Banners (`banners`)**: enum `banner_slot` = `hero`, `rompetrafico`, `fin_catalogo`, `fin_catalogo_contador`, `popup` (`inicio_grilla` desaparece: al migrar, la posición 1 pasa a `fin_catalogo` y el resto a `fin_catalogo_contador`). El contador solo se admite en `fin_catalogo_contador`. `title` pasa a nulo y se añade `alt text NOT NULL` (el «nombre» del banner en el prototipo; al migrar copia `title`). Formatos de popup, frecuencia, espera, tipo y diapositivas se mantienen.

**Catálogos**

| Tabla | Cambio |
|---|---|
| `countries` | `cities text[] NOT NULL DEFAULT '{}'`. |
| `airlines` | `logo_bg text` nulo (por defecto `#f8fafc` en pantalla). |
| `tour_catalog` | `city text`, `media_asset_id` nulo (FK `media_assets` `ON DELETE RESTRICT`). |
| Tours del programa | Tabla `program_optional_tours(program_id, tour_id, position)`: **tours compartidos**; editar un tour del catálogo cambia todos los programas que lo usan. `optional_tours` sigue para los tours propios de un programa. Borrar un tour del catálogo en uso → `conflict`. |
| `settings` | `contact_label` nulo; `default_conditions`, `default_hotel_notes`, `default_rate_notes`, `default_supplement_notes` (`text[]`); se borran las plantillas `notes_*_template`. Un programa nuevo copia estos valores por defecto. |
| `hotel_categories` | Se mantiene (faceta pública). |

## 3. Requisitos

| ID | Requisito | Criterio de aceptación |
|---|---|---|
| R1 | La migración `0009` **deberá** aplicar todos los cambios de §2 con conversión de datos, sin tocar `0000`–`0008`. | `npm run db:migrate` en BD vacía y sobre BD con `0008` sin error; `npm run db:generate` sin diff; `schema.test.ts` cubre tablas, checks, FKs, defaults y la conversión (`inicio_grilla`, `zone_id`, `retirement_lead_days`, `label`→`name`, `title`→`alt`). |
| R2 | Las reglas de disponibilidad y retiro **deberán** usar los días de la salida: fecha de retiro = `date − retirement_lead_days`; la salida **sigue visible el día del retiro** y deja de estarlo al día siguiente (zona horaria `settings.timezone`). El cron `retire-departures` retira al día siguiente. «Próximas a retirarse» = 0–7 días. | Tests de `rules.ts`, `board.ts` y `scripts/retire-departures.test.ts` con `TZ=UTC` y `TZ=America/Lima`, incluido el día exacto del retiro. |
| R3 | El dominio (`src/lib/content`, `src/lib/media`) **deberá** leer y guardar todos los campos de §2 con concurrencia optimista (`version`, ADR-005) en las tablas que ya la tienen (programas, salidas, promociones, banners; catálogos y configuración siguen sin `version`, como hasta ahora) y permisos de la spec 014: programas, salidas, promociones, banners, catálogos (ciudades, logo, tours compartidos con ciudad e imagen, destinos), configuración. | Tests por módulo: validación de cada campo nuevo, `version` obsoleta → `conflict`, roles sin permiso → `forbidden`; tour compartido editado se ve en 2 programas; borrar tour en uso → `conflict`; promoción sin fechas siempre activa; promoción de tarjeta no asignada a salida no retirada → `validation`. |
| R4 | Clonar un programa **deberá** copiar zonas, destino, categoría, notas, condiciones, aviso, reel, tours (compartidos y propios) y salidas en borrador con su `retirement_lead_days`, `price_condition` y `priority`, dejando vacías las promociones de tarjeta. Un programa nuevo **deberá** copiar condiciones y notas por defecto de `settings`. | Tests de `clone.ts` y `programs.ts`. |
| R5 | `ProgramJson` (`export.ts`) **deberá** reflejar el modelo nuevo: `zones[]`, `destination`, `origin`, `category`, `bookingUrl`, `descriptionUrl`, `reel`, `hotelNotes`, `rateNotes`, `supplementNotes`, `conditions` (globales o propias según `use_global_conditions`), `legalNotice` (propio o global), `relatedSubtitle`, `cardPromotions[]` y por salida `priceCondition`, `priority`, `retirementDate`. Sin UUIDs internos. Se retiran `zone`, `meganetUrl`, `cafeUrl`, `featuredLabel`, `featuredPriority`, `isCruise`, `notes`. | `export.test.ts` y `route.test.ts` de `/api/programas/[codigo]` con `toStrictEqual`. |
| R6 | La web pública (`/`, `/programas/[codigo]`) y el catálogo (`public-catalog.ts`, `public-catalog-params.ts`) **deberán** funcionar con el modelo nuevo sin cambiar su aspecto: zona → primera zona; filtros de zona sobre todas las zonas; orden «Destacados» por `priority` descendente; banners `fin_catalogo` y `fin_catalogo_contador` donde hoy va `inicio_grilla`. | Tests existentes de página, tarjeta, filtros y banners en verde con los datos nuevos; capturas antes/después sin diferencias visibles. |
| R7 | Las pantallas actuales del CMS **deberán** permitir editar los campos nuevos con controles simples y accesibles, sin rediseño: editor (zonas, destino, categoría, enlaces, reel, tres notas, condiciones con «usar globales», aviso legal, subtítulo de relacionados, promociones de tarjeta, tours compartidos y propios), alta y edición de salidas (días de retiro, condición de precio, prioridad), promociones (nombre interno, fechas opcionales), banners (ubicaciones nuevas, `alt`), catálogos (ciudades, color de fondo del logo, ciudad e imagen del tour, destinos). | Tests de los formularios por rol (Producto y Administrador editan; Marketing solo lo que le permite la 014; Ventas y Reservas en solo lectura); `npm run check && npm run build` en verde. |

## 4. No debe cambiar

- Cupos, últimos cupos, revisión de cupos y estados operativos: spec 016.
- El aspecto de la web pública y del CMS (salvo controles nuevos en formularios): specs 017 y 018.
- Autenticación, roles y matriz de permisos de la spec 014.
- Formatos MTPE y USD.

## 5. Decisiones de esta spec

- **D1 · Banners del final del catálogo.** El prototipo tiene dos ubicaciones (`catalog-end` ancho y `catalog-countdown` cuadrado con contador); se modelan como dos valores del enum en lugar de distinguir por posición.
- **D2 · Prioridad.** El prototipo se contradice (portada: mayor gana; ficha: menor desempata). Se fija «mayor gana», que es lo que ve el público en la portada.
- **D3 · Día del retiro.** Se sigue al prototipo: la salida se ve el mismo día del retiro (hoy la web la oculta ese día).
- **D4 · Destinos.** Se crea el catálogo `destinations` con pantalla en Catálogos Maestros, como el resto de catálogos.
