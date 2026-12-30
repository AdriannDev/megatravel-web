# Spec 022 · Ajustes de catálogo y ficha

**Estado:** aprobada por el responsable el 2026-12-16 · **Prioridad:** Must · **Base:** `develop` `4e6d0e4`

**Referencias:** [021](../021-ajustes-ficha-catalogo-cms/spec.md), [013](../013-web-home-rediseno/spec.md), [017](../017-web-publica-prototipo/spec.md), [plan](../../superpowers/plans/2026-12-16-022-ajustes-catalogo-y-ficha.md).

## Objetivo

Que la agencia vea antes los resultados del catálogo y que la ficha muestre mejor el contenido del programa. Corrige además los enlaces sociales bloqueados, el precio anterior ausente, la flecha invisible de los opcionales y la falta de fotos en el itinerario.

## Catálogo

| Id | Requisito | Aceptación |
|---|---|---|
| **R1** | Banner principal en móvil | Hasta 760 px solo aparecen los banners principales con imagen móvil. Los demás, incluidos los de video sin ella, no se muestran ni se descargan. Si ninguno la tiene, la sección no ocupa espacio. La rotación y los indicadores cuentan solo los visibles. Desde 761 px no cambia nada. El formulario de banners avisa de esta regla junto a la imagen móvil, que sigue siendo opcional. |
| **R2** | Banners de la grilla sin oscurecer | `inicio_grilla` y `rompetrafico` muestran la imagen con sus colores, sin degradado ni velo. Antetítulo, subtítulo, botón y contador, si existen, se leen con un fondo propio y acotado. |
| **R3** | Banners ocultos al buscar o filtrar | Con búsqueda, cualquier faceta, pestaña de promoción, cruceros o fechas activas no se muestran los banners de la grilla ni el que va entre resultados. Ordenar, cambiar de vista o de página no los oculta. Al limpiar vuelven. |
| **R4** | Fechas de salida | Es el primer filtro, siempre abierto, con el título «Fecha de salida», los campos «Desde» y «Hasta» y el texto «Selecciona las fechas en el calendario. Para una fecha exacta, elige el mismo día.». Usa el campo de fecha nativo, cuyo calendario se abre bajo el campo. Se aplica al elegir o borrar una fecha. Una fecha a medio escribir no se aplica. URL, validaciones, filtros combinados y uso sin JavaScript se conservan. |
| **R5** | Altura de las tarjetas | El aviso «¡Últimos cupos!» conserva su diseño actual. En las tarjetas de la misma fila que no lo tienen, el espacio sobrante se reparte entre zona, título, ruta, próxima salida y consulta. Precio y botones quedan a la misma altura en toda la fila. |
| **R6** | Datos de la tarjeta | Las tarjetas del catálogo, en cuadrícula y lista, muestran solo origen y destino. Se quitan países, banderas y aerolínea. La ficha y el CMS los conservan. Sustituye a R4 de la 021 en estas tarjetas. |

## Ficha

| Id | Requisito | Aceptación |
|---|---|---|
| **R7** | Enlaces de las redes | Los enlaces que abre el reproductor de Instagram, TikTok, Facebook, YouTube y Vimeo llegan a su página en una pestaña nueva sin el error de página bloqueada. El reproductor no puede cambiar la página de Megatravel. |
| **R8** | Tarjeta de Instagram | Diseño actual de la red, con esquinas redondeadas, aro de color en el perfil y acciones de línea. Sin cifras ni texto bajo la tarjeta. |
| **R9** | Tamaño de la publicación | Desde 761 px, en todas las redes verticales, la altura es el 90 % de la sección, con un mínimo igual al actual y un máximo de 780 px. Conserva la proporción y nunca supera su columna. En móvil no desborda. |
| **R10** | Precio anterior en salidas | Cada salida con precio anterior mayor que el vigente lo muestra tachado junto al precio, con su texto para lectores de pantalla. |
| **R11** | Flecha de opcionales | La flecha «siguiente» se distingue en reposo, al pasar el cursor, con foco y deshabilitada, en todos los carruseles que comparten el control. |
| **R12** | Experiencias | Título «Recuerdos que disfrutarán tus pasajeros» en el ancho disponible. Sin botón de pausa ni texto sobre las fotos. Las fotos se repiten hasta llenar la fila y el movimiento es continuo. Se detiene con el cursor, el foco o el dedo, y no se mueve si el sistema pide menos movimiento. Las repetidas se ocultan a lectores de pantalla. |
| **R13** | Programas relacionados | «Ver detalles» abre la ficha del programa, sin diálogo. |
| **R14** | Título y flechas del carrusel | El título del programa usa grosor 600. Cada flecha del carrusel principal lleva un círculo semitransparente de 44 px, visible sobre fotos claras y oscuras sin tapar la foto. |
| **R15** | Fotos del itinerario | En «Itinerario día a día» del CMS se eligen o suben fotos desde la Biblioteca Visual, se ordenan, se describen y se quitan, con los permisos y el control de versión de la galería. La ficha las muestra junto a los días. Se quita la etiqueta «Foto: …» sobre ellas. Guardar los días no altera las fotos, ni al revés. Clonar las conserva. |

## Ajustes del 2026-12-22

Pedidos por el responsable durante la ronda de comentarios en `develop`.

