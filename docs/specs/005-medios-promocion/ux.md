# UX · Medios y promoción

Spec 005 · Aprobada · `59fbba6` · 2026-12-05 (`gate_a83aaa1018d1`). [Spec](spec.md) · [API](api.md)

## 1. Objetivo y flujo

Quien visita la portada puede descubrir una promoción, reproducir su video o abrir un artículo. En el detalle del viaje puede ver las fotos del programa y leer los testimonios gráficos de pasajeros. La 005 entrega los componentes públicos y los medios ordenados. La 003 Parte 2 compone la portada y la 004 Parte 2 conecta la ruta de detalle. La gestión editorial corresponde a la 010.

| Lugar | Qué ve y qué puede hacer el visitante |
|---|---|
| Hero de portada | Una pieza 16:9 a la vez, con título editorial, subtítulo opcional y enlace si existe. Con varias piezas, recorrerlas en orden con «Anterior» y «Siguiente», sin avance automático. Precargar la primera imagen cuando sea el primer medio. |
| Rompetráfico | Franja entre bloques de portada. Una o dos piezas 16:9 en orden de publicación configurado (`position`). Cada título y enlace pertenece a su pieza. |
| Inicio de grilla | Franja inmediatamente antes de los programas. Misma composición que el rompetráfico. Si una pieza tiene fecha límite, su contador aparece debajo del título, fuera del arte. |
| Popup | Sobre la portada, un diálogo identificado por el título de la promoción, con cierre, pieza 16:9 y enlace opcional. Cerrar permite continuar la visita desde el punto de entrada. |
| Mega Blog | Encabezado «Mega Blog» y hasta seis artículos recientes en el orden recibido. En cada tarjeta, miniatura de R2, categoría y fecha breve en español (`formatShortDate`), título, descripción corta y un enlace al original. La imagen, los metadatos y la acción siguen la jerarquía de la [captura 25](../../diseno/cms/capturas/25-mega-blog.png). |
| Galería del programa | Solo fotos (decisión del Board, 2026-12-07, en coherencia con `saveProgramMedia`): foto principal y miniaturas de `gallery` por `position`, cada una con alternativa editorial; la principal del detalle recibe `preload`. Si falta la principal, presentar las fotos disponibles. Los vídeos del programa se muestran mediante el recurso visual con embeds; los promocionales, en banners y promociones. La galería mixta queda como posible mejora para la spec 010. |
| Collage | Bajo «Experiencias de pasajeros», presentar las fotos del slot `passenger` por `position`, cada una con su pie editorial en un `figcaption` cuando exista. El lector puede asociar cada pie a su foto incluso cuando el collage se apila. [Detalle 004](../004-web-detalle-programa/ux.md) |

### Decisiones del Board aprobadas (2026-12-05, `gate_a83aaa1018d1`)

- **UX R5/R10 (opción A):** tomar como máximo las dos primeras piezas activas por `position` en cada franja (`rompetrafico` e `inicio_grilla`) y solo el primer popup activo por `position`. Cerrar ese popup termina la intervención en esa visita.
- **UX R9 (opción A):** con URL ausente o inválida, presentar «Sin imagen». Si una URL válida falla tras la entrega del HTML, conservar el cuadrado opaco (`bg-web-surface`), la alternativa y la duración, sin añadir una isla cliente.
- **Decisiones técnicas de la spec (P1–P4 opción A, P5 registrada):** imágenes optimizadas con `sharp` y videos subidos con controles nativos y precarga desactivada sin transcodificar (P2-A); el Mega Blog lee la última selección guardada por el cron `sync-mega-blog` (P3-A); backups en `BACKUP_R2_BUCKET` (P4-A) y orígenes HTTPS confirmados antes del despliegue en `develop` (P5).

## 2. Componentes y tokens

| Elemento | Variante y uso |
|---|---|
| Superficie y texto | `bg-web-surface text-web-ink` bajo imágenes y texto. `text-web-muted` para fecha, categoría y pies. `border-web-border` para contornos. Título y acción sobre superficie opaca, también cuando el arte tiene transparencia. |
| Enlace, botón y foco | Enlaces subrayados en `text-web-brand`. Acción destacada y respaldo de marca en `bg-web-brand text-web-on-brand`. En controles, `focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-web-focus`. |
| Escala | `font-sans`, `text-xl font-semibold` para encabezados, `text-base` para texto y `text-sm` para metadatos. `p-4`, `gap-2` dentro de la tarjeta, `gap-4` entre piezas, `rounded-lg` y `min-h-11 min-w-11` para controles. [Tema público](../../../src/app/globals.css) |
| [NUEVO] HomeHeroBanner y PromoBannerStrip | Hero navegable y franjas de piezas ordenadas. Comparten superficie, enlace, foco y variante de reproducción de VisualResource. |
| [NUEVO] PromoPopup y MegaBlogSection | Diálogo de promoción y grilla de artículos. Reutilizan los mismos tokens de superficie, texto y acción. |
| ProgramCard, DetailPhoto y VisualResource | Conservan la composición de card y detalle. Ajustar imágenes a su espacio con dimensiones reales y `sizes` acordes al ancho mostrado. |

