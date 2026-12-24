# Spec 026 · Ficha en acordeón, popup y pestaña de anulados

Estado: aprobada por el responsable el 2026-12-18 · Dos PR independientes: **A** (web pública) y **B** (Operaciones). La web pública es responsive (360, 760 y 1280 px); Operaciones, solo escritorio (1280 y 1440 px). Sin migraciones ni dependencias nuevas.

## Objetivo

Que la ficha del programa se recorra con menos scroll sin perder contenido para los buscadores, que el popup se cierre con facilidad y que en Operaciones se distingan las sillas separadas de las vendidas, con lo anulado y devuelto aparte.

## Requisitos

| Id | PR | Requisito | Aceptación |
|---|---|---|---|
| **R1** | A | Secciones en acordeón | «Incluye», «Itinerario», «Hoteles y tarifas» y «Tours opcionales» son barras desplegables con su antetítulo, su título y una flecha. Empiezan todas cerradas y se pueden abrir varias a la vez. Toda la barra se pulsa, también con teclado, y muestra el puntero de mano. Experiencias, Programas relacionados, Salidas y Condiciones siguen igual. |
| **R2** | A | Contenido disponible para buscadores | Todo el contenido de las cuatro secciones va en el HTML inicial, dentro de `<details>` nativo, con los mismos `h2` y `h3`. Nada se carga al abrir. Funciona sin JavaScript. Las copias de fotos del carrusel de experiencias siguen ocultas a lectores de pantalla y sin texto alternativo repetido. |
| **R3** | A | Enlaces a una sección | Al pulsar una sección en el menú fijo, o al entrar con `#incluye`, `#itinerario`, `#tarifas` u `#opcionales`, la sección se abre y la página va hasta ella, aunque ya se haya pulsado ese enlace antes. `#descriptivo` solo desplaza. |
| **R4** | A | Impresión | Al imprimir o guardar como PDF salen las cuatro secciones completas, aunque estén cerradas en pantalla, y quedan como estaban al terminar. |
| **R5** | A | Carruseles dentro del acordeón | Al abrir Itinerario o Tours opcionales, las flechas y los puntos del carrusel son correctos desde el primer momento. |
| **R6** | A | Menos espacio vacío | El espacio vertical de las secciones baja de 80 a 48 px en escritorio y de 40–48 a 32 px en móvil, y el que separa el título del contenido, de 32 a 24 px. Afecta a la presentación, Salidas, Experiencias, Relacionados y Condiciones. Las barras del acordeón van juntas. Nada queda pegado: hay al menos 24 px entre bloques distintos. |
| **R7** | A | Velocidad de Experiencias | El carrusel pasa de 20 a 35 px por segundo. Sigue deteniéndose con el ratón encima, al tocarlo, con foco y con movimiento reducido. |
| **R8** | A | X del popup | La X lleva un fondo circular oscuro que se ve sobre cualquier imagen, se oscurece al pasar el ratón y muestra el puntero de mano. Vale para todos los formatos. Mantiene 44 px y foco visible. |
| **R9** | A | Ritmo del popup de tres imágenes | Cambia cada 1 s (antes 2 s). Sigue deteniéndose con el ratón encima o con foco y queda fijo con movimiento reducido. |
| **R10** | B | Un documento por pasajero | En el formulario, las casillas se sustituyen por una lista «Documento» (Sin documento, DNI, Pasaporte, Carnet de extranjería). Al elegir uno aparecen N.º y Estatus, y Vencimiento solo en Pasaporte. Al cambiar de tipo se vacían N.º y Vencimiento. El servidor rechaza más de un documento por pasajero. |
| **R11** | B | Pasajeros con varios documentos | Si un pasajero ya tenía varios, el formulario muestra el Pasaporte (si no hay, el primero) y avisa de los otros. Se conservan mientras no se toque el documento; al cambiarlo y guardar queda solo el elegido. El cambio consta en la auditoría. |
| **R12** | B | Separaciones en amarillo | En la pestaña «Pasajeros», cada separación activa tiene fondo amarillo muy claro y el texto «N sillas separadas», para no depender solo del color. |
| **R13** | B | Pestaña «Anulados o Devueltos» | La ficha de la salida tiene una pestaña nueva, junto a «Pasajeros», con las separaciones devueltas, las reservas anuladas y los pasajeros anulados uno a uno. Muestra tipo, agencia, asesor, pasajero o número de sillas, motivo y fecha. Es de solo lectura, con su total en el nombre de la pestaña y un mensaje cuando no hay ninguno. |
| **R14** | B | «Pasajeros» solo con lo vigente | Muestra separaciones activas y pasajeros activos de reservas activas, numerados sin saltos. Una reserva activa cuyos pasajeros se anularon todos sigue visible como «Sin pasajeros activos», con su lápiz para añadir pasajeros o anularla. |
| **R15** | A | Sin botón «Imprimir» | La barra de herramientas de la ficha ya no muestra «Imprimir»; el resto de botones no cambia y se reacomoda sin huecos. Imprimir desde el navegador sigue funcionando (R4). |
| **R16** | A | WhatsApp flotante en la ficha | La ficha muestra el mismo botón flotante del inicio, a la derecha y centrado en vertical, en escritorio. El mensaje menciona el programa y su código. No sale al imprimir ni tapa los controles. En móvil no se añade: la barra inferior ya tiene «Cotizar», que abre WhatsApp. Sin número configurado no aparece. |
| **R17** | A | Icono de WhatsApp más fino | El icono del botón flotante pasa a un trazo fino y nítido, con el globo y el teléfono reconocibles, en el inicio y en la ficha. Contraste y tamaño del botón no bajan. |

## No debe cambiar

- El cálculo del cupo, los contadores, el dashboard y el historial de movimientos.
- Permisos: la pestaña nueva la ven los mismos roles que ven «Pasajeros»; Marketing no.
- El modal del itinerario completo, la galería, Word y PDF descargables, y el catálogo público.

## Datos

Sin migración. La tabla de documentos sigue admitiendo varios tipos por pasajero para no borrar lo ya registrado; el límite de uno se aplica en el servidor.

## Verificación

Tests de los archivos tocados, sensores y capturas: ficha cerrada y abierta a 360 y 1280 px, vista de impresión, popup sobre imagen clara y oscura, WhatsApp flotante en el inicio y en la ficha, formulario, y las pestañas «Pasajeros» y «Anulados o Devueltos» a 1280 px. Sin pruebas de velocidad.
