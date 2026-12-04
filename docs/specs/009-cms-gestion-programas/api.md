# API · Spec 009 · CMS: gestión de programas

Estado: en revisión (rama `windows/ola3-t11-clone`) · Fuente única: este archivo. Las formas de fila están en `src/lib/content/blocks.ts`.

## Server action: `saveBlockAction(programId, version, block, rows)`
- **Propósito:** guardar un bloque del editor de programa. Sustituye **todas** las filas del bloque en una transacción y sube `programs.version` (R10, ADR-005). Los tours nuevos se guardan también en `tour_catalog` (R17).
- **Dónde:** `src/app/admin/programas/actions.ts` (`"use server"`).
- **Permisos:** `rates`, `supplements` y `hotels` → `rates.write`; el resto → `programs.write`. Marketing → `forbidden` en todos (R19). Producto y Administrador pueden.
- **Idempotencia:** no. Cada guardado correcto sube la versión; repetir con la versión vieja da `conflict`.
- **Compatibilidad:** Nuevo.

### Entrada
| Campo | Tipo | Reglas |
|---|---|---|
| `programId` | UUID | Mayúsculas o minúsculas |
| `version` | entero ≥ 1 | La `version` que tiene el editor |
| `block` | string | Uno de los de la tabla siguiente |
| `rows` | array | Lista completa y ordenada del bloque (`[]` vacía el bloque). La posición es el índice |

| `block` | Fila | Reglas |
|---|---|---|
| `rates`, `supplements` | `{ label: string, amount: number }` | `label` no vacío; `amount` ≥ 0, < 100 000 000 y máximo 2 decimales |
| `hotels` | `{ country, city, hotel, hotelCategory: string }` | Los cuatro no vacíos |
| `itinerary` | `{ day: number, title: string, body: string }` | `day` entero de 1 a 366; `title` no vacío; `body` puede ser `""` |
| `lists` | `{ kind, body: string }` | `kind` ∈ `incluye`, `no_incluye`, `requisito`, `condicion`; `body` no vacío |
| `tours` | `{ name: string, body: string, amount: number \| null, addToCatalog?: boolean }` | `addToCatalog: true` = tour creado en el editor: se inserta también en `tour_catalog`. Los tours elegidos del catálogo se envían como copia, sin `addToCatalog` |
| `countries`, `categories`, `airlines` | UUID | Deben existir; sin repetidos |
| `related` | UUID de programa | Debe existir, sin repetidos y distinto de `programId` |

Los textos se guardan recortados (trim). Las claves desconocidas en una fila → `validation`.

### Respuesta correcta
`{ "version": 3 }`: la nueva versión del programa; el editor la usa en el siguiente guardado.

### Errores
| `error` | Cuándo |
|---|---|
| `forbidden` | El rol no tiene el permiso del bloque (Marketing siempre). Sin sesión, `requireRole` redirige a `/admin/login` |
| `validation` | `block` desconocido, `programId`/`version` mal formados, una fila inválida, ids repetidos o inexistentes, relacionado consigo mismo, o un tour nuevo cuyo nombre ya está en `tour_catalog` (o repetido en la lista). No se escribe nada |
| `conflict` | La versión cambió o el programa no existe. No se escribe nada |

Sin mensajes para el usuario: el texto de cada código lo pone UX/UI en `ux.md`.

### Ejemplo
```ts
await saveBlockAction(id, 4, "tours", [
  { name: "Toledo", body: "Medio día", amount: 60, addToCatalog: true },
  { name: "Ávila", body: "Del catálogo", amount: null },
]); // → { version: 5 }
await saveBlockAction(id, 4, "rates", []); // → { error: "conflict" }
```

## Server action: `cloneProgramAction(id, mtpeCode)`
- **Propósito:** clonar un programa existente en una única transacción con el código MTPE nuevo indicado por el usuario (R12, R21). Crea el clon en estado `borrador` (`version = 1`), copia todos sus bloques hijos (`PROGRAM_PARTS`) y `program_related`, y pone todas las salidas copiadas en `borrador` (`version = 1`) sin copiar `quota_history` ni `state_changes`. El programa origen no se modifica.
- **Dónde:** `src/app/admin/programas/actions.ts` (`"use server"`).
- **Permisos:** `programs.write`. Producto y Administrador pueden; Marketing → `forbidden` (R19). Sin sesión, `requireRole` redirige a `/admin/login`.
- **Idempotencia:** no. Repetir con el mismo `mtpeCode` devuelve `DUPLICATE_CODE` sin escribir nada.
- **Compatibilidad:** Nuevo.

### Entrada
| Campo | Tipo | Reglas |
|---|---|---|
| `id` | UUID | Programa origen (mayúsculas o minúsculas) |
| `mtpeCode` | entero o string | Entero positivo `1..2147483647` o texto en formato `MTPE-10038` / `10038` (vía `parseMtpe`, sin distinguir mayúsculas y sin espacios a los lados) |

### Respuesta correcta
`{ "id": "<uuid>", "mtpeCode": 20001, "version": 1 }`: identificador, código numérico guardado y versión inicial del programa clonado.

### Errores
| `error` | Cuándo |
|---|---|
| `forbidden` | El rol no tiene `programs.write` (Marketing siempre). Sin sesión, `requireRole` redirige a `/admin/login` |
| `validation` | `id` o `mtpeCode` vacío, 0, negativo, no entero, fuera de rango o mal escrito, o programa origen inexistente (consistente con `createDeparture` / `createDepartures`). No se escribe nada |
| `DUPLICATE_CODE` | El `mtpeCode` ya está en uso por otro programa (incluido el origen). Rollback completo: no se escribe programa ni hijos |

