# UX 021 · Ajustes de ficha, catálogo y CMS

**Estado:** aprobado el 2026-12-15 · **Contrato:** [spec 021](spec.md).

## Superficies

| Superficie | Anchos de revisión | Composición |
|---|---|---|
| Ficha y catálogo, web | 360, 768, 1280 y 1440 px | A 360 px, una columna, controles apilados y diálogos contenidos. A 768 px, conservar los puntos de quiebre del catálogo y desplegar el calendario dentro de la ventana gráfica. A 1280 y 1440 px, conservar anchos, columnas y jerarquía actuales. El recurso conserva su espacio junto a las inclusiones desde la ola A. |
| Editor, Catálogos, Administración y Operaciones | 1280 y 1440 px | Mantener formularios, tablas, tarjetas y columnas actuales. Permitir que nombre y texto largo envuelvan. Eliminar los controles retirados sin dejar columnas o secciones vacías. |

Reutilizar `--color-home-*`, `--color-web-*` y `--color-mt-*` y estilos `focusRing` y `buttonSubtle` donde ya los usa la superficie. Mantener iconos de acciones existentes y el contraste de foco. El texto acompaña el estado, incluido foco o selección, además del color.

## Ficha pública

| Control | Estados y comportamiento |
|---|---|
| Hero y galería · R1 | La imagen inicial conserva tamaño, relación de aspecto y prioridad. Con dos o más medios aparecen «Imagen anterior» e «Imagen siguiente» sobre los laterales, con blanco táctil de al menos 44 × 44 px, chevrón blanco discreto con sombra oscura, sin círculo ni fondo y con foco visible. Mantenerlas fuera del texto, enlace y zona de reproducción. La navegación se detiene en cada extremo con el control inactivo y foco preservado en el cambio. Una miniatura selecciona el medio grande y marca selección con borde y estado accesible. Sin botón de ampliación ni diálogo. Con un medio se omiten las flechas. Con cero se conserva el fallback actual. |
| Teclado y lector · R1 | Tab llega a controles y miniaturas en orden visual. Enter o Espacio activa. Las flechas del teclado actúan dentro de la galería enfocada sin interceptar navegación de la página. Anunciar «Imagen 2 de 5» o «Video 2 de 5» en estado cortés después de la acción. Mantener miniatura activa a la vista en el carril con desplazamiento local y respetar movimiento reducido. |
| Experiencias · R1 | Tira con movimiento, pausa y desplazamiento por teclado. Las fotos carecen de acción y de diálogo. |
| Recurso visual · R2 | Centrar el recurso en ambos ejes junto a las listas y debajo en móvil. Reservar el espacio con carga diferida, prioridad baja y respeto al movimiento reducido. La publicación 9:16 cabe completa a 1280 × 720. Usar diseños distintos para TikTok, Instagram, YouTube y Facebook con marca, cuenta, título e iconos decorativos sin foco, puntero, cifras ni verificación. Usar las portadas en el orden de R2. Imagen, MP4 nativo y Vimeo conservan su presentación propia. |
| Reproducción · R2 | «Se conectará con [red]» antes de activar la imagen o el botón con nombre accesible. Mostrar «Ver en [red]» en pestaña nueva antes y durante la reproducción. Ocultar adornos al montar el reproductor y centrar el video horizontal sobre negro. Anunciar la carga sin desplazar la tarjeta. Tras 15 s o error, «No se pudo cargar el recurso». Cerrar devuelve el foco. |
| Campos retirados · R2 | Omitir el reel bajo Galería y «Ver descriptivo original» en Inclusiones. Retirar los controles del editor conservando los datos históricos. |
| Documentos y enlaces · R3 | Mantener el orden de `ProgramActionBar` y etiquetas actuales. Incluir indicación de nueva pestaña junto a la etiqueta o en su nombre accesible sin duplicarla. El documento ausente conserva el estado actual. Los botones de imprimir, copiar y compartir nativo mantienen su feedback. |
| Banderas, logos y vuelo · R4, R10 | La bandera o el logo acompañan el nombre con espacio acotado. Con el nombre contiguo la imagen es decorativa, con `alt=""`. Reservar proporción con dimensiones fijas y mantener ancho de fila al fallar. Mostrar el texto de vuelo existente hasta el corte y después solo la etiqueta definida para ese programa. Sin etiqueta se omite el distintivo. |

## Catálogo público

