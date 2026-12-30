# Spec 024 · Ajustes del Panel, la ficha, las promociones y los descargables

Estado: aprobada por el responsable el 2026-12-17 · Cuatro PR en orden: **A**, **B**, **C** y **D**. Panel y Operaciones solo escritorio (1280 y 1440 px). La web pública es responsive (360, 760 y 1280 px).

## Objetivo

Que el menú del Panel no tenga scroll propio, las imágenes de la ficha mantengan una proporción estable y la impresión salga ordenada. Además, que los programas tengan su categoría comercial, que las promociones recuperen los diseños de campaña de la agencia y que el Word y el PDF se vean cuidados.

## Requisitos

| Id | PR | Requisito | Aceptación |
|---|---|---|---|
| **R1** | A | Menú lateral fijo | En el Panel y en Operaciones, el menú ocupa todo el alto de la ventana y no se mueve al hacer scroll. Solo se desplaza el contenido. A 1280×800 y 1440×900 el menú no muestra barra de scroll propia. En ventanas más bajas puede desplazarse como último recurso. |
| **R2** | A | Sin contador en «Salidas y cupos» | El menú no muestra el número de salidas que se retiran pronto ni su aviso de error. Se elimina la consulta que solo lo alimentaba. |
| **R3** | A | Imágenes 16:9 en la ficha | La imagen principal, sus miniaturas y las fotos del itinerario usan 16:9 en todos los anchos, con recorte centrado. Los tours opcionales ya lo usan. |
| **R4** | A | Relacionados como el catálogo | Las tarjetas de «Programas relacionados» usan la proporción cuadrada de las tarjetas del catálogo, porque muestran la misma imagen. |
| **R5** | A | Impresión ordenada | En A4, la ficha muestra la imagen principal, todas las secciones en orden y las descripciones completas de los tours. Las imágenes de tours y relacionados salen cargadas, ninguna tarjeta, tabla o día se parte entre páginas y nada queda recortado a la derecha. Lo interactivo (botones, carruseles, diálogos) no se imprime. |
| **R6** | B | Categoría del programa | En «Datos, ruta y vuelo», campo opcional «Categoría» con Estándar, Confort o Plus. Vacío por defecto. Se guarda con versión (ADR-005) y queda en la auditoría. |
| **R7** | B | Filtro de categoría | El filtro «Categoría» del catálogo ofrece Estándar, Confort y Plus según la categoría del programa, no la de los hoteles. Solo aparecen las opciones con algún programa publicado. |
| **R8** | B | Distintivo en la ficha | Junto a «Precio desde» de la cabecera de la ficha se muestra el distintivo de su categoría, con texto alternativo «Categoría Estándar», «Categoría Confort» o «Categoría Plus». No aparece en las tarjetas. Sin categoría, no se muestra nada. |
| **R9** | C | Diseño y estilo de la promoción | Cada promoción tiene «Diseño de etiqueta» (Genérica, Fiestas Patrias, Semana Santa, Crucero Mega, Año Nuevo, San Valentín) y «Estilo de tarjeta» (Normal, Flash Sale, Triple Incentivo). Renombrarla no cambia el diseño. Las existentes conservan su aspecto: las Flash Sale siguen siéndolo y el resto queda en Normal con etiqueta Genérica. |
| **R10** | C | Cintas de esquina | Las tarjetas del catálogo sustituyen el chip amarillo por las cintas diagonales de la guía: Flash Sale amarilla, Triple Incentivo menta y «Nuevo» roja (o su texto propio), con brillo que se detiene con movimiento reducido. Prioridad: Flash Sale, después Triple Incentivo y después «Nuevo». La cinta no bloquea clics ni corta textos. |
| **R11** | C | Tarjetas destacadas | Flash Sale conserva su degradado naranja. Triple Incentivo usa el degradado azul de la guía con sus colores de botón, fecha y textos. Un texto azul de más de 18 caracteres pasa a franja superior. |
| **R12** | C | Etiquetas especiales | Las salidas de la ficha y las promociones del cuerpo de las tarjetas muestran la etiqueta según su diseño: Genérica, Fiestas Patrias (bandera), Semana Santa (boleto), Crucero Mega (barco), Año Nuevo (boleto dorado) y San Valentín (corazones), con los colores de la guía como tokens. |
| **R13** | C | Filtro de San Valentín | En el catálogo, el botón de una promoción con diseño San Valentín es blanco, con borde, corazón y texto rojos. Al seleccionarlo, el fondo pasa a rojo y el corazón, el texto y la marca de selección, a blanco (2026-12-30). Sigue filtrando por la promoción y muestra su texto aunque se renombre. |
| **R14** | D | Word y PDF con diseño | Sin logo. Imagen principal del programa al inicio, títulos de sección con el color de marca, días del itinerario destacados y cuadros para salidas, hoteles, tarifas y suplementos. Mismo contenido y orden que hoy. Siguen dentro del límite de 5 s y 2 MB, y el PDF sigue siendo accesible (etiquetado). |

## No debe cambiar

- «¡Últimos cupos!», la tarjeta naranja de Flash Sale y los datos de cada salida.
- Las tarjetas del catálogo siguen siendo cuadradas. Redes sociales y Experiencias conservan su formato.
- Permisos, rutas públicas y JSON del catálogo, salvo los campos nuevos de B y C.

## Referencias privadas

La guía de estilos de promociones y los tres SVG de categoría están fuera del repositorio, en la carpeta de auditoría. Los SVG pasan a `public/` en B.
