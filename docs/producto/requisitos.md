# Requisitos

Estado: aprobado por el Board (MEG-25). Actualizado con el prototipo del CMS (MEG-56) en MEG-57, pendiente de revisión del Board.

Formato EARS. Cada requisito tiene un ID estable (`RF-xx` funcional, `RNF-xx` no funcional) que las specs referencian.

| Patrón | Plantilla |
|---|---|
| Ubicuo | THE SYSTEM SHALL … |
| Evento | WHEN <disparador> THE SYSTEM SHALL … |
| Estado | WHILE <estado> THE SYSTEM SHALL … |
| Opcional | WHERE <función activada> THE SYSTEM SHALL … |
| No deseado | IF <condición> THEN THE SYSTEM SHALL … |

**Parte:** `WEB` (web pública) · `CMS` · `AUTO` (automatización) · `TRANS` (transversal).
**Marcas:**
- **[FIG]**: el inventario final se confirma contra el Figma `MEGA-TRAVEL-BLOQUEOS` (acceso de edición abierto por el Board; se hace en la 004).

Spec: número del `docs/roadmap.md`. Si hay dos, la primera hace el modelo y la segunda la interfaz.

**Capturas:** el prototipo del CMS (MEG-56) está en [`docs/diseno/cms/`](../diseno/cms/README.md). Cada requisito cita sus capturas por nombre de archivo, dentro de `docs/diseno/cms/capturas/`. La excepción es `detalle-programa.png`, que está en `docs/diseno/web/`. La marca de «pendiente de prototipo» se retiró en MEG-57.

## Funcionales

### Web pública: listado y búsqueda
| ID | Requisito | Prioridad | Parte | Spec |
|---|---|---|---|---|
| RF-01 | THE SYSTEM SHALL mostrar los programas en cards con imagen, título, duración, zona y destino, precio «desde» y etiquetas (promoción, últimas plazas, crucero). [FIG] Captura: `17-vista-previa-card-catalogo.png`. | Must | WEB | 003 |
| RF-02 | WHEN el cliente escribe en el buscador THE SYSTEM SHALL buscar por palabras en los datos asignados al programa: ciudades, países, zona, destino, nombre, código MTPE, aerolínea y categoría. **Ajuste 022 (R20):** el itinerario, los hoteles y las notas dejan de contar. | Must | WEB | 003 |
| RF-03 | THE SYSTEM SHALL ofrecer filtros combinables por destino (país), zona (Europa, Asia, Sudamérica…), fecha de salida, duración, categoría, promociones y cruceros. **Ajuste 021 (R5, R6, R9):** rango inclusivo desde/hasta de salidas vigentes en Lima, opcional por extremo y compartible por URL. Se retira la categoría de programa y se mantiene la categoría de hotel. El destino libre carece de filtro propio. | Must | WEB | 003 · 021 |
| RF-04 | THE SYSTEM SHALL listar solo los programas publicados que tengan al menos una salida disponible (RF-20 a RF-22). | Must | WEB | 003 |
| RF-05 | THE SYSTEM SHALL mostrar en la portada los banners y videos promocionales publicados desde el CMS. [FIG] | Must | WEB | 005 |
| RF-52 | THE SYSTEM SHALL ofrecer en cada card tres acciones: «Reservar», que enlaza a Meganet en una pestaña nueva, «Ver más información», que abre la ficha, y «Descargar descriptivo» (textos de 022, R16). Captura: `17-vista-previa-card-catalogo.png`. | Must | WEB | 003 |
| RF-53 | WHERE una salida tiene precio anterior THE SYSTEM SHALL mostrarlo tachado junto al precio vigente, en la card y en el detalle. Capturas: `01-inicio-salidas-tabla.png`, `17-vista-previa-card-catalogo.png`. | Must | WEB | 003 |

