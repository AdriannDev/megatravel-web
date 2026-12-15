# Spec 020 · API de programas para terceros

**Estado:** borrador. Decisiones D1–D5 del responsable (2026-12-14). Pendiente de aprobación de §7.

## 1. Objetivo

La web de otra agencia, cuyo desarrollo se prevé en aproximadamente un mes, podrá publicar y mantener sus programas a partir del catálogo de Megatravel. Su servidor consulta un listado y recupera cada ficha por código MTPE. El consumidor puede retirar de su web los programas que dejen de estar disponibles. RF-73 propuesto, prioridad Could (v1).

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

- Un catálogo vacío o un filtro sin coincidencias devuelve `200` con `items: []` y `nextCursor: null`. Con más resultados que `limite`, las páginas de un conjunto estable devuelven cada MTPE una sola vez, en orden numérico. Un cambio en el conjunto filtrado entre páginas devuelve `409` y el consumidor reinicia el recorrido.
- `modificadosDesde` incluye coincidencias exactas al milisegundo y trata como equivalentes los offsets que representan el mismo instante. Fechas imposibles, parámetros repetidos, límites fuera del rango y cursores inválidos devuelven `400`. El precio y los candidatos coinciden con el snapshot web.
- Una prueba de conciliación simula una retirada y una edición de contenido público sin cambio en `lastModified`. La comparación de un listado completo elimina el MTPE retirado. La revalidación de los detalles descubre la edición.

### R3 · Ficha y proyección pública (B3, B4)

