# API 020 · Programas para terceros

**Estado:** aprobada por el responsable (2026-12-14; preguntas 1–5 resueltas en D6). Campos actualizados al catálogo vigente el 2026-12-18 (D7). [Spec 020, decisiones](spec.md#8-decisiones)

## Acceso y formato común

- HTTPS del origen de Megatravel, desde el servidor consumidor. Cada petición usa `Authorization: Bearer <token>`. El servidor admite el nombre de esquema sin distinguir mayúsculas y exige un único valor con token base64url de 43 caracteres sin relleno. La API carece de CORS. Si el framework deriva `HEAD` de `GET`, aplica los mismos controles y omite el cuerpo.
- Las respuestas con cuerpo JSON usan `Content-Type: application/json`. MTPE es un entero positivo de 32 bits. Fechas de salidas y vigencias usan `YYYY-MM-DD`. Los instantes de salida usan UTC con milisegundos y sufijo `Z`. Los importes son números JSON con la semántica y unidad de `ProgramJson` y del catálogo web.
- El enlace `canonicalUrl` es absoluto, con el origen HTTPS configurado en `NEXT_PUBLIC_SITE_URL` y la ruta `/programas/<codigo>-<slug>` de 007. Se usa el mismo título y normalizador que en la web. Si a una entrada publicada le falta el timestamp guardado de 007, la consulta que la utiliza falla con `503`.

## Listado

`GET /api/v1/programas`

| Parámetro | Contrato |
|---|---|
| `modificadosDesde` | Opcional. RFC 3339 con fecha, `T`, hora con segundos y zona `Z` o `±HH:MM`. Admite de 1 a 3 dígitos fraccionales y excluye segundos intercalares. El instante debe ser representable y corresponder a una fecha y hora válidas. Se normaliza a UTC y se incluye `lastModified >= modificadosDesde`. Para offsets positivos, codificar `+` como `%2B`. |
| `limite` | Opcional. Dígitos ASCII, entero de 1 a 100. Valor por defecto 50. |
| `cursor` | Opcional. Cadena opaca base64url de hasta 512 caracteres. El cliente la copia al continuar con el mismo límite efectivo y filtro normalizado. Omitir para empezar. |

`200`. Los resultados se ordenan por MTPE ascendente. El cursor vincula el último MTPE de la página, los parámetros efectivos y una huella del conjunto ordenado de resúmenes filtrados. El servidor verifica su formato, parámetros, posición y huella antes de continuar. Si el conjunto válido cambió, devuelve `409 CATALOG_CHANGED`. `nextCursor: null` indica fin del recorrido, incluido un catálogo vacío. La huella y el cursor se calculan solo sobre datos públicos.

```json
{
  "items": [
    {
      "code": 10038,
      "title": "Cusco y Valle Sagrado",
      "canonicalUrl": "https://viajes.example/programas/10038-cusco-y-valle-sagrado",
      "lastModified": "2026-12-14T14:25:30.123Z",
      "fromPrice": 699
    }
  ],
  "nextCursor": null
}
```

`items` siempre es un arreglo. `fromPrice` es `number | null`, con el mismo cálculo público que `ProgramJson`. Este ejemplo representa la última página.

## Detalle

`GET /api/v1/programas/<codigo>`

`<codigo>` se expresa en ASCII con 1 a 10 dígitos, sin ceros iniciales, y como máximo `2147483647`. El listado, la ficha y los enlaces canónicos comparten el mismo MTPE. La ficha solo incluye salidas vigentes según el criterio de la web pública y devuelve `404` si el programa no es elegible.

`200`. El objeto siempre incluye `code`, `title`, `canonicalUrl`, `lastModified` y `fromPrice` con el mismo contrato que el listado. Al omitir `secciones` incluye también todos los campos de la tabla. Con `?secciones=itinerario,precios`, incluye los cinco campos comunes y solo los campos de ambos bloques. Los bloques válidos se ordenan internamente según esta tabla para serializar la misma selección de forma determinista.

| Sección | Campos y tipos adicionales |
|---|---|
| `general` | `days`, `nights` números. `tier` en `estandar`, `confort`, `plus` o `null`. `zones`, `countries`, `airlines`, `cities` arreglos de texto. `flightLabel` en `Vuelo incluido`, `Vuelo no incluido` o `null`. `destination`, `origin`, `airRoute`, `bookingUrl`, `descriptionUrl`, `embedUrl`, `cruiseLine`, `relatedSubtitle` texto o `null`. `reel` objeto `{ url, caption }` o `null`, con `caption` texto o `null`. `newBadge` objeto `{ label, endsOn }` o `null`, con `endsOn` fecha o `null`. `cornerPromotion` promoción pública o `null`, la destacada en la esquina de la tarjeta. `cardPromotions` arreglo de promociones públicas. |
| `salidas` | `departures` arreglo de objetos con `date`, `returnDate`, `retirementDate` fechas. `priceDouble` número y `pricePrevious` número o `null`. `priceCondition` texto. `priority`, `quota` enteros o `null`. `lastSeats` booleano. `promotion` promoción pública o `null`. Se conserva el orden del serializador y `quota: null` para cupo oculto. |
| `precios` | `rates`, `supplements` arreglos de `{ label, amount }`, con importe numérico. `rateNotes`, `supplementNotes` arreglos de texto. |
| `itinerario` | `itinerary` arreglo de `{ day, title, body }`, con día numérico y título y cuerpo en texto plano. |
| `servicios` | `includes`, `excludes` arreglos de texto. |
| `condiciones` | `requirements`, `conditions` arreglos de texto. `legalNotice` texto o `null`. |
| `hoteles` | `hotels` arreglo de `{ country, city, hotel, category }` en texto y `hotelNotes` arreglo de texto. |
| `tours` | `optionalTours` arreglo de `{ name, body, amount, city, imageUrl }`, con nombre y cuerpo en texto, importe numérico o `null`, ciudad en texto o `null` e imagen HTTPS pública o `null`. |
| `medios` | `coverImage` objeto `{ url, alt }` o `null`, con portada principal y respaldo de la imagen de tarjeta. `gallery` arreglo ordenado de `{ url, alt }`. `itineraryPhotos` arreglo ordenado de `{ url, alt, caption }`. Se devuelve una `url` pública HTTPS por imagen en el tamaño almacenado por 010. `alt` es el texto alternativo y puede estar vacío. |
| `documentos` | `documents` objeto con `wordUrl`, `pdfUrl`, `socialContentUrl`, `conditionsUrl`, cada uno URL HTTPS absoluta o `null`. |

Una promoción pública tiene `label` y `color` de texto, `style` en `estandar`, `flash_sale` o `triple_incentivo`, y `design` en `generica`, `fiestas_patrias`, `semana_santa`, `crucero_mega`, `ano_nuevo` o `san_valentin`. Su identificador interno queda fuera. Las listas de secciones incluidas siempre son arreglos, con `[]` si están vacías. Las claves de secciones omitidas están ausentes. La proyección v1 selecciona los campos indicados, incluidos los de objetos anidados. Una ampliación futura de `ProgramJson` requiere revisar explícitamente el contrato público de v1.

Los documentos generados de [006](../006-documentos/spec.md) se enlazan en `/programas/<codigo>/descargables/{word,pdf,condiciones}`, con URL absoluta en el origen configurado. También se devuelven las URLs externas HTTPS ya publicadas. Los adjuntos subidos manualmente cuya URL R2 contiene el ID interno del programa devuelven `null`, al igual que los recursos no disponibles, retirados o cuya URL contiene un identificador interno conocido. El consumidor trata cada recurso como opcional y abre su URL publicada como una petición aparte.

`secciones` es una sola lista separada por comas, sin blancos ni valores repetidos. Una lista vacía, un nombre desconocido o duplicado, o un parámetro repetido produce `400`. Cada ruta acepta exclusivamente los parámetros indicados para ella.

```json
{
  "code": 10038,
  "title": "Cusco y Valle Sagrado",
  "canonicalUrl": "https://viajes.example/programas/10038-cusco-y-valle-sagrado",
  "lastModified": "2026-12-14T14:25:30.123Z",
  "fromPrice": 699,
  "itinerary": [{ "day": 1, "title": "Llegada", "body": "Traslado al hotel." }]
}
```

## Respuestas y caché

El servidor valida la configuración, comprueba el Bearer y su presupuesto, aplica la política de `Origin`, valida la petición y resuelve la elegibilidad antes de atender `If-None-Match`. En detalle, valida el MTPE antes de la query. El acceso a datos empieza después de estas comprobaciones de entrada. Un `304` consume presupuesto como cualquier otra consulta.

| HTTP | Código JSON | Condición |
|---|---|---|
| `200` | — | Listado o ficha disponibles. |
| `304` | — | Representación actual coincide con `If-None-Match`. Sin cuerpo. |
| `400` | `VALIDATION` | Query o cursor inválidos. |
| `401` | `UNAUTHORIZED` | Bearer ausente, malformado o inválido. `WWW-Authenticate: Bearer realm="programas"`. |
| `403` | `FORBIDDEN` | Bearer válido y `Origin` presente. |
| `404` | `NOT_FOUND` | MTPE inválido o programa inexistente, no publicado o sin salidas visibles. |
| `409` | `CATALOG_CHANGED` | El conjunto filtrado cambió durante un recorrido. Reiniciar sin cursor y conservar la vista anterior hasta completarlo. |
| `429` | `RATE_LIMITED` | Presupuesto agotado. `Retry-After` indica segundos enteros hasta reintentar, con mínimo 1. |
| `503` | `SERVICE_UNAVAILABLE` | Token o configuración de origen requeridos no disponibles o inválidos, o dato de timestamp de 007 ausente. |
| `500` | `INTERNAL_ERROR` | Fallo inesperado. |

El cuerpo de error sigue el sobre de [002](../002-modelo-contenido/api.md). `details` es un arreglo vacío en todos los casos de v1. Los valores recibidos quedan fuera del error.

```json
{ "error": { "code": "NOT_FOUND", "details": [] } }
```

- En `200` y `304`, enviar `Cache-Control: private, no-cache`, `Vary: Authorization, Origin` y `ETag`. El ETag débil se calcula con SHA-256 sobre el JSON determinista de la página con su cursor o del detalle con sus secciones. `If-None-Match` admite una lista de etiquetas con comparación débil y el comodín `*` conforme a HTTP. Los errores usan `Cache-Control: no-store`. [RFC 9110, §13.1.2](https://www.rfc-editor.org/rfc/rfc9110.html#section-13.1.2), [RFC 9111, §5.2](https://www.rfc-editor.org/rfc/rfc9111.html#section-5.2)
- El snapshot y los recursos públicos se cachean en servidor con los tags existentes. La caché se indexa por programa elegible para los recursos. La respuesta HTTP y los secretos quedan fuera de esa caché. El consumidor puede guardar el cuerpo de un `200` y revalidarlo con su ETag para la misma selección.

## Sincronización

1. **Inicio o conciliación diaria.** Recorrer sin `modificadosDesde` y conservar el último catálogo completo mientras llegan las páginas. Quitar los MTPE que falten solo al completar el recorrido. Revalidar todos los detalles de la colección con sus ETags, incluidos los de los resúmenes sin cambios. Si una ficha pasa a `404`, retirarla. Ante `409`, recomenzar el recorrido con los mismos parámetros.
2. **Entre conciliaciones.** Usar el encabezado HTTP `Date` de la primera página como marca del inicio de cada recorrido exitoso. Guardar esa marca solo cuando se completaron las páginas y se resolvieron las fichas del recorrido. En el siguiente, enviar `modificadosDesde` con la marca previa menos al menos dos minutos y deduplicar por MTPE. Si falta una marca válida, usar conciliación completa. Ante `429`, esperar `Retry-After` antes de reintentar.
3. **Semántica de cambios.** `lastModified` viene de los datos guardados de 007. El filtro indica coincidencias vigentes con ese timestamp. Bajas, vencimientos, ajustes de plantillas y cambios de medios o documentos pueden quedar fuera del incremental. La conciliación completa y la revalidación condicional son parte del flujo del consumidor.

## Operación

- **Credencial.** `PROGRAMS_API_TOKEN` contiene 32 bytes aleatorios en base64url sin relleno. `PROGRAMS_API_TOKEN_PREVIOUS` es opcional para rotación. Precargar los digests SHA-256 de ambos slots en servidor. Comparar en cada petición de formato válido ambos slots de longitud fija con `timingSafeEqual` antes de combinar resultados. Usar un digest de relleno para el slot anterior ausente e impedir su aceptación. No exponer el token en URLs, bundles, logs o mensajes. [Node.js `timingSafeEqual`](https://nodejs.org/docs/latest-v24.x/api/crypto.html#cryptotimingsafeequala-b), [RFC 6750, §2.1](https://www.rfc-editor.org/rfc/rfc6750.html#section-2.1)
- **Límite.** Dos contadores en memoria por proceso, con ventanas de 60 s y reloj monotónico. Compartir 120 solicitudes con credencial válida y 60 intentos sin credencial válida entre ambas rutas, cada grupo con su contador. Abrir una ventana con el primer intento del grupo al expirar la previa. Comprobar y consumir el presupuesto de forma síncrona antes de leer contenido. El reinicio del proceso reinicia las ventanas. Una segunda instancia requiere revisar caché y política de límites.
- **Rotación normal.** Generar el valor en el gestor de secretos. Configurar el nuevo como activo y el anterior en `PROGRAMS_API_TOKEN_PREVIOUS`. Tras desplegar, comprobar ambos en un GET autenticado desde servidor. Actualizar el consumidor, verificar su siguiente sincronización y eliminar la variable anterior dentro de 24 h. Comprobar el `401` de la anterior y el éxito de la nueva. Si se sospecha una filtración, sustituir la credencial y eliminar el slot anterior en el mismo despliegue, y actualizar el consumidor.
- **Registro.** Registrar ruta parametrizada, estado HTTP, duración y resultado de la consulta. Consultar en los logs del servicio la tasa de `5xx` y `429`. Mantener fuera cabeceras, tokens, URL entrante, query, cuerpos e IDs. Verificar también el drenaje de logs del despliegue y limitar las pruebas de carga a entornos autorizados.