### Web pública: detalle del programa
| ID | Requisito | Prioridad | Parte | Spec |
|---|---|---|---|---|
| RF-06 | THE SYSTEM SHALL mostrar los bloques fijos del detalle: título, duración, países y ciudades, itinerario día a día, salidas, tarifas, suplementos, qué incluye y qué no, hoteles, opcionales, requisitos del viaje, condiciones, galería de fotos y videos y descargas. [FIG] Capturas: `18-vista-previa-detalle-hero.png`, `20-vista-previa-detalle-incluye-hoteles.png`, `detalle-programa.png`. | Must | WEB | 004 |
| RF-07 | THE SYSTEM SHALL mostrar el collage de fotos de clientes y los programas relacionados del programa. Las fotos salen de «Experiencias de pasajeros» con pie editable. Los relacionados se eligen de forma automática o manual en el CMS. [FIG] Capturas: `15-programa-editar-08-pasajeros.png`, `16-programa-editar-09-relacionados-condiciones.png`. | Should | WEB | 004 |
| RF-08 | ~~THE SYSTEM SHALL mostrar, además de los fijos, los bloques libres que el editor añada y ordene en cada programa (título + contenido enriquecido).~~ **Descartado (MEG-56):** no hay bloques libres. | Descartado | WEB | — |
| RF-09 | IF un bloque no tiene contenido THEN THE SYSTEM SHALL ocultarlo. | Must | WEB | 004 |
| RF-10 | THE SYSTEM SHALL mostrar las tarifas en una tabla por tipo de habitación, y en cada salida su precio de referencia en habitación doble, todo en USD. Capturas: `13-programa-editar-06-hoteles-tarifas.png`, `20-vista-previa-detalle-incluye-hoteles.png`. | Must | WEB | 004 |
| RF-11 | THE SYSTEM SHALL mostrar como precio principal «desde» el menor precio en habitación doble entre las salidas disponibles. | Must | WEB | 002 |
| RF-12 | WHILE la disponibilidad de una salida está marcada como visible y su cupo tiene un valor mayor que 0 THE SYSTEM SHALL mostrar «Disponibilidad: N». Si el cupo está vacío, no muestra nada. Captura: `19-vista-previa-detalle-salidas-calendario.png`. | Must | WEB | 004 |
| RF-13 | THE SYSTEM SHALL mostrar la etiqueta «Últimas plazas» en las salidas que el editor marca a mano, y nunca una etiqueta «Agotado». Una salida con cupo 0 no se muestra (RF-21), así que tampoco ofrece «Reservar». Capturas: `01-inicio-salidas-tabla.png`, `19-vista-previa-detalle-salidas-calendario.png`. | Must | WEB | 004 |
| RF-14 | WHEN el cliente pulsa «Cotizar ahora» THE SYSTEM SHALL abrir WhatsApp con un mensaje prellenado con el programa y, si se pulsó desde una salida, también su fecha. El número de WhatsApp sale de la configuración global (RF-60). Captura: `19-vista-previa-detalle-salidas-calendario.png`. | Must | WEB | 004 |
| RF-15 | THE SYSTEM SHALL mostrar el email y el teléfono de contacto de la agencia. | Must | WEB | 004 |
| RF-16 | THE SYSTEM SHALL permitir compartir el programa: copiar enlace, WhatsApp, correo y redes sociales. Captura: `18-vista-previa-detalle-hero.png`. | Must | WEB | 004 |
| RF-17 | THE SYSTEM SHALL mostrar en «Condiciones» un resumen y un botón que abre o descarga el documento completo. Captura: `16-programa-editar-09-relacionados-condiciones.png`. | Must | WEB | 006 |
| RF-54 | THE SYSTEM SHALL mostrar las salidas del detalle en un calendario y en una lista agrupada por mes. Cada salida ofrece «Reservar» (enlace a Meganet) y «Cotizar ahora» (RF-14), y no muestra el origen. Capturas: `19-vista-previa-detalle-salidas-calendario.png`, `detalle-programa.png`. | Must | WEB | 004 |
| RF-55 | THE SYSTEM SHALL mostrar en el detalle una barra de acciones con descargar Word y PDF (RF-41, RF-42), «Contenido para redes» (RF-40), imprimir, copiar enlace y compartir (RF-16). Captura: `18-vista-previa-detalle-hero.png`. | Must | WEB | 004 |
| RF-56 | THE SYSTEM SHALL mostrar junto a «Incluye / No incluye» el recurso visual que el editor elija: una publicación de Instagram, TikTok o Facebook incrustada directamente, que solo se reproduce al pulsarla; un video o una imagen subidos; o nada. **Ajuste 2026-12-22 (007 D10):** pulsar el ▶ basta para reproducir, sin aviso de cookies junto al recurso. **Ajuste 021 (R2):** añadir YouTube y Vimeo a los proveedores admitidos, usar sus integraciones oficiales y validar URL sin iframes de entrada. Capturas: `11-programa-editar-04-incluye-multimedia.png`, `20-vista-previa-detalle-incluye-hoteles.png`. | Must | WEB | 004 · 021 |
| RF-74 | **021 (R1).** THE SYSTEM SHALL ofrecer en el hero anterior/siguiente y miniaturas que seleccionen el medio principal, con control táctil, teclado, lector de pantalla y ampliación. | Must | WEB | 021 |
| RF-75 | **021 (R3).** THE SYSTEM SHALL abrir documentos y enlaces externos de acción en una pestaña nueva con `rel="noopener noreferrer"`, conservando la navegación interna y las acciones nativas. | Must | WEB | 021 |

