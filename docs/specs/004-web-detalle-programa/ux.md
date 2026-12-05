# UX · Detalle del programa

Spec 004 · Parte 1 · Aprobada · 7cabff9 · 2026-12-05. [Spec](spec.md)

## 1. Objetivo y flujo

Desde «Ver descriptivo», el agente de viajes llega al título del programa. Desde «Ver salidas», llega al calendario para comparar fechas, comprobar disponibilidad y reservar o pedir una cotización. En T19, el editor recorre este mismo detalle con los datos guardados.

| Orden de lectura | Contenido y jerarquía |
|---|---|
| 1. Cabecera | Zona, categorías, destacada, «Crucero» cuando corresponda y MTPE con guion. Título como encabezado principal del detalle. «Reservar ahora» es la acción principal y «Contactar asesor» la secundaria. Imagen principal y miniaturas recibidas. Resumen con días, noches, recuento de países y ciudades si es positivo, precio desde, datos de vuelo (etiqueta, ruta y nombres de aerolíneas) y salidas agrupadas por mes con ancla al calendario. [Captura 18](../../diseno/cms/capturas/18-vista-previa-detalle-hero.png) |
| 2. Destino y acciones | Países y ciudades en su orden, identificados por nombre. Debajo, barra con las acciones de §6. La copia y las opciones de compartir usan el enlace público recibido. |
| 3. Salidas | Encabezado «Elige tu fecha de salida» como destino de `#salidas`. Calendario mensual con semana de lunes a domingo y leyenda. Lista cronológica agrupada por mes. Cada fila reúne salida y regreso, precio por persona en doble, anterior si procede, promoción, cupo, marca de últimas plazas y acciones. [Captura 19](../../diseno/cms/capturas/19-vista-previa-detalle-salidas-calendario.png) |
| 4. Incluye y requisitos | Listas con sus propios encabezados y recurso configurado al lado. Las marcas de lista son decorativas. Imagen, video o publicación social según los datos. Sin recurso, las listas ocupan todo el ancho. [Captura 20](../../diseno/cms/capturas/20-vista-previa-detalle-incluye-hoteles.png) · [Configuración en la captura 11](../../diseno/cms/capturas/11-programa-editar-04-incluye-multimedia.png) |
| 5. Itinerario | Lista ordenada por día, con número, título y descripción en texto plano. Fotos laterales y pies cuando se reciben. |
| 6. Hoteles y precios | Hoteles con país, ciudad, hotel y categoría. Tarifas con tipo de habitación e importe USD. Suplementos con concepto e importe USD. Debajo, las notas «Ten en cuenta». Cada tabla lleva título y encabezados asociados a sus valores. |
| 7. Opcionales, experiencias y relacionados | Cada tour muestra nombre, descripción y su importe si existe. Collage de pasajeros con pie de foto asociado a cada imagen. En relacionados se reutilizan las cards 003 y sus tres acciones. [Captura 17](../../diseno/cms/capturas/17-vista-previa-card-catalogo.png) |
| 8. Condiciones y contacto | Condiciones del programa, notas de condiciones, enlace al documento completo y aviso legal, cada uno según el dato recibido. Contacto comercial ofrece correo, teléfono y WhatsApp disponibles. [Detalle público de referencia](../../diseno/web/detalle-programa.png) |

## 2. Componentes y tokens

