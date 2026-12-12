# UX · Gestión de programas y salidas

Spec 009 · SHA aprobado `a98f797` · Contrato de UX para Frontend · 2026-12-03
Enmienda (decisión del Board, 2026-12-07): se retira la vista previa del programa en el CMS (RF-32); los cambios se revisan ya publicados en la web. Las capturas 17 a 20 quedan como referencia histórica.

## 1. Objetivo y flujo

Producto mantiene un programa desde su ficha y opera sus salidas desde Inicio. Administrador también puede eliminar. Marketing consulta las mismas fichas, incluidos los borradores.

### Navegación y búsqueda (T9, T14)

Tras entrar en `/admin`, mostrar «Inicio» con «Publicadas» activa. Menú en orden: Inicio, Programas, Catálogos, Automatizaciones. Junto a Inicio, insignia con el mismo recuento que «Próximas a retirarse», con nombre accesible «N salidas próximas a retirarse». Conservar «Cerrar sesión».
La barra ofrece «Buscar programas», «Nuevo programa», «Importar Word» y «Ver catálogo público». Este último abre https://bloqueosmegatravel.pe/ en otra pestaña con `rel="noopener"` y lo anuncia en su nombre accesible. En la barra, en cada ficha del listado y en el editor, «Importar Word» es el mismo acceso reservado a 011, desactivado con la ayuda «Disponible con la importación de Word» hasta que exista el flujo.

La búsqueda por MTPE, nombre, destino o ciudad presenta enlaces «MTPE {código} · {nombre}» con destino y ciudades debajo. Actualizar al escribir, ignorar mayúsculas y tildes, descartar respuestas anteriores a la consulta vigente. Elegir un resultado abre el bloque 1. «Nuevo programa» abre un borrador con su nuevo MTPE.

### Inicio y acciones sobre salidas (01–03, T10, T12, T15)

- Indicadores: «Programas» abre el listado. «Salidas publicadas», «Próximas a retirarse» y «Cupos por revisar» activan la pestaña correspondiente. El vencimiento usa el día de la zona horaria configurada y la ventana de hasta siete días de la spec. La vigencia del cupo procede de `quotaReviewStatus`.
- Bajo los indicadores, en orden: «Publicadas», «Próximas a retirarse», «Cupos por revisar», «Borradores», «Retiradas», «Todas». Siguen «Buscar salidas», «Destino», «Promoción», «Mes», «Limpiar filtros» y el selector «Plana» / «Agrupada por MTPE». Cambiar de vista conserva pestaña y filtros.
- Orden de fila: selección, MTPE y programa, destino, fecha de salida y retiro, precio desde, precio anterior, cupo y revisión, Últimas plazas, promoción, estado, acciones. En vista agrupada, el encabezado desplegable muestra MTPE, nombre, número de salidas y precio mínimo del grupo. «Editar» abre el bloque 2 del programa. «Duplicar» crea un borrador con fecha +14 días y retiro recalculado. Anunciar la nueva fecha con enlace «Ver borrador».
- Precio desde, precio anterior, cupo, Últimas plazas, promoción y estado admiten edición en línea (§5). Cupo sin informar se lee «Sin informar». Con cero, mostrar **«oculta en la web»** junto al 0 y desactivar «Últimas plazas», incluso en el editor y al asignar cupos en lote. «Por revisar» lleva «Revisar» solo si se puede escribir. Renovar la vigencia con la versión mostrada y conservar el número de plazas.
- Con selección, mostrar «N salidas seleccionadas», «Asignar cupo» (valor y Últimas plazas opcional), «Confirmar cupos», «Aplicar promoción» (selector), «Quitar promoción», «Retirar», «Eliminar» según rol y «Limpiar selección». Seleccionar todo abarca las salidas filtradas, incluidos grupos cerrados. Limpiar selección al cambiar el conjunto filtrado. Mostrar cantidad y acción antes de aplicar. El lote se confirma una vez y completo.
- «Retirar» desde la fila o el lote abre «Retirar salidas», identifica las fechas y pide «Motivo de retirada» (§6). Elegir «Retirada» en el selector en línea abre ese diálogo solo para la salida editada, incluso si hay otras seleccionadas. La celda conserva su estado hasta que se confirme con un motivo válido y se guarde la retirada. «Cancelar» conserva estado y selección. «Eliminar» abre siempre el recuento de cascada descrito abajo.
- «Añadir salida rápida» abre un diálogo: programa por MTPE, precio doble, precio anterior opcional, cupo, días de anticipación y fecha. «Añadir otra fecha» y «Quitar fecha» actúan sobre la lista local. Junto a cada fecha válida, mostrar «Retiro: {fecha}» calculado con la regla de la 002. Pie: «Cancelar», «Guardar en borrador», «Publicar salidas». Un error en cualquier fecha conserva todas para corregir. Tras el éxito, cerrar, actualizar indicadores y anunciar «N salidas creadas en borrador» o «N salidas publicadas».