### Vigencia de salidas y programas
| ID | Requisito | Prioridad | Parte | Spec |
|---|---|---|---|---|
| RF-18 | THE SYSTEM SHALL tener estos estados de programa: borrador, publicado y retirado. El estado «programado» se descartó en MEG-56. Capturas: `01-inicio-salidas-tabla.png`, `05-programas-listado.png`. | Must | CMS | 002 |
| RF-19 | ~~WHEN llega la fecha y hora programada THE SYSTEM SHALL publicar el programa sin intervención.~~ **Descartado (MEG-56):** los programas no tienen publicación programada. | Descartado | CMS | — |
| RF-20 | WHEN llega la fecha de retiro de una salida THE SYSTEM SHALL deshabilitarla: deja de mostrarse y de cotizarse. La fecha de retiro es la fecha de salida menos los días de anticipación que fija cada programa. Sustituye a los 30 días fijos. Capturas: `01-inicio-salidas-tabla.png`, `09-programa-editar-02-salidas.png`. | Must | AUTO | 002 |
| RF-21 | IF el cupo de una salida es 0 THEN THE SYSTEM SHALL ocultar esa salida. | Must | AUTO | 002 |
| RF-22 | WHEN un programa publicado se queda sin salidas disponibles THE SYSTEM SHALL retirarlo de la web automáticamente, sin borrar sus datos. | Must | AUTO | 002 |
| RF-23 | THE SYSTEM SHALL permitir a Producto retirar o volver a publicar a mano un programa o una salida. Al retirar se indica un motivo. Captura: `01-inicio-salidas-tabla.png`. | Must | CMS | 002 |

### CMS: acceso, roles y permisos
| ID | Requisito | Prioridad | Parte | Spec |
|---|---|---|---|---|
| RF-24 | THE SYSTEM SHALL exigir inicio de sesión para entrar al CMS. La web pública no tiene cuentas. | Must | CMS | 001 |
| RF-25 | THE SYSTEM SHALL permitir al rol **Marketing** crear, editar, publicar y retirar banners, popups, videos promocionales, promociones, flyers, la Biblioteca Visual y el Mega Blog, sin aprobación. | Must | CMS | 002 |
| RF-26 | THE SYSTEM SHALL permitir al rol **Producto** crear, editar, clonar, publicar y retirar programas con todo su detalle, salidas, tarifas y cupos, y mantener los catálogos maestros, sin aprobación. | Must | CMS | 002 |
| RF-27 | THE SYSTEM SHALL permitir al rol **Administrador** todo lo de Marketing y Producto. Además gestiona usuarios y roles y la configuración global (RF-60), y es el único que puede eliminar (RF-58). | Must | CMS | 002 |
| RF-28 | IF un usuario intenta una acción fuera de su rol, o sin sesión válida THEN THE SYSTEM SHALL rechazarla en el servidor sin modificar nada. | Must | CMS | 001 |
| RF-29 | THE SYSTEM SHALL permitir al Administrador crear usuarios con una contraseña temporal, desactivarlos y reactivarlos, asignarles uno de los roles Marketing, Producto o Administrador, y forzar el cambio de contraseña. No hay alta por invitación ni roles admin/editor (descartados en MEG-56). Captura: `31-administracion-usuarios.png`. | Must | CMS | 008 |