## 3. Responsive

| Ancho | Portada y popup | Detalle y Mega Blog |
|---|---|---|
| 360 px | Hero a ancho del contenido. Dos piezas de una franja se apilan. El contador puede envolver por unidades. Modal con margen lateral, cierre visible y desplazamiento vertical interno si hace falta. | Galería antes del resumen, miniaturas en varias filas, collage y blog a una columna. Pies y enlaces largos crecen en vertical. |
| 768 px (`md`) | Dos piezas de una franja comparten fila a partes iguales. Una sola ocupa la fila. Modal centrado con arte proporcional y texto debajo. | Miniaturas bajo la principal. Collage y blog en dos columnas, en orden de lectura por filas. |
| 1280 px (`xl`) | Hero y franjas alineados con la grilla. Popup centrado, con ancho máximo de 768 px. | Galería junto al resumen como en 004. Collage y blog en tres columnas. Seis artículos forman dos filas. |

El formato 16:9 se aplica al medio promocional (original de imagen de 1200 × 675 px). Títulos, contador y enlaces tienen altura propia. A los tres anchos, la navegación, los textos y el cierre caben sin desplazamiento horizontal.

## 4. Estados y casos extremos

| Caso | Presentación y recuperación |
|---|---|
| Imagen en carga | Reservar su espacio con las dimensiones conocidas y una superficie opaca estática, decorativa para lectores de pantalla. Título, pie y enlace pueden leerse durante la descarga. |
| Card válida, incluso transparente | Imagen sobre `bg-web-surface`, alternativa descriptiva y duración legible. «Sin imagen» queda fuera del DOM. Las zonas transparentes muestran solo la superficie. |
| Card sin imagen o con descarga fallida | Sin URL utilizable, cuadrado de marca con «Sin imagen» y duración. Si una URL válida falla tras la entrega del HTML, conservar el cuadrado opaco (`bg-web-surface`), la alternativa y la duración sin añadir isla cliente (UX R9-A aprobada). |
| Foto de detalle ausente o rota | Omitir la foto afectada junto con su pie y redistribuir las restantes. Si la galería o el collage quedan vacíos, retirar su encabezado y espacio. Mantener el resto de la ficha. |
| Ubicación de portada vacía | Con cero piezas publicadas y vigentes, omitir el bloque completo, incluidos sus controles y márgenes. Los límites de vigencia incluyen el primer y último día en la zona horaria de la agencia. |
| Pieza con fallo de medio | Conservar el título editorial y el destino seguro. Si el video externo falla, conservar el enlace al proveedor. Si falla un video subido, mostrar el aviso de §6. El cierre del popup sigue disponible. |
| Miniatura ausente o rota | Sin `imageKey` utilizable, respaldo de marca («Sin imagen») en el espacio de la imagen. Si una URL válida falla tras la entrega del HTML, conservar la superficie opaca (`bg-web-surface`) y la alternativa sin añadir isla cliente (mismo criterio que `ProgramCard`). Conservar siempre los datos del artículo y el enlace. Una sincronización fallida conserva la selección anterior. Con cero artículos, omitir toda la sección. |
| Contador | Mostrarlo solo en inicio de grilla con `countdownEndsAt`. Al llegar a cero, retirar los dígitos y mostrar «Cuenta regresiva finalizada». La vigencia de la pieza sigue sus fechas editoriales. |
| Contenido extenso | Admitir títulos y pies de varias líneas. Una galería de 51 fotos conserva el orden y crece verticalmente. Los artículos disponibles ocupan sus celdas sin tarjetas de relleno. |

## 5. Interacciones y validaciones

- Tab y Shift+Tab recorren los controles en orden visual. Enter sigue enlaces. Enter o Espacio activa botones. Objetivos de al menos 44 × 44 px, texto normal con contraste 4,5:1 y controles, foco y texto grande con 3:1. Las fotos estáticas quedan fuera de la tabulación. Las decorativas llevan alternativa vacía.
- En el hero, «Anterior» y «Siguiente» recorren circularmente las piezas, conservan el foco en el botón y anuncian posición y título una vez. Con una sola pieza, omitir ambos controles. El cambio de pieza detiene el video anterior.
- En promociones con destino seguro (ruta local o HTTPS), el enlace identifica la pieza por su título. Un destino inválido deja la pieza como contenido de lectura. Reproducir video y seguir una promoción son dos controles independientes.
- Los videos de R2 usan controles nativos y precarga desactivada. Para YouTube/Vimeo, activar «Reproducir» carga el reproductor con permiso y le entrega el foco. Mantener «Abrir en {proveedor}» como alternativa. El contador muestra además la fecha y hora de término en la zona de la agencia para lectura asistida, sin anuncios por segundo.
- Al abrir el popup activo, guardar el foco previo, hacer inerte el fondo y enfocar «Cerrar promoción». El diálogo tiene `role="dialog"`, `aria-modal="true"` y nombre asociado al título. Tab desde el último control y Shift+Tab desde el primero vuelven al otro extremo. Escape y el botón cierran, detienen el video y devuelven el foco al elemento previo o al encabezado principal si se abrió al entrar. Recordar el cierre por `id` y `updatedAt` en `sessionStorage`. Una revisión nueva vuelve a ser elegible.
- Cada artículo tiene un único enlace HTTPS al original en la misma pestaña. Su nombre accesible incluye la acción y el título. Categoría, título y resumen son texto plano. Un artículo con destino inseguro se excluye.

