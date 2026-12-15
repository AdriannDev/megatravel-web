# Spec 021 · Ajustes de ficha, catálogo y CMS

**Estado:** aprobada por el responsable el 2026-12-15 · **Prioridad:** Must · **Fecha:** 2026-12-15

**Base:** `develop` · **Referencias:** [Requisitos](../../producto/requisitos.md), [UX](ux.md), [plan](../../superpowers/plans/2026-12-15-021-ajustes-ficha-catalogo-cms.md), [ADR-013](../../arquitectura/adr/ADR-013-banderas-iso2.md).

## Objetivo y alcance

Facilitar la consulta de programas y salidas en la web, corregir dos flujos de configuración y alinear ficha, catálogos, importaciones y JSON con los campos que usa Producto. La web cubre móvil y escritorio. El CMS cubre escritorio.

## Decisiones del responsable

- El recurso admite YouTube, Instagram, TikTok, Facebook y Vimeo mediante el reproductor o embed oficial. El CMS rechaza HTML e iframes libres.
- Las banderas son automáticas por ISO 3166-1 alpha-2 y se sirven desde la web. El editor sube logos de aerolíneas en Catálogos y conserva `logo_key`.
- Se elimina la categoría de programa con su referencia y catálogo donde existan. La categoría de hotel se mantiene.
- Título de programa, países y ciudades se guardan con formato título y muestran antes el resultado.
- Destino es texto libre con la primera ciudad o país visitado. Carece de catálogo maestro y filtro. La etiqueta de vuelo tiene exactamente dos valores seleccionables: «Vuelo incluido» y «Vuelo no incluido».
- Orden actualizado el 2026-12-15. Tras la carga inicial de 011 en `develop` como borradores, integrar los PR independientes de la ola A (R1, R2, R3 y R8) antes del PR de migración de la ola B. 007 y 020 siguen en espera y fuera de `develop`.

## Requisitos y aceptación