### CMS: programas
| ID | Requisito | Prioridad | Parte | Spec |
|---|---|---|---|---|
| RF-30 | THE SYSTEM SHALL permitir dar de alta y editar un programa con todos los campos de los bloques de RF-06 y RF-07: salidas con fecha, cupo, visibilidad del cupo, «últimas plazas», precio por tipo de habitación y precio anterior; días de anticipación de retiro (RF-20); suplementos; y recurso visual (RF-56). La fecha de regreso se calcula como salida + (días − 1). Capturas: `08-programa-editar-01-general.png` a `16-programa-editar-09-relacionados-condiciones.png`. | Must | CMS | 002 |
| RF-31 | THE SYSTEM SHALL ofrecer un editor de programa en 9 bloques: general, ruta y vuelo; salidas; galería y recursos; incluye y recurso visual; itinerario; hoteles, tarifas y suplementos; tours opcionales; experiencias de pasajeros; y relacionados y condiciones. El editor muestra la completitud (X/9) y permite guardar como borrador o publicar. Capturas: `05-programas-listado.png`, `08-programa-editar-01-general.png` a `16-programa-editar-09-relacionados-condiciones.png`. | Must | CMS | 009 |
| RF-32 | ~~THE SYSTEM SHALL mostrar una vista previa del programa, tal como se verá en la web, antes de publicarlo y sin hacerlo público: la card y el detalle.~~ **Retirado (Board, 2026-12-07):** se retira la vista previa del programa en el CMS; los cambios se revisan ya publicados en la web. Capturas históricas: `17-vista-previa-card-catalogo.png` a `20-vista-previa-detalle-incluye-hoteles.png`. | Retirado | CMS | 009 |
| RF-33 | IF dos editores guardan cambios sobre la misma versión de un programa THEN THE SYSTEM SHALL impedir que el segundo sobrescriba al primero sin aviso. | Must | CMS | 002 |
| RF-34 | THE SYSTEM SHALL permitir clonar un programa: una copia completa en borrador con un código MTPE nuevo. Capturas: `05-programas-listado.png`, `08-programa-editar-01-general.png`. | Must | CMS | 009 |
| RF-35 | THE SYSTEM SHALL permitir asignar a cada programa zona, países y ciudades, categoría, si es crucero y si está en promoción, para alimentar RF-03. También aerolíneas, etiqueta destacada y enlaces a Meganet y Café Megatravel. El origen se guarda en el modelo, pero no aparece en la página principal del CMS. Captura: `08-programa-editar-01-general.png`. | Must | CMS | 002 |
| RF-57 | WHEN se crea un programa THE SYSTEM SHALL guardar el código MTPE que asigna la empresa, obligatorio y único, y heredar las plantillas globales (RF-60). | Must | CMS | 002 |
| RF-58 | IF un usuario que no es Administrador intenta eliminar un programa, una salida u otro contenido THEN THE SYSTEM SHALL rechazarlo. Antes de eliminar un programa, el CMS muestra lo que se borra en cascada y pide confirmación. Captura: `07-programas-modal-eliminar.png`. | Must | CMS | 002 · 009 |
| RF-59 | THE SYSTEM SHALL ofrecer en la barra superior del CMS una búsqueda global por código MTPE, nombre, destino o ciudad, y accesos a «Importar Word», «Nuevo programa» y la web pública (bloqueosmegatravel.pe). Captura: `01-inicio-salidas-tabla.png`. | Must | CMS | 009 |
| RF-61 | THE SYSTEM SHALL ofrecer en Inicio una tabla operativa de salidas con 4 indicadores, pestañas (publicadas, próximas a retirarse, cupos por revisar, borradores, retiradas, todas), filtros por destino, promoción y mes, y vista plana o agrupada por MTPE. No tiene filtro ni columna de origen. Capturas: `01-inicio-salidas-tabla.png`, `02-inicio-salidas-agrupada-mtpe.png`. | Must | CMS | 009 |
| RF-62 | THE SYSTEM SHALL permitir editar en la tabla de salidas el precio, el precio anterior, el cupo, «Últimas plazas», la promoción y el estado. Un cupo 0 oculta la salida (RF-21) y no muestra «Agotado». Captura: `01-inicio-salidas-tabla.png`. | Must | CMS | 009 |
| RF-63 | ~~IF el cupo de una salida no se ha revisado dentro de la vigencia configurada (48 h por defecto) THEN THE SYSTEM SHALL listarla en «Cupos por revisar». El botón «Revisar» confirma el cupo y renueva la vigencia.~~ **Retirado (Board, 2026-12-14):** Operaciones gestiona el cupo disponible (016 R4) y el inicio del CMS prescinde de la revisión por vigencia (018 C12). Capturas históricas: `01-inicio-salidas-tabla.png`, `30-administracion-configuracion.png`. | Retirado | CMS | 002 · 009 · 016 · 018 |
| RF-64 | THE SYSTEM SHALL permitir acciones en lote sobre salidas: asignar cupo, confirmar cupos, aplicar o quitar promoción, retirar con motivo y eliminar (solo el Administrador). Captura: `01-inicio-salidas-tabla.png`. | Must | CMS | 009 |
| RF-65 | THE SYSTEM SHALL permitir añadir una salida desde un formulario rápido, con la fecha de retiro calculada (RF-20), y duplicar una salida 14 días después. Captura: `03-inicio-salidas-modal-nueva-salida.png`. | Must | CMS | 009 |
| RF-66 | THE SYSTEM SHALL permitir pegar el itinerario y dividirlo por días, y pegar desde Excel las tarifas y los hoteles. Capturas: `12-programa-editar-05-itinerario.png`, `13-programa-editar-06-hoteles-tarifas.png`. | Must | CMS | 009 |
| RF-67 | THE SYSTEM SHALL mantener catálogos maestros: países con bandera, aerolíneas con logo, categorías de hotel, tours opcionales, destinos, orígenes y navieras. Los tours se eligen desde el catálogo o se crean desde el editor. Las banderas y los logos son copias propias, sin hotlinking a flagcdn.com ni a images.kiwi.com. **Ajuste 021 (R4, R6, R9):** bandera automática por ISO2 desde SVG locales y logo subido por el editor, visibles junto al nombre donde se muestre. Se retiran los maestros de destino y categoría de programa. Destino queda como texto libre y se conserva la categoría de hotel. Capturas: `14-programa-editar-07-tours-opcionales.png`, `26-catalogos-paises.png` a `29-catalogos-tours-opcionales.png`. | Must | CMS · WEB | 009 · 021 |
| RF-76 | **021 (R7).** THE SYSTEM SHALL guardar en formato título el título del programa y los nombres de países y ciudades visitadas según R7, con sus reglas para conectores, siglas y marcas, números romanos, códigos entre paréntesis, sufijos y diacríticos. El editor y las importaciones muestran el resultado antes de guardar. | Must | CMS | 021 |
| RF-77 | **021 (R10).** THE SYSTEM SHALL ofrecer «Vuelo incluido» y «Vuelo no incluido» como únicos valores de etiqueta y preservar la ausencia. Los valores legados dudosos pasan a revisión. | Must | CMS · WEB | 021 |