- El código malformado, inexistente, borrador, retirado o sin salidas que cumplan la elegibilidad produce `404`. Si quedan otras salidas vigentes, la ficha conserva el programa y omite la salida vencida. La prueba incluye el cambio de día local aunque el cron siga pendiente.
- Una ficha completa cumple los campos y tipos de [api.md](api.md#detalle). Una consulta por `secciones` devuelve solo los bloques pedidos y los cinco campos comunes. Secciones inválidas devuelven `400`. Los enlaces de 006 y los de portada y galería se verifican con datos sintéticos, incluida la exclusión de una clave R2 con un ID de BD en el caso de Q5. Los campos privados no aparecen ni con la selección completa.
- El enlace canónico coincide con el de 007 y usa el origen de despliegue aprobado aun si llega un `Host` distinto. `lastModified` es la proyección de los timestamps guardados de 007. La ausencia de origen HTTPS válido produce `503`.

### R4 · Revalidación y errores (B5)

- Una segunda consulta autenticada con el ETag vigente devuelve `304` sin cuerpo. Si cambia la representación solicitada, devuelve `200` con otro ETag. Se comprueban cambios sin timestamp nuevo, proyección por secciones, retiro, límite y credencial inválida con `If-None-Match` presente.
- `200` y `304` incluyen `Cache-Control: private, no-cache`, `Vary: Authorization, Origin` y ETag. Los errores conservan `{ "error": { "code": "…", "details": [] } }` y `Cache-Control: no-store`. Los `5xx` omiten detalles internos. [API 002](../002-modelo-contenido/api.md)

### R5 · Presupuesto y evidencia en una instancia (B5)

- En modo producción con una instancia, 300 programas y 20 salidas por programa, calentar ambos cargadores. Medir 100 solicitudes por ruta en ventanas que respeten R1, con un cliente y sin contar el calentamiento. Objetivos propuestos de p95 en servidor: listado `200` de 100 filas ≤ 150 ms y detalle completo `200` ≤ 250 ms. Objetivo del listado de 100 filas ≤ 64 KiB sin compresión con datos sintéticos representativos.
- En caliente, cero consultas a BD para listado y detalle repetido. En frío, usar la lectura agrupada del snapshot y, solo para el detalle elegible que pida recursos, hasta tres consultas adicionales: identidad publicada, medios y descargables. No se descargan imágenes ni se generan documentos durante los GET de JSON.
- Registrar ruta parametrizada, estado, duración y resultado. Verificar que `401`, `403`, `429` y `5xx` se pueden contar en los logs del servicio sin conservar credenciales, cabeceras, URL entrante, cuerpo ni códigos MTPE. Medir ráfagas rechazadas por separado.

## 5. Diseño y dependencias

- **Catálogo y detalle.** El listado se deriva de `loadPublishedCatalogSnapshot`. Para el detalle, usar el `ProgramJson` ya serializado en la entrada elegible. Si pide medios o documentos, resolver por MTPE la identidad interna del programa publicado y llamar a `getProgramMedia` o `getPublicProgramDownloads` según corresponda. Para descargas, pasar a este último el contexto público del snapshot. Reutilizar `PUBLIC_CATALOG_TAG`, `programTag(code)` y un máximo de 60 s de caché de datos. El `getPublishedProgramJson` de 002 conserva su cargador propio y su criterio histórico de detalle.
- **Interfaz de 007.** La rama `feat/007-seo-analitica` ya contiene `buildPublicProgramPath(code, title)`, `getPublicSiteOrigin()` y `CatalogEntry.lastModified?: Date` en `640a602`. El cargador publicado rellena el campo en cada entrada. Confirmar esas interfaces al integrarse 007 en `develop`. `lastModified` es el máximo de `updatedAt` del programa y de sus salidas disponibles. Plantillas, promociones, medios, adjuntos y cambios por vigencia pueden alterar el resultado sin subir ese valor, que incluso puede bajar al desaparecer una salida. El ETag de la representación y la conciliación completa cubren estos casos.
- **Alternativas.** Se propone combinar snapshot y lectura acotada de recursos. Una consulta completa independiente duplicaría la selección pública. Un registro persistido de cambios daría bajas incrementales y marcas monotónicas, con escrituras y migración fuera de este borrador. Las rutas aplican autorización local porque el `src/proxy.ts` actual cubre CMS y rutas de ficha pública.
- **Migraciones y dependencias.** Ninguna propuesta. Usar Route Handlers y `node:crypto`. Reutilizar las URLs públicas de [006](../006-documentos/spec.md) y [010](../010-medios-blog/spec.md), sujeto a Q5.

## 6. No debe cambiar

- `GET /api/programas/<codigo>` de 002 R15 conserva URL, acceso, requisitos de publicación, formato, caché y códigos actuales. RF-50 y el listado sin versión siguen aplazados. [Spec 002](../002-modelo-contenido/spec.md)
- Se conservan canonicals, sitemap, filtros, tarjetas, detalle y descargas de la web pública, incluidos sus controles de vigencia. También se conservan permisos CMS, auditoría, retirada automática y adjuntos privados de Operaciones.
- Producción y `main` siguen sujetos al Board. RF-73 puede publicarse después de v1 si 007 o esta integración siguen pendientes.

## 7. Preguntas al responsable

| ID | Opciones y recomendación |
|---|---|
| Q1 | A. Cursor de 50 por defecto, hasta 100. B. Página fija de 100. **Recomendada A** para ajustar tamaño sin perder un orden estable y detectar cambios entre páginas. |
| Q2 | A. Solo salidas vigentes con el mismo corte que la web. B. Incluir salidas vencidas como histórico, lo que exigiría ampliar la regla de datos públicos. **Recomendada A** para evitar publicar inventario retirado. |
| Q3 | A. Una URL pública por imagen en el formato/tamaño ya almacenado, con su `alt`. B. Añadir tamaños alternativos al contrato. **Recomendada A** para reaprovechar 010 y dejar el redimensionamiento en el consumidor. |
| Q4 | A. `secciones` opcional en v1 con un conjunto fijo. B. Entregar solo ficha completa en v1 y medir demanda. **Recomendada A** para permitir que la web consumidora pida solo los bloques que usa. |
| Q5 | A. Entregar los enlaces de 006 libres de IDs de BD y devolver `null` para archivos subidos con ID embebido en su URL. B. Habilitar enlaces públicos opacos para esos adjuntos en una ampliación de 006/010. **Recomendada A** para v1. Las rutas R2 actuales de adjuntos subidos incluyen el UUID interno del programa. B es necesaria si todos esos enlaces son obligatorios desde el primer día. |

## 8. Decisiones

- **D1 (responsable, 2026-12-14) · Consumidor.** Otra agencia publicará programas automáticamente desde su servidor, con desarrollo previsto en aproximadamente un mes. Su navegador no llama a esta API.
- **D2 (responsable, 2026-12-14) · Acceso.** Bearer en variable de despliegue, comparación en tiempo constante y límite de peticiones para proteger la instancia única. Las claves por consumidor quedan como opción futura de 008.
- **D3 (responsable, 2026-12-14) · Contrato.** Dos GET versionados y de solo lectura. Lista con resumen, filtro incremental y paginación según necesidad. Ficha con `ProgramJson`, enlaces e imágenes públicas y selección opcional de secciones.
- **D4 (responsable, 2026-12-14) · Datos y compatibilidad.** Solo datos ya públicos, MTPE como identidad, con exclusión de cupos privados, borradores, Operaciones, auditoría, IDs y versiones. Se mantiene R15 de 002.
- **D5 (responsable, 2026-12-14) · Secuencia.** Objetivo v1 sin bloquear el lanzamiento. 007 aporta los enlaces canónicos y la proyección del timestamp guardado.