| Punto | Requisito | Aceptación |
|---|---|---|
| 1 | **R1 · Galería del hero** (RF-06, RF-37, RF-74) | Anterior/siguiente cambian la imagen o medio activo sobre el hero sin ocultar texto ni acciones. Pulsar una miniatura actualiza el hero y la selección. Hay navegación y anuncio por teclado y lector, control táctil de 44 × 44 px y chevrones sin fondo ni círculo con contraste en fotos claras y oscuras. Con un medio se omiten flechas. El cambio manual mantiene el foco y jamás inicia reproducción. Galería y Experiencias prescinden de la ampliación. Las fotos de Experiencias dejan de ser botones y se mantienen el movimiento de la tira, la pausa y el desplazamiento por teclado. |
| 2 | **R2 · Recurso visual** (RF-30, RF-56, RNF-15) | En «Incluye / No incluye», el recurso elegido en el bloque 4 queda centrado en ambos ejes. En móvil aparece bajo las listas. TikTok, Instagram, YouTube y Facebook tienen tarjetas verticales propias. Vimeo conserva su formato. Solo una acción explícita sobre la portada o el botón monta el reproductor oficial en esa instancia. Probar YouTube corto, normal y Shorts, publicaciones/reels admitidos de Instagram, video de TikTok y Facebook, y video de Vimeo. Sin clic no hay iframe, script ni solicitudes al proveedor. Foto, MP4 controlado y oculto se pueden seleccionar y guardar. La portada ofrece acceso a la publicación en otra pestaña. No hay texto ni controles bajo la tarjeta. El servidor vuelve a validar entradas. |
| 3 | **R3 · Documentos y enlaces** (RF-14, RF-40 a RF-42, RF-54 a RF-55, RF-75) | Word, PDF, condiciones adjuntas, contenido digital, enlaces externos y CTA que abren recursos de ficha o tarjeta abren con `target="_blank" rel="noopener noreferrer"`, incluidos los enlaces a descargas del propio sitio. Se mantienen URL, tipo de descarga y nombre de archivo. Anclas internas, navegación entre pantallas, acciones de formulario, copiar, imprimir, compartir nativo, correo y teléfono conservan su comportamiento. |
| 4 | **R4 · Países y aerolíneas** (RF-06, RF-67) | ISO2 válido y disponible produce un SVG local en la ficha, tarjetas del catálogo/CMS y tablas o listas de las superficies afectadas donde aparece el país. El logo de aerolínea guardado en Catálogos acompaña el nombre en los mismos casos aplicables, incluidos listados de salidas y Operaciones. Con código o imagen ausente, desconocida o fallida, el nombre sigue visible y la fila conserva su tamaño. QA comprueba ausencia de hotlink y que las primeras imágenes críticas conservan prioridad. |
| 5 | **R5 · Rango de salidas** (RF-03, RF-04, RNF-14) | GET con `desde` y `hasta` en `YYYY-MM-DD`. Cada extremo es opcional e inclusivo, se comparan fechas civiles de Lima y fechas de salida vigentes según RF-20 a RF-22. Con ambos vacíos se conserva el listado. Días imposibles se rechazan y un rango invertido muestra error. El filtro combina por AND con los actuales, se comparte por URL, reinicia paginación al cambiar y conserva los otros filtros al limpiarlo. Se prueban límites, solo un extremo, mes y día aplicados a la misma salida, cupo cero, retirada y estado vacío. |
| 6 | **R6 · Retirar categoría de programa** (RF-03, RF-30, RF-43, RF-67, RNF-04) | Sin campo, catálogo, filtro, término indexado por esa columna, escritura ni propiedad `data.category` en JSON 002. Tras verificar el respaldo y sus conteos, tampoco quedan columna, FK ni tabla obsoleta. La plantilla CSV nueva omite `categoria`. Un CSV antiguo con esa cabecera, incluso vacía, recibe un error accionable antes de emitir un token de confirmación. La categoría de hotel conserva datos, editor, filtros, documentos y JSON. |
| 7 | **R7 · Formato título** (RF-02, RF-30, RF-43 a RF-44, RF-67, RF-76) | Alta rápida, editor general, Catálogos de países/ciudades y previsualización de CSV y Word muestran el mismo resultado que aplica el servidor al escribir. Editar un campo ajeno o clonar datos sin editar mantiene las grafías previas. Probar los ejemplos, las excepciones a la capitalización y la idempotencia. |
| 8 | **R8 · WhatsApp comercial** (RF-14, RF-60, RNF-06, RNF-07) | El Administrador puede pegar un número internacional o un enlace admitido y ver los dígitos que se guardarán. Se aceptan el prefijo `00` y los espacios e invisibles de pegado. Se rechazan otros enlaces y entradas de nueve dígitos o menos tras normalizar, con un mensaje junto al campo. Guardar, recargar y borrar conserva permisos, versión, auditoría e invalidación de caché. El enlace público usa el número válido y el mensaje del programa. |
| 9 | **R9 · Destino libre** (RF-03, RF-30, RF-43 a RF-44, RF-67, RNF-04) | Antes del retiro del maestro, el valor referenciado se copia por ID al texto del programa, en todos los estados. En el CMS puede teclearse, reemplazarse o dejarse vacío. Word y CSV previsualizan el texto. El JSON 002 mantiene `data.destination` como texto o `null`. La búsqueda general puede encontrar el texto y no hay faceta de destino. Los programas conservan la zona efectiva cuando dependían del fallback legado. |
| 10 | **R10 · Etiqueta de vuelo** (RF-30, RF-77, RNF-04) | El selector y el servidor solo admiten las dos etiquetas exactas como valores. La ausencia viaja como `null` y se omite en la ficha. Se previsualizan las conversiones inequívocas y todos los textos dudosos quedan en el informe de revisión. No se deduce una etiqueta por aerolínea, itinerario o presencia de un vuelo. El JSON expone el valor tipado o `null`. |
| Auditoría de rendimiento | **R11 · No regresión de LCP móvil** (RNF-08) | La mediana de LCP posterior no supera la línea base en `/` ni en una ficha representativa. Por ruta y medición, hacer cinco corridas en móvil 4G con caché de navegador fría, conservando entorno, datos, perfil y ubicación. Registrar valores individuales, medianas, TTFB, elemento LCP y cascada. |