### CMS: medios y documentos
| ID | Requisito | Prioridad | Parte | Spec |
|---|---|---|---|---|
| RF-36 | THE SYSTEM SHALL permitir subir fotos y videos, y también enlazar videos de YouTube o Vimeo, tanto en la galería del programa como en el contenido promocional. Capturas: `10-programa-editar-03-galeria-recursos.png`, `21-biblioteca-visual.png`. | Must | CMS | 005 |
| RF-37 | THE SYSTEM SHALL permitir ordenar la galería y gestionar el collage de fotos de clientes de cada programa. Las fotos se eligen desde la Biblioteca Visual (RF-68). Capturas: `10-programa-editar-03-galeria-recursos.png`, `15-programa-editar-08-pasajeros.png`. | Must | CMS | 010 |
| RF-38 | WHEN se sube una imagen o un video THE SYSTEM SHALL optimizarlo para la web (tamaño y formato) antes de servirlo. | Should | CMS | 005 |
| RF-39 | THE SYSTEM SHALL permitir gestionar banners y popups con orden y fechas de vigencia: hero, rompetráfico, inicio de la grilla con cuenta regresiva y popup, en formato 16:9 (1200 × 675). Capturas: `22-banners-popups-listado.png`, `23-banners-popups-editor.png`. | Must | CMS | 005 · 010 |
| RF-40 | THE SYSTEM SHALL permitir gestionar los flyers. «Flyers» es el nombre genérico de las imágenes del detalle de cada programa (principal, card y galería). «Contenido para redes» solo enlaza a una página externa que gestiona y guarda ese contenido. Capturas: `10-programa-editar-03-galeria-recursos.png`, `18-vista-previa-detalle-hero.png`. | Must | CMS | 010 |
| RF-41 | THE SYSTEM SHALL permitir adjuntar a cada programa documentos descargables (PDF y Word), incluido el documento completo de condiciones. Cada recurso puede generarse, subirse o enlazarse. Captura: `10-programa-editar-03-galeria-recursos.png`. | Must | CMS | 006 |
| RF-42 | THE SYSTEM SHALL generar desde el contenido del programa un documento descargable (PDF y/o Word) sin la marca de la empresa. Captura: `18-vista-previa-detalle-hero.png`. | Must | WEB | 006 |
| RF-68 | THE SYSTEM SHALL ofrecer una Biblioteca Visual con 6 carpetas (programas, tours opcionales, experiencias de pasajeros, aerolíneas, países y banderas, banners). Lo que se sube desde cualquier selector queda en ella para reutilizarlo. Captura: `21-biblioteca-visual.png`. | Must | CMS | 010 |
| RF-69 | THE SYSTEM SHALL permitir gestionar promociones con etiqueta, color y rango de fechas, y asignarlas a salidas una a una o en lote. Captura: `24-promociones.png`. | Must | CMS | 002 · 010 |
| RF-70 | THE SYSTEM SHALL mostrar en la web el Mega Blog: los últimos 6 artículos de un feed RSS de otra web, cada uno con imagen, título, descripción corta y enlace a su página. La lectura se repite cada 5 días, y el CMS permite forzarla con «Actualizar ahora». Captura: `25-mega-blog.png`. | Must | WEB | 005 · 010 |