### Programas y eliminación (05, 07, T14)

`/admin/programas`: título «Programas», búsqueda y «Nuevo programa». Cada ficha muestra MTPE, título enlazado, destino, estado, «X/9 bloques listos», salidas activas y precio mínimo («Sin precio» si falta). Acciones: «Editar ficha», ~~«Vista previa»~~ *(retirada, Board 2026-12-07)*, «Importar Word», «Clonar» y, solo para Administrador, «Eliminar». Clonar abre el nuevo MTPE en borrador, con el contenido copiado, salidas en borrador e historial de cupos vacío.

El diálogo «Eliminar {nombre}» muestra MTPE o identificador visible, todos los tipos y cantidades devueltos por `previewDelete` y «Esta eliminación es permanente». Foco inicial en «Cancelar». Habilitar «Eliminar» tras cargar el recuento y enviar exactamente su par `{counts, token}`. Si cambia, renovar la previsión y exigir otra confirmación. Tras eliminar un programa, volver al listado y enfocar el siguiente título o el encabezado si se vacía. El mismo patrón rige para salidas y catálogos.

### Editor (08–16, T16–T18)

`/admin/programas/[id]`: MTPE, título, estado y «X/9 bloques listos». Acciones ~~«Vista previa»~~ *(retirada por decisión del Board, 2026-12-07; los cambios se revisan ya publicados en la web)*, «Guardar borrador», «Publicar», «Importar Word», «Clonar» y «Eliminar» según permiso y transición. En un programa publicado, guardar el contenido mediante «Guardar cambios». El índice enlaza a los nueve bloques e indica «Listo» o «Incompleto» además del número. El indicador usa la misma función sobre los datos guardados en ficha y listado. La completitud es informativa.

| Bloque | Contenido y operación | Suma 1 cuando… |
|---|---|---|
| 1. General, ruta y vuelo | Título, días, noches, destino, países, ciudades ordenables con sugerencias de los países elegidos, categorías, origen con sugerencias, naviera, aerolíneas, ruta y etiqueta de vuelo, etiqueta destacada y enlaces Meganet y Café Megatravel. | Hay título, días, noches, destino, al menos un país y una ciudad. |
| 2. Salidas y fechas | Misma edición y estados que Inicio. Mostrar regreso (salida + días − 1), retiro y días de anticipación por salida. El alta rápida empieza con el MTPE de la ficha. | Hay al menos una salida sin retirar. |
| 3. Galería y recursos | Enumerar imagen principal, galería y recursos descargables. Mostrar el aviso de medios de §6 y «Los documentos estarán disponibles con las descargas». | Incompleto en 009. |
| 4. Incluye, no incluye y recurso visual | Listas Incluye, No incluye y Requisitos, una entrada por línea. Recurso lateral: «Red social» (Instagram, TikTok o Facebook), «Video» (YouTube, Vimeo o MP4), «Imagen» con aviso, u «Ocultar». Pedir URL y mostrar previsualización en los modos con enlace. «Ocultar» guarda URL vacía. | Hay al menos una entrada en Incluye. |
| 5. Itinerario día a día | «Añadir día» o «Pegar itinerario». Editar título y descripción por día. «Subir» / «Bajar» mantienen el foco en el día movido. Fotos del itinerario con aviso de medios. | Hay al menos un día. |
| 6. Hoteles, tarifas y suplementos | Hoteles (país, ciudad, hotel, categoría del catálogo), tarifas y suplementos (concepto, importe) y notas «Ten en cuenta». «Añadir fila» en cada tabla. Hoteles y tarifas admiten «Pegar desde Excel». | Hay al menos una tarifa. |
| 7. Tours opcionales | «Elegir del catálogo» copia nombre, descripción e importe opcional. «Crear tour» muestra esos campos en la ficha. Guardar el tour nuevo en catálogo y programa en la misma operación. | Con tours o con la lista vacía, que se presenta como «Sin tours opcionales» (alternativa de §6 de la spec sin marca persistente). |
| 8. Experiencias de pasajeros | Mostrar título y aviso de medios. | Incompleto en 009. |
| 9. Relacionados y condiciones | «Automático por destino» si la lista está vacía. «Selección manual por MTPE» permite buscar, añadir, ordenar y quitar. Mostrar condiciones heredadas y permitir personalizarlas. | Hay texto de condiciones. |