## 6. Microcopy exacto

| Ubicación | Texto |
|---|---|
| Promoción con destino | «Ver promoción». Nombre accesible «Ver promoción: {título}». |
| Navegación del hero | «Anterior», «Siguiente». Anuncio «Promoción {n} de {total}: {título}». |
| Diálogo | Título editorial. Botón «Cerrar promoción». |
| Inicio de grilla | «Termina en {d} d {hh} h {mm} min {ss} s». Para lectura asistida «Termina el {fecha} a las {hora} ({zona})». Al vencer, «Cuenta regresiva finalizada». |
| Video | «Reproducir», «Abrir en {proveedor}», «Para reproducir este contenido, acepta las cookies de terceros». Fallo «No se pudo reproducir el video». |
| Card y respaldo de miniatura | «Sin imagen». En el detalle se conserva el texto alternativo editorial para cada foto disponible. |
| Collage | «Experiencias de pasajeros». Pie editorial de la foto si existe. |
| Blog | «Mega Blog», «Abrir artículo original». Nombre accesible «Abrir artículo original: {título}». |

Las vistas públicas consumen lecturas de servidor. Los códigos de error de escritura y sincronización manual corresponden a las pantallas de la 010.

## 7. Criterios de aceptación UX

- [ ] UX-1. Capturar a 360, 768 y 1280 px con título y pie largos. Comprobar las columnas de §3, proporción 16:9 del arte, ausencia de desplazamiento horizontal, contraste y objetivos de §5.
- [ ] UX-2. Probar cada ubicación vacía, con borrador y fuera de vigencia. Desaparecen pieza, controles y espacio. En ambos límites de fecha de la agencia aparece la pieza publicada. Dos piezas mantienen su orden al apilarse.
- [ ] UX-3. Con dos piezas en el hero, recorrer ambas solo con teclado y volver a la primera. Verificar foco, anuncio y reproducción bajo demanda. Solo la primera imagen del hero de portada recibe precarga si abre la secuencia.
- [ ] UX-4. Probar inicio de grilla sin límite, a un segundo del límite y después del vencimiento. El reloj solo aparece con límite y termina con el texto de §6, sin cifras negativas ni anuncios por segundo.
- [ ] UX-5. Abrir el popup, tabular en ambos sentidos y cerrar primero con Escape y en una sesión nueva con el botón. Verificar restitución del foco, fondo operable tras el cierre y supresión de la misma revisión al recargar la pestaña.
- [ ] UX-6. Comparar 0, 1, 6 y más de 6 artículos en el origen. Conservar hasta los últimos seis válidos en el orden recibido. Verificar los campos, el enlace de cada tarjeta, respaldo de miniatura y conservación de artículos ante fallo de la sincronización o cero artículos extraídos.
- [ ] UX-7. Inspeccionar la card con imagen transparente, sin URL y con descarga fallida. Con imagen válida, «Sin imagen» está ausente del DOM desde la carga y el fondo es opaco. Con URL ausente se lee el respaldo. Ante fallo posterior de una URL válida se conserva el cuadrado opaco, la alternativa y la duración sin isla cliente, manteniendo ProgramCard como componente de servidor (UX R9-A).
- [ ] UX-8. Suministrar galería de fotos y collage con pies distintos (decisión del Board, 2026-12-07: la galería del detalle es solo de fotos en coherencia con `saveProgramMedia`; los vídeos del programa van en el recurso visual con embeds, los promocionales en banners y promociones, y la galería mixta queda como posible mejora para la spec 010). Comprobar orden, asociación foto–pie y precarga solo de la foto principal del detalle. Retirar la principal y romper una foto del collage. Permanecen las demás fotos. Vaciar el collage elimina también su título.
- [ ] UX-9. Probar un banner sin destino, uno con ruta local y otro con URL insegura. Solo el destino permitido crea un enlace. Comparar los nombres visibles y accesibles con §6 y comprobar que reproducción y navegación se activan por separado.