### CMS: importación y carga inicial
| ID | Requisito | Prioridad | Parte | Spec |
|---|---|---|---|---|
| RF-43 | THE SYSTEM SHALL permitir importar en lote los datos principales de varios programas, que luego se completan a mano en el CMS. **Ajuste 021 (R6, R9):** el CSV de programas recibe `destino` como texto opcional y rechaza la cabecera retirada `categoria` con indicación de usar la plantilla actual. | Must | CMS | 011 · 021 |
| RF-44 | WHEN Producto sube el Word de un programa THE SYSTEM SHALL prellenar con él los campos del detalle, para revisarlos antes de guardar, en un programa nuevo o en uno existente, sin sobrescribir a ciegas. Las muestras reales no se versionan porque el repo es público; si la spec necesita un ejemplo, se crea uno anonimizado. Captura: `06-programas-modal-importar-word.png`. | Must | CMS | 011 |
| RF-45 | THE SYSTEM SHALL tener cargados y publicados los ~70 programas activos antes del lanzamiento de la v1. | Must | CMS | 011 |
| RF-71 | THE SYSTEM SHALL permitir importar y exportar salidas en CSV, con una vista previa antes de aplicar la importación. Captura: `04-inicio-salidas-modal-csv.png`. | Must | CMS | 011 |