### R2 · Publicación y portada del bloque 4

En la ficha y en el bloque 4, las tarjetas muestran el símbolo de la agencia, la cuenta del enlace o la del perfil de la red y el título del programa. Si el perfil no tiene un nombre de usuario en la URL se usa «Megatravel Perú». Las acciones sociales son decorativas, sin cifras, fechas ni insignias. Instagram y Facebook presentan cabecera, portada y pie. Instagram enlaza también al perfil de la agencia. En TikTok y YouTube, la marca superior enlaza a la publicación.

El botón de reproducción describe la conexión para lectores de pantalla. Al activarlo se anuncia la carga y el reproductor oficial sustituye la tarjeta completa, recibe el foco y conserva el espacio reservado. El video horizontal se centra sobre negro. Si hay un error o pasan 15 segundos sin carga, vuelve la tarjeta con el mensaje sobre la portada, el foco en el botón para reintentar y el enlace externo disponible.

La primera portada disponible gana. Se prueba la foto del bloque 4, la miniatura pública de YouTube, la imagen principal, la primera foto de galería y la tarjeta. Si todas fallan, queda el fondo azul marino. Para Shorts se empieza por `oardefault.jpg`. A continuación, o desde el inicio en videos horizontales, se intenta `maxresdefault.jpg` y después `hqdefault.jpg`. Solo el servidor solicita estas imágenes por HTTPS a `i.ytimg.com/vi/**`. Las demás redes no se consultan para obtener portadas.

En modo Enlace, elegir, cambiar o quitar «Portada (opcional)» guarda el vínculo y el slot `visual` en una transacción con la versión vigente. Imagen conserva sus proporciones y limpia el enlace. Video subido mantiene los controles nativos del MP4. Ocultar desvincula el recurso sin borrar el archivo de la biblioteca. Para enlaces anteriores fuera de la lista, conservar el valor para corregirlo y ofrecer salida solo si la navegación es segura. El permiso por recurso termina al salir, cambiar el recurso o revocar el permiso.

Cuando se retome `feat/007-seo-analitica`, integrar el control de preferencias de 007 con la activación por recurso de 021 en una sola fachada. Si la preferencia está denegada, conservar la fachada, el enlace y el acceso a preferencias. Revocar el permiso desmonta lo cargado. Revisar allí el efecto de nuevas redes sobre scripts, iframes y política de proveedores. Revalidar metadatos, ruta canónica, sitemap y JSON-LD con título actualizado, mismo código MTPE e identidad del programa, sin tomar la categoría, el destino o la etiqueta antiguos como datos obligatorios.

### Diagnóstico de R8 · Causa confirmada por el responsable