Cada colección editable tiene «Guardar cambios» junto a sus filas. Guardar envía la colección completa con la versión del programa y actualiza la versión antes del siguiente guardado. Señalar «Cambios sin guardar» hasta confirmar. Al publicar, guardar primero las ediciones pendientes y detenerse en la primera que falle. Solo tras guardar, ejecutar `setProgramState` con destino `publicado` y motivo de §6. Conservar el estado vigente si falla la transición. En la 009, el estado del programa se muestra como texto y «Publicar» es la única acción que lo cambia. El selector de estado de cada salida ofrece solo las transiciones admitidas por la 002.

### ~~Vista previa,~~ Catálogos y automatizaciones (capturas 17–20 históricas; 26–29, T13, T18; ~~T19~~ retirada)

- ~~**Vista previa** en `/admin/programas/[id]/vista-previa`. Cabecera con MTPE, «Vista previa», «Card del catálogo», «Detalle del programa» y «Volver al editor». Abrir en Card; «Ver salidas» conduce al calendario del detalle y «Ver descriptivo» a su encabezado. Usar la card de 003 y el detalle de 004, con sus acciones, hero, calendario, listas, itinerario y hoteles. Cargar el contenido guardado en cualquier estado con sesión CMS; tratar salidas en borrador como publicadas, excluir las retiradas y aplicar las reglas de disponibilidad. Sin sesión, entrar por el login existente.~~ **Retirada (Board, 2026-12-07):** se retira la vista previa del programa en el CMS; los cambios se revisan ya publicados en la web. Las capturas `17-vista-previa-card-catalogo.png` a `20-vista-previa-detalle-incluye-hoteles.png` se conservan solo como **históricas** (referencia visual de card y detalle públicos).
- **Catálogos** en `/admin/catalogos/[tipo]`. Navegación por tipo: Países, Aerolíneas, Categorías de hotel, Tours opcionales, Destinos, Categorías, Orígenes y Navieras. Destinos corresponde a zonas. Cada vista muestra nombre, «Añadir», «Editar» y «Eliminar» según permiso. Formulario con «Nombre»; Países añade «Código ISO» (dos letras), Aerolíneas «Código IATA» y «Color de respaldo», Tours «Descripción» e «Importe» opcional. Guardar o cancelar devuelve al elemento. Usar copia propia si existe e insignia de código si falta o falla. Si un registro anterior carece de código, mostrar el nombre. Las ciudades se sugieren en el editor.
- **Automatizaciones** en `/admin/automatizaciones`. «Historial de cupos» permite elegir salida por MTPE y fecha. Cada entrada muestra fecha/hora, origen del cambio, autor o proceso, cupo anterior y nuevo. «Retiradas automáticas recientes» muestra fecha/hora, MTPE y salida, de más reciente a más antigua. Ambas secciones son de consulta.

## 2. Componentes y tokens

HTML nativo y utilidades del tema Tailwind de `src/app/globals.css`. Las variantes de esta tabla usan los tokens de T2 (`fd21476`).

| Patrón | Variante o token | Aplicación |
|---|---|---|
| Superficie y texto | `bg-cms-page`, `bg-cms-surface`, `text-cms-ink`, `text-cms-muted`, `border-cms-border` | Fondo, tarjetas, título, ayuda y límites de campos. |
| Acción | primaria `bg-cms-primary text-cms-on-primary`; secundaria `bg-cms-surface text-cms-ink`; destructiva `bg-cms-danger text-cms-on-danger` | Primaria para confirmar la operación; cancelar y acciones auxiliares secundarias. |
| Estado y foco | `text-cms-success`, `text-cms-warning`, `text-cms-danger`, `outline-2 outline-cms-focus` | Etiqueta escrita para cada estado. Subrayar enlaces en hover. Desactivado con `disabled` y explicación adyacente. |
| Escala del tema | `font-sans`, `text-sm`, `text-base`, `text-xl`, `font-semibold`, `gap-2`, `gap-4`, `p-4`, `rounded-lg`, `min-h-11`, `min-w-11`, `md`, `xl` | Ayuda, cuerpo, título; separación dentro y entre grupos; campos, acciones, puntos de corte. |
| [NUEVO] Tabla de salidas y editor por bloques | Tabla, tarjetas, listas, botones y campos nativos con las variantes anteriores | La fila comparte operaciones con el bloque 2; el índice indica la completitud por bloque. |
| [NUEVO] Diálogo de operación | Diálogo nativo, superficie, foco y variantes de acción anteriores | Agrupa alta, retirada, confirmaciones de lote y recuento de eliminación. |

