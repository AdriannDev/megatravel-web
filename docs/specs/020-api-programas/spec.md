# Spec 020 · API de programas para terceros

**Estado:** aprobada por el responsable (2026-12-14; preguntas 1–5 resueltas en D6). Actualizada al catálogo vigente el 2026-12-18 (D7).

## 1. Objetivo

Otra web de la misma agencia, cuyo desarrollo se prevé en aproximadamente un mes, podrá publicar y mantener sus programas a partir del catálogo de Megatravel. Su servidor consulta un listado y recupera cada ficha por código MTPE. El consumidor puede retirar de su web los programas que dejen de estar disponibles. RF-73 tiene prioridad Could (v1).

## 2. Alcance

- Dos consultas HTTPS versionadas, de solo lectura, entre servidores y con credencial de despliegue. El contrato de integración está en [api.md](api.md).
- El listado y el detalle aplican la elegibilidad del catálogo web. La API entrega texto, importes y enlaces que ya tienen uso público en la ficha o en su exportación de 002.
- La web consumidora gestiona su publicación, almacenamiento, frecuencia y retiradas. Quedan fuera webhooks, credenciales por consumidor, pantallas CMS y sincronización inversa. Si se necesitan claves administrables por consumidor, se evalúan en una ampliación de 008.
- 003 aplazó el listado sin versión `GET /api/programas` por RF-50 (chatbot). RF-73 tiene consumidor y contrato propios. [Spec 003](../003-web-listado-programas/spec.md)

## 3. Reglas de negocio

| ID | Regla |
|---|---|
| B1 | Ambos GET verifican un Bearer de despliegue antes de acceder al contenido. La única instancia aplica un presupuesto compartido a las dos rutas. La operación admite rotar la credencial con una ventana breve de solapamiento. |
| B2 | `GET /api/v1/programas` pagina por MTPE ascendente y devuelve código, título, enlace canónico, fecha de modificación y precio desde. El filtro temporal inclusivo sirve para sincronización incremental. La conciliación completa detecta bajas y cambios públicos que el timestamp aún no representa. |
| B3 | `GET /api/v1/programas/<codigo>` entrega los campos públicos actuales de `ProgramJson`, más URL canónica, fecha de modificación, portada, galería y enlaces de 006. MTPE es la única identidad de negocio. La selección opcional por secciones mantiene los cinco campos del listado. |
| B4 | Solo se entrega un programa publicado y visible en el catálogo. Cuenta una salida publicada, con cupo positivo y vigente hasta su fecha de retirada inclusive en la zona horaria de la web. La proyección conserva `quota: null` para cupo oculto y excluye borradores, Operaciones, auditoría, identificadores internos y versiones. |
| B5 | La consulta reutiliza el snapshot publicado y las invalidaciones existentes. La respuesta autenticada se revalida mediante ETag sin almacenarse en cachés compartidas. Los errores usan el sobre de 002 y los registros excluyen credenciales y contenido. |

## 4. Criterios de aceptación

### R1 · Acceso, límites y rotación (B1)