### Automatizaciones
| ID | Requisito | Prioridad | Parte | Spec |
|---|---|---|---|---|
| RF-46 | THE SYSTEM SHALL guardar el cupo por salida, no por programa, y aceptar actualizaciones desde una fuente externa además de la edición manual. | Must | AUTO | 002 |
| RF-47 | WHEN cambia el cupo de una salida THE SYSTEM SHALL registrar el valor anterior y el nuevo, la fecha y hora, el origen (`manual` o `drive`) y el autor o proceso. | Must | AUTO | 002 |
| RF-48 | THE SYSTEM SHALL ofrecer en el CMS un punto de control de automatizaciones. En v1 muestra el historial de cupos por salida y las retiradas automáticas (RF-20 a RF-22). También avisa en el menú de las salidas que se retiran en 7 días o menos. Captura: `01-inicio-salidas-tabla.png`. | Must | AUTO | 009 |
| RF-49 | WHEN se ejecuta la sincronización THE SYSTEM SHALL leer el archivo de cupos de cada programa en Google Drive y actualizar los cupos por salida. El estado de la sincronización y sus errores se ven en el punto de control. En la misma versión llega la conciliación de cupos por correo, con la lista de correos observados. Captura: `33-administracion-correos.png`. | Won't (v1) · v1.1 | AUTO | 012 |
| RF-50 | THE SYSTEM SHALL responder consultas de clientes con un chatbot basado en el contenido de la web. | Won't (v1) · futuro | AUTO | — |
| RF-51 | WHERE el editor activa el modo umbral en una salida THE SYSTEM SHALL marcar «Últimas plazas» cuando el cupo baja del umbral configurado. La marca manual de RF-13 sigue siendo el modo por defecto. | Could | CMS | 002 |
| RF-73 | THE SYSTEM SHALL ofrecer al servidor de otra web de Megatravel una API versionada y autenticada de solo lectura para listar y sincronizar programas visibles por MTPE y obtener su ficha con los datos públicos. | Could | AUTO | 020 |

### Administración del CMS
| ID | Requisito | Prioridad | Parte | Spec |
|---|---|---|---|---|
| RF-60 | THE SYSTEM SHALL permitir al Administrador mantener las plantillas globales: condiciones, notas «Ten en cuenta», aviso legal y WhatsApp comercial (RF-14). Cada programa las hereda y puede restaurarlas. **Ajuste 021 (R8):** aceptar un número internacional o un enlace HTTPS de WhatsApp admitido, mostrar antes de guardar los dígitos extraídos y pedir el código de país si quedan nueve o menos. Informar los errores junto al campo y conservar el mensaje público por programa. Capturas: `30-administracion-configuracion.png`, `13-programa-editar-06-hoteles-tarifas.png`, `16-programa-editar-09-relacionados-condiciones.png`. | Must | CMS | 008 · 021 |
| RF-72 | THE SYSTEM SHALL mostrar al Administrador el historial de auditoría del CMS: quién cambió qué y cuándo (RNF-06). Captura: `32-administracion-historial.png`. | Must | CMS | 008 |

### Descartado con el prototipo (MEG-56)
Bloques libres (RF-08 y su parte de RF-30); estado «programado» y publicación programada de programas (RF-19 y su parte de RF-18 y RF-26); roles admin/editor del prototipo; alta de usuarios por invitación; hotlinking de banderas y logos; etiqueta «Agotado»; origen en la página principal del CMS (se mantiene en el modelo). La conciliación de cupos por correo no se descarta: pasa a v1.1 (RF-49).