| Id | Requisito | Aceptación |
|---|---|---|
| **R16** | Botones de la tarjeta | «Ver salidas» pasa a «Ver más información» y abre la ficha desde el principio, sin ir a las salidas. «Ver descriptivo» pasa a «Descargar descriptivo» y abre en otra pestaña el enlace «Contenido para redes» del programa (portal de contenido). Sin ese enlace lleva a `#descriptivo` en la ficha (2026-12-29). «Reservar» sin enlace propio sigue llevando a las salidas. Los textos caben en todos los anchos y diseños. |
| **R17** | Azul eléctrico en la ficha | El título principal y todos los precios vigentes de la ficha usan `home-blue` (`#0049FC`): precio principal, salidas, tarifas, suplementos, opcionales, relacionados y barra móvil. El precio anterior tachado sigue en gris. Las tarjetas del catálogo no cambian. |
| **R18** | Cuadro de fechas de salida | Cabecera 17 px, «Salidas {año}» 12 px, meses 15 px, días 14,5 px y «Ver salidas con precios» 15 px. |
| **R19** | Blog en la ficha | La sección de blog del catálogo aparece también en la ficha, entre «Programas relacionados» y «Condiciones», con el ancho y los márgenes de la ficha. Sin artículos o con un fallo de lectura no se muestra y la ficha sigue disponible. No se imprime ni añade pestaña al menú de la ficha. |
| **R20** | Buscador por datos asignados | Busca solo en ciudades, países, zona, destino, nombre, aerolínea (nombre y código IATA), categoría y código MTPE. No cuentan itinerario, hoteles, notas, opcionales ni programas relacionados. Compara palabras completas, sin distinguir mayúsculas ni tildes. Si ningún programa tiene la palabra completa, vale el comienzo («estam» encuentra Estambul). Varias palabras deben cumplirse todas. |
| **R21** | Salto a las salidas | «Ver salidas con precios», «Salidas» y cualquier enlace a `#salidas` dejan visible el título «Elige tu fecha de salida», por debajo del menú fijo en tableta y escritorio y separado del borde superior en móvil. El foco sigue pasando al título. Desde 2026-12-29 vale para todas las secciones, también al llegar desde «Descargar descriptivo» o con una URL directa: la sección queda entre 0 y 26 px bajo lo que esté fijo. Si la persona se desplaza antes, no se la devuelve. |
| **R22** | Icono de vuelo (2026-12-24) | Junto a «Vuelo incluido» se muestra el avión de línea anterior, en `home-navy`, sin recuadro de fondo y a 28 px. Es decorativo. Sustituye al avión con estela del 2026-12-23. |
| **R23** | Relleno de la lista de salidas (2026-12-24) | Desde 761 px, el mes elegido va primero y completo. Si sobra alto junto al calendario, se completa con salidas de los meses siguientes y, si no quedan, de los anteriores más cercanos. Solo filas enteras y sin pasar del borde inferior del calendario. Un mes mostrado en parte lo indica en su título («Abril 2027 · 2 de 7 salidas»). Al cambiar de mes se recalcula: si el mes ya ocupa el alto, se ve solo ese mes. «Ver las N salidas» muestra todas y pasa a «Ver menos salidas»; no aparece si ya se ven todas. Hasta 760 px no hay relleno. Sin JavaScript se listan todas. |
| **R24** | Cabecera fija (2026-12-29) | En el catálogo y en la ficha, la cabecera blanca queda fija arriba; la barra azul informativa se va con el desplazamiento. En la ficha, desde 761 px, la barra de secciones empuja la cabecera al llegar arriba y esta reaparece al subir; mientras está fuera no recibe foco. Por debajo de 761 px no hay barra de secciones y la cabecera sigue fija. Con 480 px de alto o menos no queda fija. Anclas, filtros, foco por teclado y «Cómo funciona» respetan su altura. Mientras está fija sobre el contenido, la cabecera es blanca translúcida con desenfoque y sombra; arriba del todo vuelve a ser blanca y sin sombra. La barra de secciones recibe el mismo efecto al quedar fija. Durante el empuje ambas son opacas. Sin soporte de desenfoque o con transparencia reducida, el fondo es opaco y se mantiene la sombra. |
| **R25** | Franja de redes y espacio antes de Mega Blog (2026-12-29) | En la portada y en cada ficha, justo antes de Mega Blog, una franja de ancho completo, con el mismo gris del catálogo (`home-bg`) y sin borde (2026-12-30), dice «Síguenos en nuestras redes» y muestra los iconos de Facebook, Instagram, TikTok, YouTube y LinkedIn con sus colores, sin nombre visible. Va centrada en una línea desde 761 px; por debajo, el texto ocupa dos renglones a la izquierda y los iconos van a la derecha. Usa los mismos perfiles que el pie. En la ficha queda entre «Programas relacionados» y Mega Blog, con unos 30 px a cada lado (24 px en móvil). |
| **R26** | Diseño del rango de precio (2026-12-29) | «Precio por persona» muestra dos recuadros de solo lectura, «Mínimo» y «Máximo», y debajo la barra casi hasta los bordes del contenido. El comportamiento de la spec 030 no cambia. |

## No debe cambiar

Esquema de base de datos, JSON público, permisos, importaciones, documentos Word y PDF, Operaciones, orden y paginación del catálogo, y reproducción solo tras pulsar.

## Verificación

Web a 360, 768, 1280 y 1440 px. CMS a 1280 y 1440 px. La velocidad se mide en la versión final destinada a producción, no en esta spec. El responsable revisa capturas antes del PR.