- Colocar «Desde» y «Hasta» en `CatalogFilters` cerca del filtro de salida. Cada campo tiene acceso a un calendario y se puede editar con teclado. Mantener el envío GET sin JavaScript con los campos disponibles y botón «Aplicar filtros». Reutilizar la lógica de fecha civil y visualización calendárica de `DeparturesCalendar` cuando encaje.
- Abrir el calendario desde su botón e iniciar foco en la fecha escrita, o en hoy en Lima. Flechas cambian el día, Page Up/Down cambia el mes, Enter o Espacio selecciona y Escape cierra. Anunciar el mes al cambiar, etiquetar cada día con su fecha completa y exponer la fecha seleccionada. Seleccionar devuelve foco a ese campo. Abrir el segundo extremo requiere su propia acción.
- A 360 px, el calendario queda dentro del viewport, con filas de días de ancho suficiente y foco visible. Si se usa diálogo modal, encerrar el foco y restaurarlo al cerrar. En pantallas anchas puede salir anclado al campo con el mismo orden de foco y cierre. El calendario se crea cuando se abre.
- Un extremo vacío deja el rango abierto. Fecha inválida o fin anterior a inicio muestra mensaje asociado al campo y se conserva la entrada. «Limpiar fechas» elimina ambos parámetros sin borrar otros filtros. Un GET inválido queda en el formulario para corregirse. La vista vacía por coincidencias muestra «No hay salidas vigentes en esas fechas» y conserva los controles. Al aplicar, anunciar el nuevo recuento y volver a la primera página.
- Reutilizar `ProgramCard` y la presentación de lista. Banderas y logos acompañan las etiquetas existentes de país o aerolínea. Sin icono, el nombre sigue visible. País y zona mantienen sus filtros. Destino libre queda disponible en el texto de búsqueda según R9, sin control propio.

## CMS

| Ubicación | Estados y comportamiento |
|---|---|
| Editor General y alta rápida · R6, R7, R9, R10 | Retirar selector «Categoría». Añadir campo «Destino» con ayuda «Primera ciudad o país del recorrido» y conservar el valor migrado editable. «Etiqueta de vuelo» muestra las dos opciones exactas y «Sin etiqueta» como acción para limpiar un valor opcional. Reutilizar `BlockField` y `SaveButton`. Cuando cambia el título o una ciudad, mostrar debajo «Se guardará como …» si difiere tras enfocar otro campo o durante la revisión. El valor tecleado permanece editable hasta guardar. |
| Editor, bloque 4 · R2 | Usar modos Ocultar, Imagen, Video subido y Enlace. Mostrar controles solo del modo elegido. En Enlace, indicar las redes admitidas, validar al salir del campo o al guardar y confirmar proveedor detectado. Ofrecer «Portada (opcional)» con el selector de imágenes de la biblioteca. Permitir cambiarla o quitarla sin perder el enlace y previsualizar la misma tarjeta y activación que en la ficha. Una URL inválida deja el borrador editable y señala el campo. Cambiar a Ocultar retira la presentación pública al guardar. |
| Catálogos · R4, R6, R7, R9 | `CatalogEditor` presenta bandera automática al capturar un ISO2 válido con archivo local. Con ISO2 vacío, sin archivo o inválido, mantener nombre y explicar el estado cerca del campo. Mostrar vista previa de formato para nombre y ciudades antes de guardar. Para Aerolíneas, reutilizar el selector de Biblioteca Visual y vista previa para agregar, cambiar o quitar el logo. Retirar la gestión de Destinos y de categoría de programa donde exista. Conservar la gestión de categoría de hotel. |
| Importación · R6, R7, R9, R10 | En CSV, el error de encabezado antiguo ofrece descargar/recrear la plantilla actual y volver a analizar. En la vista previa se ve el título formateado y Destino como texto. En Word, mostrar el candidato y su resultado antes de aplicarlo, mantener selecciones manuales y advertir por valores de vuelo sin equivalente. |
| Administración · R8 | En `SettingsEditor`, conservar «WhatsApp comercial». Indicar «Pega un número con código de país o un enlace de WhatsApp. La web usará el mensaje del programa». Con entrada válida, mostrar «Se guardará» con los dígitos antes de guardar y conservar la entrada editable. Para nueve dígitos o menos, mostrar «Incluye el código de país». Para URL no admitida, mostrar «Pega un enlace HTTPS de api.whatsapp.com, wa.me o web.whatsapp.com». Para otros errores de número, indicar el formato esperado. Asociar y anunciar el mensaje junto al campo. Distinguir permisos, conflicto y errores de otros campos. Conservar la entrada al fallar, habilitar su borrado y confirmar el guardado. Ante conflicto, cargar la versión reciente y permitir revisar la entrada pendiente. |
| Inicio y Operaciones · R4, R9 | En Inicio, conservar el destino como texto en búsqueda y exportación. En Operaciones, conservar el formato vigente y usar el texto migrado cuando el destino se use como alternativa en «Zona». Cuando se muestra país o aerolínea, agregar icono con nombre y fallback. Estados de carga, valores ausentes, orden y acciones de filas siguen los patrones existentes. |

## Evidencia de aceptación

Capturas de ficha y catálogo en 360/768/1280/1440 y de CMS en 1280/1440. Registrar una secuencia con teclado y lector de pantalla para galería y fechas, y la interacción con un recurso permitido, uno fallido y uno ausente. Documentar vista previa y error de WhatsApp con datos sintéticos. Verificar una tabla o tarjeta con ambas marcas, y otra con al menos una ausente. Usar la misma configuración móvil para comparar las medianas de LCP antes y después según R11.