## 3. Responsive

- **360 px:** botón «Abrir menú» antes de la búsqueda. Accesos de la barra en «Acciones». Indicadores en dos columnas; pestañas y filtros envuelven. Filas como tarjetas con MTPE y fecha de cabecera, etiqueta visible delante de cada valor. Acciones de lote en el flujo tras la selección. Editor con índice desplegable «Ir al bloque», campos y acciones apilados. Diálogos con desplazamiento vertical y botones alcanzables. Registros en una columna *(vista previa retirada, Board 2026-12-07)*.
- **768 px (`md`):** menú contraíble, búsqueda visible, filtros y formularios en dos columnas. Mantener tarjetas si las etiquetas necesitan más ancho. Índice encima del editor; catálogos y fichas en dos columnas.
- **1280 px (`xl`):** menú lateral y barra de accesos visibles, cuatro indicadores en una fila, tabla plana o agrupada; índice junto al bloque activo. Admitir salto de línea en nombres, importes y acciones. Mantener los mismos campos, orden de lectura y acciones en los tres anchos.

## 4. Estados y casos extremos

El esqueleto ocupa el lugar indicado y se oculta a tecnología de apoyo. Anunciar «Cargando» una vez por región. En fallo de lectura, mostrar «No se pudo cargar esta sección» y «Reintentar» dentro de la región afectada. Conservar filtros, bloque activo y contexto al reintentar. En fallo de escritura usar §6.

| Vista | Cargando | Vacío y recuperación | Conflicto y lectura de Marketing |
|---|---|---|---|
| Barra y búsqueda | Líneas de resultados bajo el campo | «Escribe un código, nombre, destino o ciudad»; sin coincidencias, «No encontramos programas. Prueba otra búsqueda». | Consulta sin conflicto de escritura. Marketing conserva búsqueda, catálogo público y navegación. |
| Inicio plano o agrupado | Siluetas de indicadores y filas | «No hay salidas en esta vista». Ofrecer «Limpiar filtros» o «Ver todas». | Recargar fila o selección afectada; conservar filtros. Marketing puede filtrar, agrupar y abrir fichas. Valores como texto, sin selección ni acciones de escritura. |
| Lote y alta rápida | Mostrar «Guardando…» en la confirmación | Sin selección, ocultar barra. Alta sin fechas: «Añade una fecha de salida». | En conflicto, mantener el diálogo e identificar los valores actualizados antes de confirmar de nuevo. Marketing carece de estos accesos. |
| Programas | Siluetas de fichas | «No hay programas» y «Nuevo programa» con permiso; búsqueda vacía de resultados ofrece «Limpiar búsqueda». | Actualizar ficha afectada. Marketing abre la ficha en solo lectura *(vista previa retirada, Board 2026-12-07)*. |
| Eliminación | Reservar espacio para el recuento | Recuento cero visible por tipo. Si ya desapareció el elemento, actualizar lista y cerrarlo. | Conflicto de recuento: §1. Solo Administrador ve el acceso. Fallo de previsión: «Reintentar», con confirmación desactivada. |
| Editor | Cabecera, índice y campos del bloque | Cada lista vacía ofrece su alta de §1. Marketing lee «Sin datos»; bloques 3 y 8 conservan su aviso. | Conservar edición local para copiar, cargar la versión vigente y ofrecer «Volver a editar». Marketing navega por el índice en solo lectura, con valores como texto *(vista previa retirada, Board 2026-12-07)*. |
| ~~Vista previa~~ *(Retirada, Board 2026-12-07)* | ~~Silueta de card o detalle según pestaña~~ | ~~Sin salidas visibles, usar el estado vacío del detalle público y conservar «Volver al editor».~~ | ~~Consulta sin conflicto de escritura. Marketing alterna ambas vistas.~~ **Retirada (Board, 2026-12-07).** |
| Catálogos | Siluetas de elementos | «Este catálogo está vacío». Ofrecer «Añadir» con permiso. | Si está en uso, conservar elemento y explicar §6. Marketing consulta tipos, nombres y códigos. |
| Automatizaciones | Siluetas en cada historial | «Elige una salida para ver su historial», «Esta salida aún no tiene cambios de cupo» o «No hay retiradas automáticas recientes». | Consulta sin conflicto de escritura; todos los roles pueden seleccionar salida y leer registros. |

