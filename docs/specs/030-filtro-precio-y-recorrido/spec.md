# Spec 030 · Filtro de precio y recorrido guiado en la portada

Estado: aprobada por el responsable el 2026-12-23 · Dos PR: primero la Parte A, después la Parte B · Web pública, de 360 a 1440 px.

## Objetivo

Que la agencia encuentre salidas dentro del presupuesto de su cliente y que quien entra por primera vez entienda para qué sirve cada parte de la portada.

## Parte A · Filtro de precio

| Id | Requisito | Aceptación |
|---|---|---|
| **R1** | Deslizador de rango | En «Afina tu búsqueda», justo después de «Fecha de salida», aparece «Precio por persona» con una barra y dos extremos, mínimo y máximo, en pasos de 100 USD. Los dos importes se leen encima y cambian mientras se arrastra. En móvil está dentro del panel «Filtros». |
| **R2** | Límites | Van del precio más bajo al más alto de todas las salidas publicadas y disponibles, redondeados a la centena hacia fuera. No cambian con la búsqueda ni con otros filtros. Si no hay al menos dos precios distintos, el filtro no se muestra. Un extremo en su límite no filtra. |
| **R3** | Qué se filtra | Se muestran los programas con al menos una salida cuyo precio vigente esté en el rango, extremos incluidos. El precio anterior tachado no cuenta. |
| **R4** | Combinación | Se suma a la búsqueda y a los demás filtros: buscar «roma» y elegir 2,000–4,000 deja solo los programas de Roma con salidas en ese rango. Con fechas o mes activos, la misma salida debe cumplir fecha y precio. La promoción se sigue evaluando por separado, como hoy. |
| **R5** | Tarjeta | Con el precio filtrado, «Desde» muestra el precio más bajo entre las salidas que cumplen, con su precio anterior y su condición, y «Próxima salida» la fecha más cercana entre ellas. «Menor precio» y «Mayor precio» ordenan por ese importe. Sin filtro de precio, la tarjeta no cambia. |
| **R6** | Cuándo se aplica | Al soltar el extremo, o tras una pausa breve si se usa el teclado. Mientras se arrastra no se recarga nada. |
| **R7** | Quitar y compartir | Aparece la etiqueta «Precio: USD 2,000 – 4,000» entre los filtros activos y se quita con un clic; «Limpiar» también lo borra. El rango va en la URL como `precio_min` y `precio_max`, así que se puede compartir y sobrevive a recargar. Los valores no válidos se ignoran y los invertidos se ordenan. |
| **R8** | Resto de reglas | Vuelve a la página 1, oculta los banners como los demás filtros (022 R3) y la URL filtrada no se indexa. Sin resultados se muestra el aviso actual. |
| **R9** | Accesible | Cada extremo se maneja con ratón, dedo y flechas, con zona táctil de 44 px, foco visible y nombre propio («Precio mínimo», «Precio máximo»). Los extremos no se cruzan. |

## Parte B · Recorrido guiado

| Id | Requisito | Aceptación |
|---|---|---|
| **R10** | Botón | «Cómo funciona», con icono, en el extremo derecho de la fila de filtros rápidos. No se desplaza con ellos. En móvil queda solo el icono, con el mismo nombre accesible. Aparece aunque no haya promociones. |
| **R11** | Inicio | Solo se abre al pulsar el botón, nunca por sí solo. No guarda nada en el navegador, no cambia la URL y no toca los filtros activos. |
| **R12** | Recuadro | Título, descripción, «Paso 1 de X» y a su lado «Anterior» y «Siguiente». En el primer paso «Anterior» está deshabilitado; en el último, «Siguiente» pasa a «Finalizar». Se cierra también con la «×» o Escape, y el foco vuelve al botón. |
| **R13** | Fondo y zona iluminada | Una capa oscura semitransparente cubre la página. En cada paso, la página se desplaza hasta la parte explicada, que queda clara, y el recuadro se coloca debajo; si no cabe, encima. Si la parte es más alta que la pantalla, se ilumina lo visible. El recuadro nunca se sale ni tapa por completo lo que explica. |
| **R14** | Pasos disponibles | Los pasos cuya parte no está en pantalla (por ejemplo, banners ocultos al filtrar, una búsqueda sin resultados o el blog sin artículos) se omiten y X se ajusta. |
| **R15** | Accesible | El fondo no se puede pulsar mientras está abierto. Un lector de pantalla anuncia cada paso. Con «reducir movimiento», los cambios son inmediatos. |