### Ejemplo
```ts
await cloneProgramAction(programId, "MTPE-20001"); // → { id: "...", mtpeCode: 20001, version: 1 }
await cloneProgramAction(programId, 20001);        // → { error: "DUPLICATE_CODE" }
```

## Server action: `setDepartureStateAction(id, version, state, reason)`
- **Propósito:** cambiar manualmente el estado de una salida (`publicado` o `retirado`) con control de versión optimista (`FOR UPDATE`, ADR-005) y registro `manual` en `state_changes` (R3, R7). No altera `setDepartureState` de spec 002.
- **Dónde:** `src/app/admin/salidas/actions.ts` (`"use server"`), respaldada por `setDepartureStateVersioned` en `src/lib/content/batch.ts`.
- **Permisos:** `departures.state` (Producto y Administrador). Marketing → `forbidden` (R19). Sin sesión → redirect a `/admin/login`.
- **Entrada:** `id` (UUID), `version` (entero ≥ 1), `state` (`"publicado" | "retirado"`), `reason` (texto no vacío, recortado).
- **Respuesta correcta:** `{ "version": 2 }`.
- **Errores:** `forbidden` · `validation` (`id`, `version`, `state` o `reason` inválidos, o transición al mismo estado) · `conflict` (salida inexistente o `version` obsoleta). Nada se escribe ante error.

## Server action: `assignPromotionAction(targets, promotionId)`
- **Propósito:** asignar (`promotionId` UUID) o quitar (`null`) una promoción en una o más salidas desde Inicio (R3, R6, R19), sin modificar `src/app/admin/promociones/actions.ts` de spec 002.
- **Dónde:** `src/app/admin/salidas/actions.ts` (`"use server"`), delega en `promotions.assignPromotion`.
- **Permisos:** `departures.write` (Producto y Administrador). Marketing → `forbidden` (R19). Sin sesión → redirect a `/admin/login`.
- **Entrada:** `targets` (array no vacío de `{ id, version }` sin ids repetidos), `promotionId` (UUID existente o `null`).
- **Respuesta correcta:** `{ "departures": [{ "id": "...", "version": 2 }] }`.
- **Errores:** `forbidden` · `validation` (`targets` inválidos, `promotionId` mal formado o promoción inexistente) · `conflict` (alguna salida inexistente o con `version` obsoleta; todo o nada).

## Server action `searchProgramsAction(query: string): Promise<ProgramSearchResult[]>`

- Disponible en `src/app/admin/programas/actions.ts` para cualquier rol con sesión del CMS (R14).
- Busca por código MTPE exacto (`MTPE-10038` o `10038`) o por coincidencia parcial en el nombre, destino o ciudad, sin distinguir mayúsculas ni tildes.
- Devuelve `{ id: string, mtpeCode: number, title: string, zone: string | null, cities: string[], retirementLeadDays: number }[]` ordenado por `mtpeCode` ascendente. Una consulta vacía, de solo espacios, de otro tipo o sin coincidencias devuelve `[]`.
- `retirementLeadDays` son los días de anticipación vigentes del programa (`programs.retirement_lead_days`), aunque no tenga salidas; «Añadir salida rápida» calcula con ellos «Retiro: {fecha}».
- Una sesión ausente o inválida redirige a `/admin/login`. Un fallo al consultar programas rechaza la promesa con un error depurado.

## Lecturas de servidor (RSC)
- `listPromotions()` en `src/lib/content/board.ts`: devuelve todas las promociones (`id`, `label`, `color`, `startsOn`, `endsOn`) ordenadas por `label`, `startsOn`, `id` para el selector en línea y los filtros de Inicio.
- `listCatalogItems(kind)` en `src/lib/content/catalogs.ts`: devuelve todas las entradas del catálogo `kind` ordenadas por `name` ascendente (`id`, `name`, más `iso2`, `flagKey` en `country`; `iata`, `color`, `logoKey` en `airline`; `body`, `amount` en `tour`).

## Utilidades de cliente: `src/lib/content/paste.ts` (R15)
Son puras y no guardan nada. Las líneas que no se entienden vuelven en `invalid: { line, text }[]` (línea desde 1) para señalarlas.
- `splitItinerary(text)` → `{ days: { day, title, body }[], invalid }`. Encabezados `Día N` / `DÍA N:` / `dia N -` (con tilde o sin ella, cualquier mayúscula). El resto de la línea es el título. El texto previo al primer encabezado es `invalid`.
- `parseTable(text, columns?)` → `{ rows: string[][], invalid }`. El separador es tabulador si alguna línea lo tiene; si no, `;`; si no, `,`. Se ignoran las líneas en blanco. Si el número de celdas no coincide con `columns` (o, sin él, con la primera línea) o hay alguna celda vacía, la línea es `invalid`. Las celdas salen como texto: el editor convierte los importes antes de llamar a `saveBlockAction`.

## Cambios
| Fecha | Endpoint | Cambio | Compatibilidad |
|---|---|---|---|
| 2026-12-04 | `saveBlockAction`, `paste.ts` | Alta (T8, MEG-106) | Nuevo |
| 2026-12-04 | `cloneProgramAction` | Alta (T11) | Nuevo |
| 2026-12-04 | `setDepartureStateAction`, `assignPromotionAction`, `listPromotions`, `listCatalogItems` | Alta aditiva para Inicio y Catálogos (T12b) | Nuevo |
| 2026-12-04 | `searchProgramsAction` | T14 añadió la búsqueda en `programas/actions.ts` (T8) y la conectó en `_shell/top-bar.tsx` (T9) | Nuevo |
| 2026-12-04 | `searchProgramsAction` | Cada resultado añade `retirementLeadDays` para «Añadir salida rápida» (T15c) | Aditivo |