- Para ambas rutas, una credencial ausente, malformada o inválida produce `401` con `WWW-Authenticate`. Un Bearer válido con cabecera `Origin`, incluso `null`, produce `403`. Ninguna respuesta habilita CORS. Un entorno sin configuración válida falla cerrado con `503`.
- Las comparaciones usan digests de longitud fija y `timingSafeEqual`. Después de agotar 120 solicitudes autenticadas o 60 intentos sin credencial válida en una ventana de 60 s por proceso y grupo, la siguiente del grupo recibe `429` y `Retry-After` en segundos. Ambos Bearer válidos comparten el mismo grupo durante la rotación. Los rechazos de acceso o límite no consultan la BD.
- La prueba de rotación confirma aceptación simultánea temporal, aceptación de la nueva clave y `401` de la anterior tras retirarla. [Protocolo y operación](api.md#operación)

### R2 · Listado, paginación y filtro (B2, B4)

- Un catálogo vacío o un filtro sin coincidencias devuelve `200` con `items: []` y `nextCursor: null`. El límite predeterminado es 50 y el máximo, 100. Con más resultados que `limite`, las páginas de un conjunto estable devuelven cada MTPE una sola vez, en orden numérico. Un cambio en el conjunto filtrado entre páginas devuelve `409` y el consumidor reinicia el recorrido.
- `modificadosDesde` incluye coincidencias exactas al milisegundo y trata como equivalentes los offsets que representan el mismo instante. Fechas imposibles, parámetros repetidos, límites fuera del rango y cursores inválidos devuelven `400`. El precio y los candidatos coinciden con el snapshot web.
- Una prueba de conciliación simula una retirada y una edición de contenido público sin cambio en `lastModified`. La comparación de un listado completo elimina el MTPE retirado. La revalidación de los detalles descubre la edición.

### R3 · Ficha y proyección pública (B3, B4)

- El código malformado, inexistente, borrador, retirado o sin salidas que cumplan la elegibilidad produce `404`. Si quedan otras salidas vigentes, la ficha conserva el programa y omite la salida vencida. La prueba incluye el cambio de día local aunque el cron siga pendiente.
- Una ficha completa cumple los campos y tipos de [api.md](api.md#detalle). Una consulta por `secciones` devuelve solo los bloques pedidos y los cinco campos comunes. Secciones inválidas devuelven `400`. La prueba verifica las imágenes en su tamaño almacenado con `alt`, los enlaces de documentos generados y externos de 006 y el valor `null` para adjuntos subidos manualmente cuya URL contiene el ID interno. Los campos privados no aparecen ni con la selección completa.
- El enlace canónico coincide con el de 007 y usa el origen de despliegue aprobado aun si llega un `Host` distinto. `lastModified` es la proyección de los timestamps guardados de 007. La ausencia de origen HTTPS válido produce `503`.

### R4 · Revalidación y errores (B5)

- Una segunda consulta autenticada con el ETag vigente devuelve `304` sin cuerpo. Si cambia la representación solicitada, devuelve `200` con otro ETag. Se comprueban cambios sin timestamp nuevo, proyección por secciones, retiro, límite y credencial inválida con `If-None-Match` presente.
- `200` y `304` incluyen `Cache-Control: private, no-cache`, `Vary: Authorization, Origin` y ETag. Los errores conservan `{ "error": { "code": "…", "details": [] } }` y `Cache-Control: no-store`. Los `5xx` omiten detalles internos. [API 002](../002-modelo-contenido/api.md)

### R5 · Presupuesto y evidencia en una instancia (B5)

- En modo producción con una instancia, 300 programas y 20 salidas por programa, calentar ambos cargadores. Medir 100 solicitudes por ruta en ventanas que respeten R1, con un cliente y sin contar el calentamiento. Los objetivos de p95 en servidor son ≤ 150 ms para un listado `200` de 100 filas y ≤ 250 ms para un detalle completo `200`. Objetivo del listado de 100 filas ≤ 64 KiB sin compresión con datos sintéticos representativos.
- En caliente, cero consultas a BD para listado y detalle repetido. En frío, usar la lectura agrupada del snapshot y, solo para el detalle elegible que pida recursos, hasta seis consultas adicionales: identidad publicada, medios, descargables, y tours propios, compartidos y sus imágenes. No se descargan imágenes ni se generan documentos durante los GET de JSON.
- Registrar ruta parametrizada, estado, duración y resultado. Verificar que `401`, `403`, `429` y `5xx` se pueden contar en los logs del servicio sin conservar credenciales, cabeceras, URL entrante, cuerpo ni códigos MTPE. Medir ráfagas rechazadas por separado.

## 5. Diseño y dependencias

- **Catálogo y detalle.** El listado se deriva de `loadPublishedCatalogSnapshot`. Para el detalle, usar el `ProgramJson` ya serializado en la entrada elegible. Si pide medios, documentos o tours, resolver por MTPE la identidad interna del programa publicado y llamar a `getProgramMedia`, `getPublicProgramDownloads` o `listProgramTours` según corresponda. Para descargas, pasar a este último el contexto público del snapshot. Reutilizar `PUBLIC_CATALOG_TAG`, `programTag(code)` y un máximo de 60 s de caché de datos. El `getPublishedProgramJson` de 002 conserva su cargador propio y su criterio histórico de detalle.
- **Interfaz de 007.** `develop` ya contiene `buildPublicProgramPath(code, title)`, `getPublicSiteOrigin()` y `CatalogEntry.lastModified?: Date` (`3c61ffa`). El cargador publicado rellena el campo en cada entrada. `lastModified` es el máximo de `updatedAt` del programa y de sus salidas disponibles. Plantillas, promociones, medios, adjuntos y cambios por vigencia pueden alterar el resultado sin subir ese valor, que incluso puede bajar al desaparecer una salida. El ETag de la representación y la conciliación completa cubren estos casos.
- **Alternativas.** El diseño combina snapshot y lectura acotada de recursos. Una consulta completa independiente duplicaría la selección pública. Un registro persistido de cambios daría bajas incrementales y marcas monotónicas, con escrituras y migración fuera del alcance de 020. Las rutas aplican autorización local porque el `src/proxy.ts` actual cubre CMS y rutas de ficha pública.
- **Migraciones y dependencias.** Ninguna. Usar Route Handlers y `node:crypto`. Reutilizar las URLs públicas de [006](../006-documentos/spec.md) y [010](../010-medios-blog/spec.md) según D6.

## 6. No debe cambiar

- `GET /api/programas/<codigo>` de 002 R15 conserva URL, acceso, requisitos de publicación, formato, caché y códigos actuales. RF-50 y el listado sin versión siguen aplazados. [Spec 002](../002-modelo-contenido/spec.md)
- Se conservan canonicals, sitemap, filtros, tarjetas, detalle y descargas de la web pública, incluidos sus controles de vigencia. También se conservan permisos CMS, auditoría, retirada automática y adjuntos privados de Operaciones.
- Producción y `main` siguen sujetos al Board. RF-73 puede publicarse después de v1 si 007 o esta integración siguen pendientes.

## 7. Preguntas al responsable

Ninguna: resueltas en D6.

## 8. Decisiones

- **D1 (responsable, 2026-12-14) · Consumidor.** Otra web de la misma agencia publicará programas automáticamente desde su servidor, con desarrollo previsto en aproximadamente un mes. Su navegador no llama a esta API.
- **D2 (responsable, 2026-12-14) · Acceso.** Bearer en variable de despliegue, comparación en tiempo constante y límite de peticiones para proteger la instancia única. Las claves por consumidor quedan como opción futura de 008.
- **D3 (responsable, 2026-12-14) · Contrato.** Dos GET versionados y de solo lectura. Lista con resumen, filtro incremental y paginación según necesidad. Ficha con `ProgramJson`, enlaces e imágenes públicas y selección opcional de secciones.
- **D4 (responsable, 2026-12-14) · Datos y compatibilidad.** Solo datos ya públicos, MTPE como identidad, con exclusión de cupos privados, borradores, Operaciones, auditoría, IDs y versiones. Se mantiene R15 de 002.
- **D5 (responsable, 2026-12-14) · Secuencia.** Objetivo v1 sin bloquear el lanzamiento. 007 aporta los enlaces canónicos y la proyección del timestamp guardado.
- **D6 (responsable, 2026-12-14) · Aprobación de la spec y cierre de Q1–Q5.** Se acepta la opción A en las cinco preguntas.
  - **Q1.** Paginación por cursor, con 50 resultados por defecto y máximo 100. Decisión operativa del orquestador aceptada por delegación del responsable.
  - **Q2.** Solo salidas vigentes, con el mismo criterio que la web pública.
  - **Q3.** Una URL pública por imagen en el tamaño almacenado, con su texto alternativo `alt`.
  - **Q4.** `secciones` es opcional en v1. Si se omite, se devuelve la ficha completa.
  - **Q5.** En v1, los adjuntos subidos manualmente cuya URL contiene el ID interno del programa devuelven `null`. Se entregan los enlaces de documentos generados y los enlaces externos publicados de 006.
- **D7 (integración, 2026-12-18) · Catálogo vigente.** Los cambios de 021, 024 y 025 sustituyen datos del contrato aprobado y todavía no hay consumidor.
  - `category` desaparece con la categoría de programa y entra `tier`. `flightLabel` pasa a sus dos valores fijos.
  - Las promociones añaden `design` y el estilo `triple_incentivo`, pierden `cinta` y omiten su `id` interno. Entra `cornerPromotion`.
  - Los tours añaden `city` e `imageUrl`, y los medios añaden `itineraryPhotos`, ya visibles en la ficha.
  - Las fotos de pasajeros quedan fuera de v1, porque muestran a personas y su uso en otra web necesita una decisión aparte.