Marketing ve «Solo lectura» junto al encabezado. Si una sesión pierde permiso al guardar, informar con §6 y actualizar las acciones disponibles. Tras guardar, anunciar el éxito sin mover el foco fuera de la operación. Con más de 50 elementos mantener búsqueda, filtros y grupos operables; dejar crecer la lista en vertical. Permitir que títulos largos ocupen varias líneas. Para imagen de ficha ausente o rota reservar su espacio con «Sin imagen»; los códigos de catálogo usan el respaldo de §1.

## 5. Interacciones y validaciones

- «Saltar al contenido» lleva al título de la vista. Orden de Tab: menú, búsqueda y accesos, encabezado, filtros o índice, contenido y acciones. Shift+Tab invierte el recorrido. En cambios de ruta, foco al título. En móvil, al cerrar menú o índice, devolver el foco al botón; al elegir bloque, enfocar su título.
- Búsqueda: Tab desde el campo recorre los enlaces en orden; Enter abre el resultado y Escape cierra y devuelve al campo. En pestañas, flechas cambian de pestaña, Inicio/Fin activan primera/última, Tab entra al panel. En grupos, Enter o Espacio alterna y se anuncia expandido/contraído.
- Edición en línea: botón con nombre «Editar {campo}, {MTPE}, {fecha}». Enter o Espacio abre; enfocar el campo con su valor vigente. Para «Retirada», seguir el diálogo de §1. Para los demás valores, Enter o «Guardar» envía solo ese campo con id y versión mostrada. Escape o «Cancelar» restaura el valor local. Cambiar el foco por sí solo conserva la edición. Al terminar, foco a la celda; si deja de pertenecer a la pestaña, a la siguiente fila o al encabezado de resultados.
- En un diálogo, identificarlo por su título, mantener Tab y Shift+Tab dentro, enfocar el primer campo (Cancelar en eliminación). Escape cancela mientras no se haya enviado la operación y devuelve el foco al disparador. Al guardar, impedir envíos repetidos, indicar «Guardando…» y anunciar resultado en región de estado. Errores de envío se anuncian como alerta.
- Validar un campo editado al salir y todo el formulario al confirmar. Asociar cada error al campo; en envío inválido, foco al primero. Cupo entero no negativo, precios y códigos según contrato; vacío opcional se conserva como tal. En «Otro», exigir texto tras quitar espacios. Al salir del editor con cambios, preguntar «¿Salir sin guardar los cambios?» con «Seguir editando» (foco) y «Salir sin guardar».
- Pegado: «Pegar itinerario» muestra un área de texto y «Dividir por días». Reconocer encabezados Día N, también en mayúsculas y con dos puntos. En hoteles o tarifas, «Pegar desde Excel» abre texto y «Revisar filas»; aceptar tabulador, punto y coma o coma. Mostrar vista editable con número de línea y error asociado; bloquear guardado mientras quede una línea inválida. «Cancelar» conserva la colección previa. «Guardar cambios» persiste la colección revisada.
- Casillas, selectores y controles de fecha conservan su teclado nativo. Cada acción por fila identifica su elemento; cada operación de ordenar tiene botones además de cualquier gesto. Mantener foco visible, contraste AA y objetivos táctiles de al menos 44 × 44 px, también para iconos y cierre.

## 6. Microcopy exacto

