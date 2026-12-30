# API · Spec 002 · Programa publicado

Estado: implementado (rama `MEG-82-Backend-Engineer`) · Fuente única: este archivo; el tipo es `ProgramJson` en `src/lib/content/export.ts`

## Endpoint: `GET /api/programas/[codigo]`
- **Propósito:** JSON tipado de un programa publicado para las pantallas públicas (003 y 004). R15, RNF-04.
- **Autenticación y permisos:** público, sin sesión.
- **Idempotencia / rate limit:** N/A (solo lectura, sin caché).
- **Compatibilidad:** La spec 021 cambia el contrato de `data` para destino, categoría de programa y etiqueta de vuelo.

### Entrada
| Dónde | Campo | Tipo | Requerido | Reglas |
|---|---|---|---|---|
| path | `codigo` | string de dígitos | sí | Código MTPE (p. ej. `10001`), entero de 0 a 2147483647. Otra cosa → 404 |

### Respuesta correcta (`200`)
```json
{ "data": {
  "code": 10001, "title": "string", "days": 14, "nights": 13,
  "zones": ["Europa"], "destination": "Roma y Florencia", "origin": "Lima",
  "countries": ["Italia"], "airlines": ["string"], "cities": ["Roma", "Florencia"],
  "flightLabel": "Vuelo incluido", "airRoute": null, "cruiseLine": null, "newBadge": null,
  "bookingUrl": null, "descriptionUrl": null, "embedUrl": null, "reel": null, "cardPromotions": [],
  "fromPrice": 1500,
  "departures": [{ "date": "2027-03-13", "returnDate": "2027-03-26", "priceDouble": 1500, "pricePrevious": null,
                   "priceCondition": "Por persona", "priority": null, "retirementDate": "2027-03-11",
                   "quota": 2, "lastSeats": true, "promotion": { "label": "string", "color": "#FF0000", "style": "cinta" } }],
  "rates": [{ "label": "Doble", "amount": 1899.5 }], "supplements": [{ "label": "string", "amount": 0 }],
  "itinerary": [{ "day": 1, "title": "string", "body": "string" }],
  "includes": ["string"], "excludes": ["string"], "requirements": ["string"], "conditions": ["string"],
  "hotels": [{ "country": "string", "city": "string", "hotel": "string", "category": "string" }],
  "optionalTours": [{ "name": "string", "body": "string", "amount": null }],
  "hotelNotes": [], "rateNotes": [], "supplementNotes": [], "legalNotice": null, "relatedSubtitle": null } }
```
- **Tipos:** todo texto es plano: se quitan las etiquetas (`<` o `</` seguido de letra, hasta `>`, incluidos atributos entre comillas aunque contengan `<` o `>`) y los comentarios HTML; un `<` literal se conserva como `＜` (U+FF1C), así que el texto no se pierde y ningún valor contiene `<` (p. ej. `Edad < 12 o > 65` → `Edad ＜ 12 o > 65`). Las fechas son ISO `YYYY-MM-DD` y los importes, números (`numeric(10,2)` → `number`).
- **Destino y vuelo:** `destination` es texto libre o `null`. `flightLabel` admite `"Vuelo incluido"`, `"Vuelo no incluido"` y `null`. Las `zones` vienen de las relaciones del programa con zonas. La spec 021 retira `data.category`; `hotels[].category` conserva la categoría del hotel.
- **Anulables:** `destination`, `origin`, `flightLabel`, `airRoute`, `bookingUrl`, `descriptionUrl`, `embedUrl`, `reel`, `fromPrice`, `cruiseLine`, `newBadge`, `legalNotice` y `relatedSubtitle`. En cada salida también `pricePrevious`, `priority`, `quota` y `promotion`. En `optionalTours`, `amount`. Las listas vacías son `[]`.
- **`departures`:** solo las disponibles hoy según R3 (`publicado`, cupo nulo o > 0 y hoy antes de «fecha − días de anticipación»). Hoy se calcula en `settings.timezone` (R16). Van ordenadas por fecha.
- **`quota`:** es `null` si no está informado o si la salida tiene `quota_visible = false`. **`lastSeats`:** etiqueta «Últimas plazas» ya calculada (R12). **`returnDate`:** fecha + días − 1 (R17).
- **`promotion`:** solo si está vigente hoy (R14); si no, `null`. **`fromPrice`:** menor `priceDouble` de las salidas disponibles; `null` si no hay ninguna (R4).
- **Orden:** `rates`, `supplements`, listas, `hotels` y `optionalTours` van por posición; `itinerary`, por día; las zonas, por posición y las demás taxonomías, por nombre. Se omiten los ids internos, `version` y los datos de auditoría.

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

### Ejemplo de transición de la spec 021

Extractos sintéticos de `data` para un programa con alojamiento y naviera.

Antes de la spec 021

```json
{
  "destination": "Italia",
  "category": "Crucero",
  "flightLabel": "Incluye vuelo",
  "hotels": [{ "country": "Italia", "city": "Roma", "hotel": "Hotel Ámbar", "category": "Superior" }],
  "cruiseLine": "Naviera Aurora"
}
```

Con la spec 021

```json
{
  "destination": "Roma y Florencia",
  "flightLabel": "Vuelo incluido",
  "hotels": [{ "country": "Italia", "city": "Roma", "hotel": "Hotel Ámbar", "category": "Superior" }],
  "cruiseLine": "Naviera Aurora"
}
```

## Cambios
| Fecha | Endpoint | Cambio | Compatibilidad |
|---|---|---|---|
| 2026-12-02 | `GET /api/programas/[codigo]` | Alta (T9, MEG-82) | Nuevo |
| Spec 021 | `GET /api/programas/[codigo]` | Destino libre, etiqueta de vuelo tipada y retiro de `data.category` | Cambia el contrato de esos campos |
