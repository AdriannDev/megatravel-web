# Spec 025 · Ajustes de la ficha, el popup, Operaciones, reservas y dashboard

Estado: aprobada por el responsable el 2026-12-18 · Cinco PR en orden: **A**, **B**, **C**, **D** y **E**. Panel y Operaciones solo escritorio (1280 y 1440 px). La web pública es responsive (360, 760 y 1280 px).

## Objetivo

Que la ficha y el popup del inicio se vean limpios, que los tours propios tengan imagen y que Operaciones muestre lo que cada equipo necesita: columnas a su medida, cupos bien calculados, documentos de pasajeros, reservas de separación y estadísticas por aerolínea, categoría, asesor, zona y agencia.

## Requisitos

| Id | PR | Requisito | Aceptación |
|---|---|---|---|
| **R1** | A | Controles del carrusel del itinerario | Las flechas son iguales a las de la galería principal de la ficha (círculo oscuro translúcido con flecha blanca), con el mismo estilo compartido. Los puntos son pequeños, juntos (separación de 8 px aprox.) y centrados justo debajo de la foto; el área táctil sigue siendo de 44 px sin separar visualmente los puntos. |
| **R2** | A | Altura máxima del itinerario | En escritorio, la sección no supera la altura que tiene hoy en el programa 10035 (se mide en la preview de `develop` a 1280 y 1440 px y se fija como máximo). El texto de cada día se corta con «…» cuando no cabe. «Ver itinerario completo» sigue abriendo el modal con todo el texto. En móvil y en impresión no se recorta. |
| **R3** | A | Popup solo imagen | En los formatos «solo imagen» y «carrusel», la imagen cubre todo el popup, sin bandas ni fondos. La X flota sobre la imagen (icono blanco con sombra, sin fondo azul) y sigue siendo accesible (44 px, foco visible, Esc cierra). El carrusel no tiene flechas ni botón de pausa: cambia solo cada 2 s, se detiene al pasar el ratón o con foco, y con movimiento reducido muestra la primera imagen fija. Los textos de las diapositivas no se muestran; si la diapositiva tiene enlace, toda la imagen es el enlace. El formato «texto» solo cambia la X. |
| **R4** | B | Imagen en tours propios | En «Tours opcionales» del programa, cada tour propio tiene selector de imagen (el mismo de los tours del catálogo, carpeta de tours), opcional. Se guarda con versión y queda en la auditoría. La ficha la muestra; sin imagen sigue «Imagen no disponible». Al marcar «Añadir también al catálogo», la imagen pasa al tour del catálogo. |
| **R5** | C | Consolidado más limpio | Se quita el icono del avión con fondo azul de «Bloqueos disponibles». En «Columnas» desaparecen «Cupo inicial» y «Vista web». Los desplegables «Columnas» y «Más filtros» se cierran al hacer clic fuera o con Esc. |
| **R6** | C | Columna Categoría | El consolidado muestra siempre la columna «Categoría» (Estándar, Confort, Plus o «—»). |
| **R7** | C | Columnas por usuario | Las columnas opcionales que marca cada usuario se guardan en su cuenta y se mantienen al recargar, cerrar sesión o cambiar de computadora, hasta que las desmarque. Las columnas fijas siempre se ven. |
| **R8** | C | Cupo total en el Panel | En el Panel (celda «Cupos» de Salidas y cupos, edición de la salida y edición en lote), el número que se escribe es el **cupo total**, no el disponible, y el campo se llama «Cupo total». Ejemplo: cupo 9 con 2 vendidos (7 disponibles); se cambia a 16 → vigente 16, vendido 2, disponible 14. El movimiento de cupo registra la diferencia real (+7). |
| **R9** | C | Reservas y Ventas van a Operaciones | Al iniciar sesión, los roles Reservas y Ventas entran directo a Operaciones. El menú no les muestra las secciones del Panel y, si abren una dirección del Panel, se les lleva a Operaciones. Los demás roles no cambian. |
| **R10** | D | Documentos del pasajero | En el formulario de pasajeros, un recuadro «Documentos» con casillas DNI, Pasaporte y Carnet de extranjería. Cada documento marcado pide N.º y estatus (Pendiente, OK, Vencido); el pasaporte además pide vencimiento. Un pasajero puede tener varios. Los pasaportes ya registrados se conservan como documento Pasaporte. |
| **R11** | D | Reserva de separación | Al registrar, se elige «Reserva» o «Separación». La separación pide solo asesor, agencia, ciudad, estado y **cantidad de sillas** (sin N.º ID ni pasajeros). Las sillas separadas restan del disponible (también en la web) y se ven en un contador «Separados». Se puede editar, **devolver** (libera las sillas, con motivo, queda en el historial) o **completar** con pasajeros, que pasan a vendidos y liberan la separación. No se puede separar más de lo disponible. |
| **R12** | D | Contadores con separados | La pantalla de la salida muestra Cupo inicial, Cupo vigente, Vendido, Separados y Disponible = vigente − vendido − separados. |
| **R13** | E | Estadísticas por dimensión | El dashboard tiene un selector «Ver por: Aerolínea · Categoría · Asesor · Zona · Agencia». Cada vista muestra un gráfico de barras y una tabla. Aerolínea, Categoría y Zona (zona del programa): vigente, vendidas, separadas, disponibles y % de avance. Asesor y Agencia: sillas vendidas, separadas y reservas activas. Respeta el filtro de mes. Asesor y agencia se agrupan sin distinguir mayúsculas ni espacios. El gráfico muestra los 10 primeros y «Otros»; la tabla, todos. |
| **R14** | E | KPIs | Se mantienen Avance de ventas, Sillas disponibles, Salidas prioritarias y Sillas por gestionar. Se añaden Sillas vendidas, Sillas separadas, Reservas activas y Pasajeros con documentos por revisar (estatus Pendiente o Vencido en salidas futuras). |

## No debe cambiar

- La galería principal de la ficha, los tours del catálogo y el resto de formatos del popup, salvo lo indicado.
- Permisos de escritura de cada rol; Ventas sigue sin poder registrar reservas.
- Lo que ya muestra el consolidado, salvo R5 y R6; los cálculos de Operaciones, salvo los separados.
- Rutas públicas y JSON del catálogo, salvo la imagen de los tours propios.

## Datos

- B: `optional_tours.media_asset_id` opcional (migración 0018 con rollback).
- C: preferencias de columnas por usuario (migración 0019 con rollback).
- D: documentos por pasajero y separación en reservas (migración 0020 con rollback). Patrón ampliar y después contraer: las columnas de pasaporte actuales se copian y se retiran en una spec posterior.