| Ubicación | Texto |
|---|---|
| Cupo 0 / ayuda de Últimas plazas | «oculta en la web» / «Últimas plazas requiere un cupo mayor que cero». |
| Vigencia del cupo / éxito | «Por revisar» · «Revisar» / «Cupo confirmado». |
| Retirada individual o por lote | «Motivo de retirada»: «Sin stock», «Solicitud del área», «Cambio de precio», «Otro». Con Otro: «Describe el motivo»; si falta: «Escribe el motivo de la retirada». Confirmación: «Confirmar retirada». |
| Publicación | Botón «Publicar». Motivo fijo de programa y de publicación en línea de salida: «Publicación desde el CMS». En alta rápida publicada: «Alta rápida». |
| Editor | «X/9 bloques listos» · «Guardar borrador» · «Cambios guardados» · «Programa publicado». |
| Medios del bloque 3, modo Imagen, fotos del itinerario y bloque 8 | «Llega con la Biblioteca Visual». Mostrar el aviso junto al elemento afectado. |
| Campo obligatorio / cupo inválido / línea pegada inválida | «Completa este campo» / «Introduce un número entero igual o mayor que cero» / «Línea {n}: revisa los datos antes de guardar». |
| «Nuevo programa» y diálogo de clonar / código MTPE no válido (no es `MTPE-NNNNN` ni un entero positivo) | «Introduce un código MTPE válido». Si el campo está vacío, usar «Completa este campo». Mostrar el mensaje junto al campo, sin enviar el formulario. |
| Fallo de conexión al escribir | «No pudimos confirmar el guardado. Revisa los datos actuales antes de reintentar». Acción «Ver datos actuales». |

| Código | Texto y recuperación |
|---|---|
| `conflict` | «Los datos cambiaron. Revisa la versión actual antes de guardar». Recargar la fila, bloque o lote afectado, sin repetir la escritura. En eliminación de catálogo en uso: «Este elemento está en uso. Quita sus referencias antes de eliminarlo». |
| `forbidden` | «Tu rol no permite realizar esta acción». Volver a la vista de consulta. |
| `validation` | «Revisa los campos indicados antes de guardar». Conservar valores y mostrar el error específico junto al campo. |
| `DUPLICATE_CODE` («Nuevo programa» y diálogo de clonar) | «El código MTPE ya existe. Introduce otro código». Conservar el formulario abierto y sus valores, sin navegar ni crear nada. |
| `NOT_FOUND` (lectura pública de la 002) | «No encontramos este programa». *(Nota de vista previa retirada, Board 2026-12-07.)* |

## 7. Criterios de aceptación UX

- [ ] UX-1. Las tres anchuras de §3 usan los tokens de §2. A 360 px cada operación cabe sin desplazamiento horizontal y mantiene un objetivo de al menos 44 × 44 px.
- [ ] UX-2. Teclado permite buscar y abrir una ficha, operar un grupo y una celda, seleccionar un lote y recorrer los nueve bloques *(vista previa retirada, Board 2026-12-07)*. Escape cancela la edición o el diálogo y restaura foco según §5.
- [ ] UX-3. Las vistas reproducen los estados de §4. Marketing conserva lectura, navegación, búsqueda y filtros; Administrador es el único rol con acceso a «Eliminar».
- [ ] UX-4. Inicio ofrece los cuatro indicadores, seis pestañas y filtros de §1. La insignia y la pestaña de retiros coinciden; cada grupo muestra su precio mínimo.
- [ ] UX-5. Cambiar cupo a cero muestra «oculta en la web» y desactiva «Últimas plazas». «Revisar» renueva la vigencia y conserva el cupo. Un conflicto actualiza la fila sin reenviar.
- [ ] UX-6. Retirar una o varias salidas exige uno de los cuatro motivos y texto para «Otro». Al elegir «Retirada» en línea y cancelar, la salida conserva su estado. Alta rápida muestra el retiro de cada fecha; duplicar crea un borrador a +14 días.
- [ ] UX-7. Ficha y listado presentan el mismo X/9 según los nueve criterios de §1. Los cuatro usos de medios muestran el aviso literal. «Publicar» registra el motivo fijo.
- [ ] UX-8. El pegado permite revisar cada día o fila antes de guardar. Una línea inválida conserva los datos y recibe un mensaje localizado. Crear un tour desde la ficha lo deja disponible en el catálogo.
- [ ] ~~UX-9. Vista previa permite alternar card y detalle, consultar salidas en borrador disponibles y regresar a la ficha. Un programa retirado sigue siendo consultable con sesión.~~ **Retirado (Board, 2026-12-07).**
- [ ] UX-10. Catálogos muestran respaldo local y el panel identifica antes, después y responsable de cada cambio. La eliminación confirma el recuento vigente y los tres errores de escritura usan los textos de §6.
