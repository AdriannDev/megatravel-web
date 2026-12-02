# API · Spec 002 · Programa publicado

Estado: implementado (rama `MEG-82-Backend-Engineer`) · Fuente única: este archivo; el tipo es `ProgramJson` en `src/lib/content/export.ts`

## Endpoint: `GET /api/programas/[codigo]`
- **Propósito:** JSON tipado de un programa publicado para las pantallas públicas (003 y 004). R15, RNF-04.
- **Autenticación y permisos:** público, sin sesión.
- **Idempotencia / rate limit:** N/A (solo lectura, sin caché).
- **Compatibilidad:** Nuevo.

### Entrada
| Dónde | Campo | Tipo | Requerido | Reglas |
|---|---|---|---|---|
| path | `codigo` | string de dígitos | sí | Código MTPE (p. ej. `10001`), entero de 0 a 2147483647. Otra cosa → 404 |

### Respuesta correcta (`200`)
```json
{ "data": {
  "code": 10001, "title": "string", "days": 14, "nights": 13,
  "zone": "string | null", "countries": ["string"], "categories": ["string"], "airlines": ["string"], "cities": ["string"],
  "isCruise": false, "flightLabel": null, "airRoute": null, "featuredLabel": null,
  "meganetUrl": null, "cafeUrl": null, "embedUrl": null,
  "fromPrice": 1500,
  "departures": [{ "date": "2027-03-13", "returnDate": "2027-03-26", "priceDouble": 1500, "pricePrevious": null,
                   "quota": 2, "lastSeats": true, "promotion": { "label": "string", "color": "#FF0000" } }],
  "rates": [{ "label": "Doble", "amount": 1899.5 }], "supplements": [{ "label": "string", "amount": 0 }],
  "itinerary": [{ "day": 1, "title": "string", "body": "string" }],
  "includes": ["string"], "excludes": ["string"], "requirements": ["string"], "conditions": ["string"],
  "hotels": [{ "country": "string", "city": "string", "hotel": "string", "category": "string" }],
  "optionalTours": [{ "name": "string", "body": "string", "amount": null }],
  "notes": { "keepInMind": "string", "conditions": "string" } } }
```
- **Tipos:** todo texto es plano: se quitan las etiquetas (`<` o `</` seguido de letra, hasta `>`, incluidos atributos entre comillas aunque contengan `<` o `>`) y los comentarios HTML; un `<` literal se conserva como `＜` (U+FF1C), así que el texto no se pierde y ningún valor contiene `<` (p. ej. `Edad < 12 o > 65` → `Edad ＜ 12 o > 65`). Las fechas son ISO `YYYY-MM-DD` y los importes, números (`numeric(10,2)` → `number`).
- **Anulables:** `zone`, `flightLabel`, `airRoute`, `featuredLabel`, `meganetUrl`, `cafeUrl`, `embedUrl`, `fromPrice`, y en cada salida `pricePrevious`, `quota` y `promotion`. En `optionalTours`, `amount`. Las listas vacías son `[]`.
- **`departures`:** solo las disponibles hoy según R3 (`publicado`, cupo nulo o > 0 y hoy antes de «fecha − días de anticipación»). Hoy se calcula en `settings.timezone` (R16). Van ordenadas por fecha.
- **`quota`:** es `null` si no está informado o si la salida tiene `quota_visible = false`. **`lastSeats`:** etiqueta «Últimas plazas» ya calculada (R12). **`returnDate`:** fecha + días − 1 (R17).
- **`promotion`:** solo si está vigente hoy (R14); si no, `null`. **`fromPrice`:** menor `priceDouble` de las salidas disponibles; `null` si no hay ninguna (R4).
- **Orden:** `rates`, `supplements`, listas, `hotels` y `optionalTours` van por posición; `itinerary`, por día; las taxonomías, por nombre. No se exportan `origin`, ids, `version` ni datos de auditoría.

### Errores
| HTTP | `code` | Cuándo |
|---|---|---|
| 404 | `NOT_FOUND` | El código no es numérico, no existe o el programa no está `publicado` (borrador o retirado) |

Forma común: `{ "error": { "code": "NOT_FOUND", "details": [] } }`. Sin mensajes para el usuario: el texto de cada `code` está en `ux.md` §6.

### Ejemplo
```http
GET /api/programas/10001
→ 200 { "data": { "code": 10001, "title": "Europa clásica", "departures": [ … ], … } }
GET /api/programas/10002   (borrador)
→ 404 { "error": { "code": "NOT_FOUND", "details": [] } }
```

## Cambios
| Fecha | Endpoint | Cambio | Compatibilidad |
|---|---|---|---|
| 2026-12-02 | `GET /api/programas/[codigo]` | Alta (T9, MEG-82) | Nuevo |