| Elemento | Variante y aplicación |
|---|---|
| Superficies y lectura | Tema de `src/app/globals.css`, `font-sans`, `text-sm` secundario, `text-base` de cuerpo, `text-xl font-semibold` de sección y `text-3xl font-semibold` de título. Usar `rounded-lg`, `p-4`, `gap-2` dentro de un grupo, `gap-4` entre grupos y `gap-8` entre secciones. |
| Acciones y estados | Roles públicos `--color-web-*` de 003 T2 (sin tocar `--color-cms-*`; 003 P1 aprobada) para superficie, texto, texto secundario, borde, marca, reserva, texto sobre acción, aviso y foco. Reserva naranja, acción secundaria azul. Texto de promoción sobre superficie y color editorial como borde. [Contrato de la card, §2](../003-web-listado-programas/ux.md) |
| [NUEVO] Calendario y lista | Botones de fecha con `min-h-11 min-w-11`. Un día disponible lleva marca y nombre accesible, últimas plazas lleva signo distinto explicado en la leyenda, la selección añade contorno y estado pulsado. |
| [NUEVO] Barra y recurso visual | Botones para acciones locales y enlaces para navegación. Panel desplegable junto a Compartir. Fachada de reproducción con nombre del proveedor, botón y enlace de salida. Ambos reutilizan las variantes de superficie, acción y foco. |

## 3. Responsive

- **360 px.** Una columna en el orden de §1. Acciones y miniaturas envuelven. Calendario antes de las fichas de salida. Reservar al menos 308 px útiles para siete objetivos de 44 px, reduciendo el relleno del calendario si es preciso. Tablas como fichas con la etiqueta de cada valor. Recurso y fotos debajo de su texto.
- **768 px (`md`).** Resumen e indicadores en dos columnas si caben, barra en varias filas. Mantener calendario encima de la lista. Tablas a ancho completo. Las parejas de listas e imágenes solo comparten fila cuando ambas conservan su lectura.
- **1280 px (`xl`).** Galería a la izquierda y resumen a la derecha. Países, ciudades y acciones bajo la galería. Calendario a la izquierda y grupos mensuales a la derecha. Listas junto al recurso, itinerario junto a sus fotos y hoteles junto a tarifas. Mantener el orden de lectura y teclado de §1 al apilar.
- **Impresión.** Conservar título, MTPE, fechas, precios, contenido y condiciones en el flujo de lectura. Ocultar barra de acciones, navegación del calendario, botones de reserva y reproductores. Repetir encabezados de tabla y mantener cada fecha junto a su precio.

## 4. Estados y casos extremos

| Estado | Resultado visible |
|---|---|
| Ficha mínima | Conservar identificación y bloque de salidas. Omitir encabezado y espacio de cada bloque o subbloque opcional vacío de §1, incluidos vuelo, galería, notas, relacionados y contacto. Sin imagen principal mostrar las demás fotos recibidas. Si una imagen falla, omitirla y redistribuir el espacio. |
| Sin fechas o precio | Con cero salidas visibles, conservar el ancla y mostrar el vacío de §6 en lugar del calendario, resumen mensual y botones por salida. Sin precio desde, mostrar «Precio no disponible» en el hero. El importe anterior solo acompaña a un vigente. |
| Precio vigente y anterior | Hero con la primera salida que fija el mínimo, como en 003. En cada fila usar el precio de esa misma salida. Solo tachar el anterior si es mayor que el vigente. Acompañar ambos importes de etiquetas accesibles. El formato USD es «USD 1,499» en importes enteros y «USD 1,499.50» con céntimos (003 P2 aprobada). |
| Cupo y selección | Cupo positivo muestra «Disponibilidad: {n}». Cupo nulo omite el número. Cero excluye la salida también del calendario, del resumen y de sus recuentos. Mostrar «Últimas plazas» solo con la marca recibida. Omitir el origen de la fila. Si varias salidas comparten fecha, la selección las conserva todas. |
| Acciones según datos | Omitir CTAs de reserva o WhatsApp cuando falte su destino válido. Sin URL pública válida, desactivar Copiar enlace y Compartir y explicar el motivo. Descargas con URL HTTPS válida funcionan. A falta de URL, ocultar Word, PDF y «Contenido para redes» y mostrarlas desactivadas solo con `showPendingActions` (P2 aprobada). |
| Multimedia | Recurso ausente o inválido libera la columna. Instagram, TikTok, Facebook, YouTube y Vimeo comienzan con fachada local. Con permisos bloqueados permanece el enlace externo y se muestra la ayuda de §6. En MP4, controles nativos y precarga desactivada. En modo imagen, usar la imagen recibida con su alternativa. |
| Carga, fallos y volumen | El contenedor entrega los datos resueltos. Dentro del detalle, una copia fallida ofrece el enlace público seleccionable y un fallo de reproducción conserva el enlace al proveedor. Títulos largos, 51 salidas o más y listas extensas crecen verticalmente. |