El responsable confirmó que pega el enlace completo que entrega el CRM, con la forma `https://api.whatsapp.com/send?phone=<dígitos>&text=<mensaje>`. [La validación](../../../src/lib/content/settings.ts#L44) acepta solo el número, con `+` opcional y separadores ASCII concretos, por lo que rechaza la URL. También acepta números de 7–9 dígitos como si fueran internacionales. [El generador público](../../../src/lib/content/format.ts#L49) los usa tal cual en `wa.me` y el número local de nueve dígitos sin prefijo genera un enlace que no funciona. [El formulario](../../../src/app/admin/administracion/_administracion/settings.tsx#L56) muestra un error general y [la acción](../../../src/app/admin/catalogos/actions.ts#L38) pasa la entrada al servicio con su versión.

**Entrada y guardado.** Aceptar un número con código de país o una URL HTTPS con host exacto `api.whatsapp.com` o `web.whatsapp.com`, ruta `/send` y un único parámetro `phone`, o con host exacto `wa.me` y los dígitos en el único segmento de ruta. Rechazar las demás URL, incluidos subdominios, nombres parecidos y HTTP. Quitar los espacios Unicode e invisibles de pegado al reconocer la entrada y el número. En un número pegado directamente, admitir los separadores actuales y un prefijo `+` o `00`. Guardar 10–15 dígitos ASCII con primer dígito distinto de cero tras retirar el prefijo. Para nueve dígitos o menos, pedir el código de país sin inferirlo. Una entrada vacía por acción del editor borra el valor. Validar en servidor con la misma regla de la vista previa.

**Mensaje y CRM.** Del enlace se extrae solo el número. Se descarta `text` y la web conserva su mensaje por programa y la fecha cuando corresponde. Por ejemplo, `https://api.whatsapp.com/send?phone=10000000000&text=EJEMPLO` muestra `10000000000` como valor a guardar. El ejemplo es sintético y no se utiliza para iniciar conversaciones. El CRM recibe las conversaciones de ese número y su API queda fuera del cambio. Probar guardado, recarga, borrado y el enlace renderizado con datos sintéticos. Un valor legado con formato inválido requiere corrección en el CMS antes de generar el enlace de cotización. Mantener permisos, versión, invalidación de caché y auditoría por nombre de campo.

### R5 · Fechas y composición

Reutilizar la misma regla de salida pública que aplica el catálogo. Una fecha igual al retiro sigue vigente si cumple el resto de la regla. Ejemplo: con ambos extremos iguales solo coinciden salidas de ese día. El mes restringe la misma salida que el rango. País, zona, aerolínea, hotel, naviera y crucero conservan su predicado de catálogo. Las promociones se evalúan según el contrato vigente del listado y conservan su semántica. La URL inválida conserva los valores introducidos para corregirlos, devuelve estado de validación y no aplica el rango inválido. Los demás filtros siguen activos. La página ofrece limpiar solo el rango.

### R7 · Regla de escritura

1. Recortar extremos, reducir separadores de espacio a un espacio y componer Unicode NFC. Conservar signos, números, guiones y apóstrofos rectos o tipográficos. Guiones y apóstrofos delimitan subpalabras.
2. Mantener en mayúsculas los números romanos canónicos de palabra completa (`II`, `III`, `IV`), mediante la representación estándar de I a MMMCMXCIX. Tratar las formas ambiguas `DI`, `MI`, `MIX`, `VI` y las de un solo carácter como palabras ordinarias salvo después de un indicador de secuencia (`parte`, `tomo`, `volumen`, `edición`, `capítulo`) o de una marca revisada. Así, `MI VIAJE` da `Mi Viaje` y `PARTE VI` da `Parte VI`. Una coincidencia parcial o una secuencia no canónica sigue la regla general.
3. Mantener en mayúsculas las siglas o marcas revisadas por coincidencia completa (`MTPE`, `IATA`, `UNESCO`, `MSC`, `EXA`). En paréntesis, mantener en mayúsculas los códigos de tres letras ASCII aislados o separados por `/` cuando todo el contenido tiene esa forma, como `(SEL)` y `(MAD/MAD)`. Los conectores reconocidos siguen su regla habitual.
4. Pasar las demás palabras a minúsculas en español y capitalizar la primera letra. La `İ` turca pasa a `i` sin la marca combinante de punto y se elimina ese punto redundante de `i` si ya venía descompuesto. Conservar los demás diacríticos y componer la salida en NFC. Tras un número unido a un sufijo de letras, el sufijo queda en minúsculas (`4NTS` → `4nts`).
5. Mantener en minúscula los conectores interiores `a, al, by, con, de, del, e, el, en, la, las, los, o, para, por, sin, u, y`. Capitalizar la primera palabra del título y la primera después de dos puntos, incluso cuando sea un conector. Un paréntesis interior no reinicia esa regla.

| Entrada | Salida |
|---|---|
| `  RUTA DE LOS ANDES  ` | `Ruta de los Andes` |
| `de la costa a los andes mtpe` | `De la Costa a los Andes MTPE` |
| `saint-jean-d’angély` | `Saint-Jean-D’Angély` |
| `puerto príncipe y o'higgins` | `Puerto Príncipe y O'Higgins` |
| `GRAN TOUR DE EUROPA (BY EXA)` | `Gran Tour de Europa (by EXA)` |
| `EUROPA EXPRESS (MAD/MAD)` | `Europa Express (MAD/MAD)` |
| `COREA (SEL)` | `Corea (SEL)` |
| `CARIBE Y CON ANTILLAS MSC III` | `Caribe y con Antillas MSC III` |
| `MI VIAJE: DE TÚNEZ A TÜRKİYE 4NTS` | `Mi Viaje: De Túnez a Türkiye 4nts` |
| `PARTE VI: DI QUE SÍ` | `Parte VI: Di Que Sí` |

Aplicar al título del programa, al nombre y lista de ciudades del catálogo Países y a las ciudades visitadas del programa. Los nombres comparados con un catálogo en Word se resuelven con la comparación existente y presentan después la grafía que se guardará. La vista previa usa la misma regla que aplica el servidor en alta y actualización. Destino libre y ciudades de hoteles u otros registros conservan las reglas propias de sus campos. La carga inicial ya escribe los títulos con esta regla, revisada con 59 títulos. Los registros previos se normalizan al editar expresamente el campo, sin normalización masiva. Pasar la salida otra vez produce el mismo texto.

## Modelo, migración y despliegue

1. **Inventario y restauración.** Después de la carga 011, registrar conteos por estado y referencias, incluidos valores huérfanos, zonas derivadas, destinos manuales ausentes y vuelos vacíos o ambiguos. Tomar respaldo verificable y exportación restringida con identificador de programa, referencias/valores legados y zona efectiva, para reconciliar y restaurar. Ensayar restauración en Base de Datos de prueba según el [runbook](../../ops/runbook.md). Mantener los borradores de 011 como borradores, sus videos en `embedUrl` del bloque 4 y los cupos provisionales de las salidas. La corrección de cupos queda a cargo del responsable. La migración no escribe cupos.
2. **Expansión y ensayo.** Agregar `destination text` nullable y una columna temporal para la etiqueta validada con `CHECK`. Copiar `destinations.name` por FK a `destination` en todos los estados. Materializar en `program_zones` la zona que recibía un programa sin relaciones explícitas por coincidencia exacta de nombre, siempre que haya una coincidencia inequívoca. Reportar excepciones y no fabricar destinos o zonas. Mantener las referencias y textos antiguos durante el ensayo. Probar repetición sin duplicar zonas ni auditoría.
3. **Conversión y revisión.** Comparar el texto de vuelo sin distinción de mayúsculas, diacríticos ni espacios repetidos para emparejar una lista exacta de equivalencias: `vuelo incluido`, `incluye vuelo` → «Vuelo incluido» y `vuelo no incluido`, `no incluye vuelo` → «Vuelo no incluido». Conservar el original en el respaldo, reportar todo valor no vacío que no coincida y dejarlo temporalmente sin etiqueta en la columna nueva. Diferenciar vacíos de dudosos. Producto resuelve los dudosos de publicados antes del corte conforme a P3. La etiqueta ausente omite el distintivo y no cambia la publicación ni las salidas. Verificar conteos, muestras e integridad antes de continuar.
4. **Corte de una instancia.** Pausar escrituras y cargas en la ventana autorizada, refrescar inventario/respaldo y aplicar el backfill y las resoluciones pendientes. Ajustar versión optimista una sola vez por programa afectado, incluidos los que pierden un atributo editable, de modo que las pestañas anteriores deban recargar. Auditar con el mecanismo existente, identidad técnica o actor nulo conforme al esquema, fecha, ID de programa, campos modificados y referencia de lote. Registrar además conteos y excepciones sin publicar los valores de respaldo. El despliegue cambia lectura/escritura y exportación juntas, invalida el catálogo y verifica fichas, JSON, CMS y Operaciones antes de reabrir escrituras.
5. **Contracción.** Con el respaldo y las verificaciones aprobados, eliminar primero las FK y columnas legadas `destination_id` y `category_id`, después los maestros `destinations` y `categories`. El prototipo ya eliminó la tabla puente histórica `program_categories`. Retirar `flight_label` libre y dar a la columna nueva el nombre contractual, preservando su restricción. Puede separarse la contracción en otro despliegue autorizado si la convivencia de ambos esquemas es verificable.

El backfill aditivo se puede retirar mientras el código anterior siga siendo compatible y las escrituras no hayan divergido. La contracción pierde la identidad relacional de destino, categorías y textos libres originales de vuelo del esquema activo. Un revert de código solo es viable con el esquema compatible. Después del corte destructivo, restaurar el respaldo o reconstruir las estructuras desde la exportación validada, reconciliar escrituras legítimas posteriores y verificar versiones, auditoría, cachés y conteos antes de reabrir. La publicación, retirada, disponibilidad, precio y cupo de cada salida siguen sus reglas actuales.

### Superficies y contratos afectados

| Superficie | Cambio |
|---|---|
| CMS | General y altas rápidas escriben texto, formato título y valores de vuelo y dejan de recibir categoría de programa. Catálogos retira Destinos, muestra la bandera ISO2 y mantiene carga de logos. Revisar rutas/tipos, búsquedas e historial. Clonado copia el texto y la etiqueta. Borrado retira dependencias obsoletas y conserva la semántica de permisos y dependencias. |
| Catálogo y detalle | `public-catalog` elimina uniones y fallback de zona ya materializado, limpia el índice de categoría y preserva búsqueda por destino libre. `public-detail`, cards y tablas muestran los metadatos visuales. URLs de filtro legadas se ignoran y se limpian al volver a enviar el GET. País, zona y `categoria_hotel` permanecen. |
| CSV y Word (011) | La plantilla CSV de programas conserva `destino` opcional con semántica de texto. Se rechaza con mensaje de nueva plantilla la cabecera `categoria` y otras cabeceras retiradas, antes de confirmar. Una previsualización en formato previo se invalida y se vuelve a analizar. CSV de salidas se mantiene. Word conserva su flujo de revisión, elimina resolución por maestro de Destinos y cualquier campo de categoría de programa, prellena destino libre y deja la selección de vuelo a revisión cuando carezca de equivalencia. |
| JSON público (002) | `/api/programas/[codigo]` envuelve el `ProgramJson` plano en `data`. Elimina `data.category`, incluido el valor legado calculado «Circuito»/«Crucero». `data.destination` resulta de texto libre y `data.flightLabel` se limita a las etiquetas exactas o `null`. `data.hotels[].category` y `data.cruiseLine` siguen disponibles. Actualizar la documentación 002, que aún muestra `categories[]`, con muestra anterior/posterior sintética y pruebas de ruta. |
| API 020 en espera | En `AdriannDev/020-api-programas`, corregir contrato, esquema, ejemplos y pruebas de detalle/listado: quitar `general.category`, tipar vuelo, mantener destino textual sin faceta y conservar categoría de hotel. Revalidar compatibilidad canónica con 007 cuando se reanude. |
| Documentos (006), Operaciones e Inicio CMS | Documentos generados usan destino como texto y conservan país, zona, ciudades y categoría de hotel. Revisar sus fixtures. Operaciones retira la unión por destino y usa solo la zona efectiva ya materializada en `program_zones`, manteniendo filas, alertas y cupos. Inicio CMS muestra y busca el destino libre, retira el selector y el parámetro `destinationId` y conserva la columna «Destino» en su exportación. |
| Pruebas | Actualizar esquema, migración, consultas, editor y catálogos, programas, clonado, exportador y ruta JSON, filtros y estados públicos, importaciones, documentos, Inicio y Operaciones. Ensayar filas de los tres estados y pérdida controlada de campos en migración, más carreras de edición. |

### R11 · Hipótesis a medir

La auditoría detectó LCP móvil superior a 2,5 s en ambas rutas. Las esperas del [home](../../../src/app/page.tsx#L53) y el [detalle](../../../src/lib/content/public-detail.ts#L138) pueden afectar al TTFB. El tamaño del medio principal del [hero](../../../src/components/promo/home-hero-banner.tsx#L83) y de la [galería](../../../src/components/programs/detail/gallery.tsx#L108) puede incidir en la descarga. Las trazas de R11 permiten contrastar esas hipótesis y comparar las medianas antes y después.

## No debe cambiar

- Código MTPE, URLs y navegación internas, identidades, permisos y propiedad de programas, estados, retiro, cupos, tarifas, reservas, promociones, resultado sin filtro y precio desde.
- Categoría de hotel, CSV de salidas, auditoría administrable, Word con revisión y medios legados aún válidos. Las versiones concurrentes siguen protegidas por ADR-005.
- Layout, tokens y lenguaje visual de la ficha, catálogo y CMS. El nombre de país o aerolínea sigue disponible como texto en cualquier estado de su imagen.

## Fuera de alcance

- Implementación, migración real, carga de los programas, publicación en producción y activación de las specs 007 y 020.
- Cambios al bot o a la API del CRM, un proveedor de mapas o fechas nuevo, rediseño de pantallas, normalización masiva de títulos, países o ciudades y corrección de cupos provisionales.
- Renovación masiva de logos o banderas históricas y gestión de medios previa a esta spec. La remediación del LCP preexistente queda para un trabajo posterior separado.

## Decisiones de revisión (2026-12-15)

| ID | Decisión | Atribución |
|---|---|---|
| P1 · R2 | A. Carga explícita por recurso con aviso y enlace hasta integrar 007. | Responsable, ratifica el brief. |
| P2 · R8 | A. Guardar dígitos. Admitir números, incluido el prefijo `00`, y enlaces HTTPS permitidos. Descartar `text` y exigir el código de país. | Responsable. |
| P3 · R10 | A. Revisar vuelos dudosos de publicados antes del corte. Permitir ausencia en borradores y en vacíos originales. | Recomendación confirmada por el responsable al aprobar la spec. |
| P4 · R11 | B. Comparar medianas antes y después y exigir no regresión. Tratar la remediación preexistente como trabajo posterior. Ola A, 2026-12-15: se acepta `/` con 1248 ms frente a 1216 ms (+32 ms, 15 corridas por versión). La diferencia queda dentro del ruido medido con un control de la misma base. Ver [qa.md](qa.md). | Responsable. |
| P5 · R2 | Retirar el enlace del reel de Galería y «Ver descriptivo original» de Inclusiones. El descriptivo solo no abre sección. Retirar ambos campos y el texto del reel del editor. Conservar los valores en la base y el JSON público al editar, clonar e importar. | Responsable, 2026-12-15. |
| P6 · R1 | Usar chevrones sin fondo. Eliminar los diálogos de fotos de Galería y Experiencias. Mantener los de itinerario, suplementos y salidas. | Responsable, 2026-12-15. |
| P7 · R2 | Usar la misma tarjeta con portada opcional en la ficha y el bloque 4. Instagram y Facebook se presentan como publicaciones. TikTok y YouTube enlazan desde la marca. Integrar los enlaces y el error en la tarjeta, con aviso de conexión y carga accesibles. Dejar libre el espacio bajo el recurso en todos los estados. | Responsable, 2026-12-15. |