### Pasos y textos

| # | Parte iluminada | Título | Descripción |
|---|---|---|---|
| 1 | Ninguna, recuadro centrado | Bienvenido al centro de bloqueos de MegaTravel | Aquí podrás encontrar todos los programas con bloqueos, las promociones, las salidas y el detalle de cada programa. |
| 2 | Buscador y botón | Busca un programa | Escribe una ciudad, un país, el nombre del programa, la aerolínea o el código MTPE y pulsa «Buscar viajes». |
| 3 | Filtros rápidos | Filtros rápidos | Con un clic ves los programas de una promoción o los productos nuevos. «Todas las salidas» quita esta selección. |
| 4 | «X programas para descubrir» | Programas disponibles | Es el total de programas con salidas disponibles en este momento. |
| 5 | Panel de filtros (en móvil, botón «Filtros») | Afina tu búsqueda | Combina fecha, zona, país, mes, aerolínea y más. Los resultados se actualizan con cada cambio y «Limpiar» los quita todos. |
| 6 | Filtro de precio (solo tableta y escritorio) | Elige un rango de precio | Mueve los dos extremos según el presupuesto de tu cliente. Verás los programas con salidas en ese rango. |
| 7 | Banners de la grilla | Campañas vigentes | Aquí se anuncian las promociones y novedades. Se ocultan mientras buscas o filtras para dejar los resultados a la vista. |
| 8 | Orden y vista | Ordena los resultados | Ordena por salida más próxima, precio o duración, y elige entre tarjetas o lista. |
| 9 | Primera tarjeta: imagen y datos | Conoce el programa | Cada tarjeta indica la zona, el código MTPE, la duración, el origen, el destino y la próxima salida. Las cintas y etiquetas señalan sus promociones. |
| 10 | Primera tarjeta: precio | Precio desde | Es el precio más bajo del programa, con su condición. Si filtras por precio, es el más bajo dentro de tu rango. |
| 11 | Primera tarjeta: botones | Reserva o revisa el detalle | «Reservar» inicia la solicitud, «Ver más información» abre el programa completo y «Descargar descriptivo» te da el material para tu cliente. |
| 12 | Sección Mega Blog | Mega Blog | Artículos con novedades y destinos para inspirar tus ventas. Usa las flechas para ver más; cada artículo se abre en otra pestaña. |

En móvil, el paso 5 incluye el precio: «Toca «Filtros» para combinar fecha, precio, zona, país, aerolínea y más.».

## Enfoques considerados

- **Precio de la tarjeta:** mostrar siempre el más bajo del programa era más simple, pero podía enseñar un importe fuera del rango. Se elige la salida que cumple porque el filtrado ya se hace en el servidor sobre el catálogo en memoria y no añade consultas.
- **Límites del deslizador:** ajustarlos a cada búsqueda movería la barra bajo la mano de quien la usa. Se eligen límites fijos.
- **Recorrido:** una librería externa exige ADR y añade peso. Se construye con el diálogo nativo del navegador, que ya usa la web.

## No debe cambiar

Base de datos, Panel, Operaciones, API de programas, ficha, buscador, diseño de las tarjetas, paginación y los demás filtros. Sin dependencias nuevas.

## Pruebas obligatorias

- Programa con salidas a 2,999 y 4,299: aparece con 4,000–4,500 mostrando 4,299 y la fecha de esa salida; no aparece con 3,100–4,200.
- Búsqueda y precio juntos; fecha y precio que solo cumplen salidas distintas (no aparece).
- Extremos incluidos, un solo extremo, valores no válidos, invertidos y fuera de los límites en la URL.
- Arrastrar no navega; soltar navega una vez. Quitar la etiqueta y «Limpiar» devuelven los extremos a su sitio.
- Recorrido completo hacia delante y hacia atrás a 360, 768, 1280 y 1440 px, sin desbordes; con filtros activos y sin resultados; Escape, foco de vuelta y movimiento reducido.