## 5. Interacciones y validaciones

- El foco de entrada llega al título o a «Elige tu fecha de salida» según el enlace. Tab y Shift+Tab recorren acciones en orden de lectura, incluso al cambiar de ancho. Enter sigue enlaces, Enter o Espacio activa botones. Contorno `focus-visible:outline-2 focus-visible:outline-offset-2` en el color de foco público. Objetivos de 44 × 44 px como mínimo, contraste AA de texto normal 4,5:1, de texto grande, controles y foco 3:1.
- El calendario abre en el mes de la primera salida visible y la lista muestra todos los meses. «Mes anterior» y «Mes siguiente» cambian el mes mostrado, conservan el foco en el control y anuncian mes y año. Tab recorre los días con salida en orden cronológico. Los demás días son texto. Cada botón anuncia fecha completa, disponibilidad o últimas plazas y selección. Enter o Espacio filtra la lista, mantiene el foco en la fecha y anuncia el número de resultados. «Ver todas las salidas» restablece la lista y devuelve el foco a la fecha que se había elegido.
- «Reservar ahora» y «Reservar» abren Meganet en una pestaña nueva con aviso accesible. «Contactar asesor» abre WhatsApp con título y MTPE. «Cotizar ahora» añade la fecha de la fila activada. El enlace del correo y el del teléfono abren los respectivos gestores del dispositivo.
- «Compartir» anuncia expandido o contraído. Al abrir, enfocar la primera opción. Tab recorre los enlaces y el botón de copia. Escape o una nueva activación de Compartir cierra el panel y devuelve el foco al disparador. Anunciar resultado de copia en una región de estado. «Imprimir» abre el diálogo de impresión.
- «Reproducir» carga el contenido externo solo tras activación y con permiso. Al sustituir el botón, llevar el foco al reproductor identificado por proveedor. El enlace externo permanece accesible. Sin permiso, la ayuda y el enlace permiten continuar sin crear el marco externo.

## 6. Microcopy exacto

| Ubicación | Texto |
|---|---|
| Hero | «MTPE-{cinco dígitos}», «días», «noches», «países», «ciudades», «Desde», «Por persona en habitación doble», «Precio anterior», «Precio vigente», «Precio no disponible», «Crucero», «Países», «Ciudades», «Ver salidas con precios». Vuelo, categorías y destacada usan sus valores editoriales. |
| CTAs y contacto | «Reservar ahora», «Contactar asesor», «Reservar», «Cotizar ahora», «Se abre en una pestaña nueva». Mensaje de WhatsApp «Hola, quiero cotizar {título} ({MTPE}).» Desde una salida, «Hola, quiero cotizar {título} ({MTPE}) con salida el {fecha}.» |
| Barra y panel | «Word», «PDF», «Contenido para redes», «Imprimir», «Copiar enlace», «Compartir». Panel «Copiar enlace», «WhatsApp», «Correo», «Facebook». «Enlace copiado». Fallo «No se pudo copiar. Selecciona y copia el enlace». Sin URL pública «Este programa aún no tiene un enlace público para compartir». Descarga pendiente «Disponible próximamente». |
| Calendario y lista | «Elige tu fecha de salida», «Mes anterior», «Mes siguiente», «Disponible», «Últimas plazas», «Disponibilidad: {n}», «Regreso: {fecha}», «Ver todas las salidas». Anuncio «{n} salidas» («1 salida» en singular). Vacío «No hay salidas disponibles». Formatear fechas en español de Perú conservando el día civil. |
| Listas y recurso | «El viaje incluye», «El viaje no incluye», «Requisitos del viaje», «Reproducir», «Abrir en {proveedor}». Bloqueo «Para reproducir este contenido, acepta las cookies de terceros». |
| Itinerario y tablas | «Día a día del programa», «Día {n} · {título}», «Hoteles previstos y precios por persona», «Hoteles», «País», «Ciudad», «Hotel», «Categoría», «Tarifas», «Tipo de habitación», «Precio por persona», «Suplementos», «Concepto», «Importe», «Ten en cuenta». |
| Bloques finales | «Tours opcionales», «Experiencias de pasajeros», «Programas relacionados», «Condiciones del programa», «Ver términos y condiciones generales», «Contacto comercial», «Correo», «Teléfono», «WhatsApp». |