## No funcionales
| ID | Requisito | Medición | Prioridad | Parte |
|---|---|---|---|---|
| RNF-01 | **Restricción de stack.** La web pública usa React, Next.js y Tailwind CSS. El CMS usa TypeScript, el ecosistema React y Tailwind, y sirve el contenido a la web pública sin fricción. No se usa ningún CMS de terceros; las librerías sí. Las piezas concretas se eligen en MEG-27 (tarjeta de 4 capas), no en la 001. | El ADR del stack cumple cada punto | Must | TRANS |
| RNF-02 | **Coste mensual mínimo.** Se evalúa primero la infraestructura existente: Railway, Cloudflare R2 en capa gratuita y dominio propio. | El ADR del stack incluye una estimación mensual con el volumen de RNF-03 | Must | TRANS |
| RNF-03 | **Volumen.** ≥ 70 programas activos con crecimiento gradual (diseño para 300). De 1 a 20 salidas por programa (media de 10). De 15 a 20 medios por programa. Videos de hasta 3 min y 100 MB. | Pruebas con datos sintéticos de 300 programas × 20 salidas | Must | TRANS |
| RNF-04 | **Datos estructurados y legibles por máquina:** campos tipados (salidas, tarifas, itinerario por día, ciudades), no HTML libre, para no bloquear el chatbot. | El modelo de la 002 se exporta a JSON sin parsear HTML | Must | TRANS |
| RNF-05 | **Seguridad de cuentas:** contraseñas con hash robusto, sesiones que caducan, límite de intentos de login, permisos comprobados en el servidor y HTTPS en todo. | Auditoría sin P0 ni P1 de seguridad | Must | CMS |
| RNF-06 | **Trazabilidad:** cada cambio de contenido guarda autor y fecha. | Comprobable en el historial de auditoría (RF-72) | Must | CMS |
| RNF-07 | **Propagación:** un cambio publicado se ve en la web pública en poco tiempo. | ≤ 1 min | Must | WEB |
| RNF-08 | **Rendimiento web.** | LCP ≤ 2,5 s en móvil 4G en listado y detalle; buscador y filtros ≤ 500 ms con el volumen de RNF-03 | Should | WEB |
| RNF-09 | **Rendimiento CMS.** | Guardar ≤ 2 s; alta completa ≤ 45 min a mano y ≤ 20 min con importación | Should | CMS |
| RNF-10 | **Fidelidad visual:** la web pública reproduce el diseño visual actual y los prototipos de Figma mediante tokens. | Revisión UX contra Figma sin P1 | Must | WEB |
| RNF-11 | **Responsive:** web pública mobile-first desde 360 px. CMS optimizado para escritorio. | QA en 360, 768 y 1280 px | Must | WEB |
| RNF-12 | **Accesibilidad** de la web pública. | WCAG 2.1 AA en listado y detalle (axe sin errores críticos) | Should | WEB |
| RNF-13 | **Localización:** solo español; precios en USD con un formato único. | Revisión de copy y formato | Must | WEB |
| RNF-14 | **Zona horaria única** (la de la agencia) para la fecha de retiro de RF-20 y las fechas de vigencia de RF-39 y RF-69. | Tests de los cortes de fecha | Must | TRANS |
| RNF-15 | **Privacidad:** la web pública no recoge datos personales. Si la analítica usa cookies, se muestra un aviso de consentimiento, limitado a la analítica. Los embeds de RF-56 no cargan nada del proveedor hasta que se pulsan, y `/privacidad` explica esa conexión (007 D10). | Revisión en la spec 007 | Must | WEB |
| RNF-16 | **Copias de seguridad** de la base de datos y de los medios, con restauración probada. | Runbook con prueba de restauración | Should | TRANS |
| RNF-17 | **Navegadores:** últimas 2 versiones de Chrome, Safari, Edge y Firefox. | QA | Should | TRANS |
| RNF-18 | **Interfaz del CMS por capacidades:** las specs de interfaz del CMS no empiezan hasta que llegue su prototipo. **Cumplido:** el prototipo llegó en MEG-56 y su alcance se repartió en MEG-57. | Hito del roadmap cerrado | Must | CMS |
