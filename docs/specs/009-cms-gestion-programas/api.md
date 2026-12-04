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

## Utilidades de cliente: `src/lib/content/paste.ts` (R15)
Son puras y no guardan nada. Las líneas que no se entienden vuelven en `invalid: { line, text }[]` (línea desde 1) para señalarlas.
- `splitItinerary(text)` → `{ days: { day, title, body }[], invalid }`. Encabezados `Día N` / `DÍA N:` / `dia N -` (con tilde o sin ella, cualquier mayúscula). El resto de la línea es el título. El texto previo al primer encabezado es `invalid`.
- `parseTable(text, columns?)` → `{ rows: string[][], invalid }`. El separador es tabulador si alguna línea lo tiene; si no, `;`; si no, `,`. Se ignoran las líneas en blanco. Si el número de celdas no coincide con `columns` (o, sin él, con la primera línea) o hay alguna celda vacía, la línea es `invalid`. Las celdas salen como texto: el editor convierte los importes antes de llamar a `saveBlockAction`.

## Cambios
| Fecha | Endpoint | Cambio | Compatibilidad |
|---|---|---|---|
| 2026-12-04 | `saveBlockAction`, `paste.ts` | Alta (T8, MEG-106) | Nuevo |
| 2026-12-04 | `cloneProgramAction` | Alta (T11) | Nuevo |