**Decisiones del Board aprobadas (2026-12-05, `task_059881548a11`, `gate_b1930816f89a`).** P1: email y teléfono de contacto se reciben por prop `contact`, sin migración. P2: las descargas Word, PDF y «Contenido para redes» se ocultan sin URL y se muestran desactivadas con `showPendingActions` (T19). P3: el inventario se fija con las capturas del repo y el cotejo `[FIG]` con `MEGA-TRAVEL-BLOQUEOS` se hace en revisión. P4 enlaza la entrega con los tokens `--color-web-*` (sin tocar `--color-cms-*`), el formato USD («USD 1,499» en enteros y «USD 1,499.50» con céntimos) y la card de 003. El menú «Compartir» incluye «Copiar enlace», «WhatsApp», «Correo» y «Facebook», y el código usa guion («MTPE-10038»).

**Diferencias documentadas para el cotejo en revisión.** La captura 19 dibuja fechas de cupo cero y usa «Últimos cupos»; R5 excluye esas fechas y usa «Últimas plazas». En la referencia web, relacionados presenta una sola acción y la cabecera muestra logos y banderas; R11 remite a las tres acciones de 003 y R2 identifica países y aerolíneas por nombre, sin enlazar imágenes externas.

## 7. Criterios de aceptación UX

- [ ] UX-1. Con datos completos aparecen los ocho grupos de §1. Con ficha mínima, quedan título, MTPE, duración, precio vacío, acciones aplicables y vacío de salidas, sin títulos opcionales sueltos.
- [ ] UX-2. Probar dos meses, dos salidas el mismo día y una de cupo cero. El calendario abre en el primer mes visible, permite navegar, seleccionar con teclado y restablecer. Verificar lista, recuentos, anuncio y foco tras cada paso.
- [ ] UX-3. Comparar cupos 4, nulo y cero, con y sin marca de últimas plazas entre las salidas visibles. Revisar §4 en resumen, leyenda y filas. Contrastar precio anterior mayor, igual, menor y nulo en hero y fila.
- [ ] UX-4. Con destinos válidos, reserva abre Meganet y cada WhatsApp contiene título y MTPE. Solo el de una salida incluye su fecha. Retirar los destinos y comprobar la desaparición de sus CTAs.
- [ ] UX-5. Imprimir, copiar y compartir desde teclado. Escape restaura el foco. Con enlace público ausente, copiar y compartir están desactivados. Comprobar descargas con URL y ambas configuraciones de `showPendingActions` según P2.
- [ ] UX-6. Con proveedor válido, antes de activar Reproducir hay fachada y enlace. Con permiso, activar carga el reproductor. Con permiso denegado se lee el aviso y funciona el enlace. Probar también MP4, imagen y recurso ausente.
- [ ] UX-7. Vaciar por separado cada lista, tabla, galería y bloque final. Desaparece solo el contenido afectado. Verificar itinerario en orden, tours sin importe, pies de foto, documento de condiciones, canales de contacto y tres acciones por card relacionada.
- [ ] UX-8. A 360, 768 y 1280 px comprobar títulos largos, 51 salidas, imagen rota, siete días por fila, objetivos táctiles, contraste, orden y foco de §5. Sin desplazamiento horizontal. En impresión se conservan fechas, importes y condiciones.
