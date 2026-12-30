# UX · Card del programa

Spec 003 · Parte 1 · Aprobada · 7cabff9 · 2026-12-05. [Spec](spec.md)

## 1. Objetivo y flujo

El agente de viajes identifica el programa, comprueba la próxima salida y el precio por persona, y decide si reserva o consulta el detalle. La misma card sirve en catálogo, relacionados y vista previa. La composición vertical sigue la captura 17 y el tachado toma como referencia la 01. [Card del catálogo](../../diseno/cms/capturas/17-vista-previa-card-catalogo.png) · [Precios](../../diseno/cms/capturas/01-inicio-salidas-tabla.png)

1. Imagen cuadrada con etiqueta destacada arriba y duración sobre una pastilla opaca en el borde inferior. Las etiquetas adicionales pasan al cuerpo si necesitan más espacio.
2. Zona y código en la primera línea del cuerpo. Título como encabezado del artículo, un nivel por debajo de la sección que lo contiene. Debajo, países y ciudades en el orden recibido, seguidos por una fila con la próxima fecha.
3. Separador, «Desde», precio anterior si corresponde, precio vigente en negrita y leyenda por persona. Cerrar con la acción principal «Reservar», la secundaria «Ver salidas» y el enlace de texto «Ver descriptivo».

## 2. Componentes y tokens

| Elemento | Variante y aplicación |
|---|---|
| [NUEVO] Card reutilizable | Artículo con superficie, borde, `rounded-lg` y `p-4` en el cuerpo. Imagen `aspect-square`. Agrupar los datos con `gap-2` y separar precio y acciones con `gap-4`. |
| Jerarquía | Tema de Tailwind importado en `src/app/globals.css`. Usar `font-sans`, `text-sm` para metadatos, `text-base` para cuerpo, `text-xl font-semibold` para título y precio vigente. |
| Color público [NUEVO, 003 T2] | Familia `--color-web-*` sin tocar `--color-cms-*` (P1 aprobada). Roles compartidos de superficie, texto, texto secundario, borde, marca azul, reserva naranja, texto sobre ambas acciones, aviso y foco. Aplicar estos roles también en 004. |
| Estados | Etiquetas con texto sobre superficie opaca. El color editorial de promoción se limita a un acento de borde junto al nombre. Foco con `focus-visible:outline-2 focus-visible:outline-offset-2` y color de foco público. Acciones `min-h-11 min-w-11`. |

## 3. Responsive

- **360 px.** La card ocupa el ancho disponible. Título, destinos y etiquetas crecen en vertical. Reservar y Ver salidas comparten fila si sus textos caben íntegros con sus áreas táctiles. Si falta espacio, se apilan en ese orden. Ver descriptivo ocupa la última fila.
- **768 px (`md`).** Conservar la card vertical dentro de la columna asignada. Alinear zona y código en extremos y permitir que el código pase a la siguiente línea.
- **1280 px (`xl`).** Mantener imagen cuadrada y cuerpo bajo la imagen como en la captura 17. El ancho de la columna lo decide el contenedor. En los tres tamaños, los textos largos envuelven y ninguna insignia cubre el título, el precio ni otra insignia.

## 4. Estados y casos extremos

| Datos recibidos | Presentación |
|---|---|
| Imagen disponible, ausente o rota | Mostrar la imagen con su alternativa. Ante ausencia o fallo, conservar el cuadrado con superficie de marca, texto «Sin imagen» y duración legible. |
| Salidas y precio | Próxima fecha de la primera salida disponible. El precio vigente es `fromPrice`. Tomar la primera salida cuyo precio doble coincide con él. Solo si su precio anterior es mayor, mostrarlo en `del` antes del vigente y distinguir ambos en la lectura asistida. |
| Lista vacía o precio nulo (R6) | Conservar identificación, etiquetas aplicables y acciones. Sustituir todo el grupo de precio por «Precio no disponible». Omitir próxima fecha, tachado y leyenda de habitación. Ver salidas conduce igualmente al estado vacío o a las fechas que haya recibido el detalle. |
| Etiquetas y cupo | Mostrar la destacada recibida, la promoción de la salida que fija el mínimo (en su defecto la primera promoción activa), «Últimas plazas» si alguna salida disponible trae la marca y «Crucero» si corresponde. El cupo numérico pertenece a la fila del detalle. Omitir zona, destinos o etiquetas ausentes sin dejar separadores. |
| Reserva sin URL HTTPS válida | Mantener «Reservar» desactivado con la ayuda contigua de §6. Las otras dos acciones conservan su destino. |
| Carga, error y volumen | La card recibe datos ya cargados. La espera o recuperación de datos pertenece al contenedor. Con listas de más de 50 ciudades, permitir saltos de línea y crecimiento vertical hasta la última ciudad. |

## 5. Interacciones y validaciones

Tab recorre Reservar, Ver salidas y Ver descriptivo. Shift+Tab invierte el recorrido y salta acciones desactivadas. Enter abre el enlace enfocado. Reservar anuncia la nueva pestaña y abre Meganet. Ver salidas lleva el foco al encabezado de `#salidas`, incluso vacío. Ver descriptivo lleva al título del detalle. Usar los destinos que pasa el contenedor, también en vista previa. El artículo y la imagen quedan fuera del recorrido de Tab.

Subrayar enlaces al pasar el puntero. Mantener visible el contorno de foco completo. Cada enlace mide al menos 44 × 44 px. Contraste mínimo de texto normal 4,5:1, de texto grande, controles y foco 3:1.

## 6. Microcopy exacto

| Ubicación | Texto |
|---|---|
| Identificación y destino | «MTPE-{cinco dígitos}», «{días} días / {noches} noches», «Países», «Ciudades», «Próx. salida» y fecha corta en español de Perú, conservando el día civil. |
| Importe | «Desde», «Por persona en habitación doble», «Precio anterior» y «Precio vigente» como etiquetas accesibles. Formato USD: «USD 1,499» en importes enteros y «USD 1,499.50» con céntimos (P2 aprobada). |
| Respaldo y estados | «Sin imagen», «Precio no disponible», «Últimas plazas», «Crucero». Destacada y promoción usan su texto editorial. |
| Acciones | «Reservar», «Ver salidas», «Ver descriptivo». Ayuda de reserva inactiva «Reserva no disponible». Aviso accesible de enlace externo «Se abre en una pestaña nueva». |

**Decisiones del Board aprobadas (2026-12-05, `task_059881548a11`, `gate_b1930816f89a`).** P1: paleta pública `--color-web-*` sin tocar `--color-cms-*`. P2: importes enteros sin decimales («USD 1,499») y dos decimales con céntimos («USD 1,499.50»). P3: marcador visual con tokens cuando falta imagen, sin enlazar imágenes externas. Código «MTPE-10038» con guion y ambos grupos de destinos (países y ciudades) según R2. Cuando el precio es nulo, se omite la próxima fecha según §4 y R6, aun si hay fechas.

## 7. Criterios de aceptación UX

- [ ] UX-1. Con la ficha de la captura 17 se leen duración, zona, MTPE con guion, título, países, ciudades y primera fecha en el orden de §1.
- [ ] UX-2. Con dos salidas al mismo mínimo, solo el anterior de la primera puede aparecer tachado. Probar anterior mayor, igual, menor y nulo. Con lista vacía o precio nulo se cumple §4.
- [ ] UX-3. Al combinar las cuatro etiquetas se leen todas. Sin promoción en la salida del mínimo se usa la primera activa. Sin marca de últimas plazas en las salidas, desaparece la insignia.
- [ ] UX-4. Con imagen ausente o rota se conserva el espacio. A 360, 768 y 1280 px, incluso con título largo y 51 ciudades, se leen todos los datos sin desplazamiento horizontal.
- [ ] UX-5. Con Meganet válido, recorrer las tres acciones con Tab y abrir sus destinos con Enter. Con URL ausente o inválida solo se recorren los dos enlaces internos y la ayuda queda visible.
- [ ] UX-6. Comprobar textos de §6, contraste de §5, objetivos mínimos de 44 × 44 px y foco visible sobre cada acción en las tres anchuras.

## Parte 2 · Catálogo público

Enmienda (Board, 2026-12-07): la presentación visual, el panel de filtros (rango `desde`/`hasta`, 9 grupos con `categoria_hotel` y buscador progresivo en Destino, sin Origen ni Programa, conservando `categoria` y `crucero` en URL), las pestañas de promoción, el orden «Destacados», la vista Tarjetas/Lista y las acciones de `ProgramCard` (`variant="home"`) en `/` se sustituyen por [`docs/specs/013-web-home-rediseno/ux.md`](../013-web-home-rediseno/ux.md) una vez aprobada la spec 013.

Borrador para el Board · Base `534f913` · [Spec, R9–R18](spec.md)

### 1. Objetivo y flujo

En `/`, el visitante busca un viaje, compara sus próximas salidas y precios y abre la ficha o la reserva. El recorrido sigue este orden.

1. Cabecera compartida con identidad Megatravel enlazada a `/` y navegación «Catálogo». Entre cabecera y búsqueda queda el punto de inserción del banner de 005. Mientras falte contenido, ocupa cero espacio.
2. Un único H1 «Programas de viaje». Debajo, buscador con etiqueta visible, panel de filtros, orden y botón «Buscar». Los cambios se aplican juntos al enviar.
3. Chips de consulta y filtros aplicados, «Limpiar filtros», encabezado «Resultados» y recuento. Después, grilla de artículos con títulos H3 y las tres acciones de la Parte 1. La composición vertical y el precio anterior siguen las [capturas 17](../../diseno/cms/capturas/17-vista-previa-card-catalogo.png) y [01](../../diseno/cms/capturas/01-inicio-salidas-tabla.png).
4. Navegación de páginas bajo la última card. Pie compartido con los canales de contacto configurados según 004 R17.

### 2. Componentes y tokens

| Elemento | Aplicación |
|---|---|
| [NUEVO] `PublicShell` | Agrupa identidad, navegación y pie de ambas rutas. Usar `bg-web-surface text-web-ink font-sans`, `text-3xl font-semibold` en H1, `text-xl font-semibold` en H2, `text-web-muted` para ayuda, `p-4` en móvil y `gap-8` entre secciones. |
| [NUEVO] `CatalogFilters` | Un formulario GET a `/`. Etiquetas sobre controles nativos, `border-web-border rounded-lg`, `gap-2` entre etiqueta y control, `gap-4` entre campos. Acción Buscar con `bg-web-brand text-web-on-brand`. Chip con texto y signo de quitar. |
| Grilla y navegación | Reutilizar `ProgramCard`, `gap-4` entre artículos. Subrayar enlaces al pasar el puntero. En toda la ruta, `focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-web-focus`, objetivos de 44 × 44 px y contrastes de Parte 1 §5. |

### 3. Responsive

- **360 px.** Buscador a ancho completo. «Filtros» despliega los siete campos en el flujo, uno por fila. Orden y Buscar permanecen accesibles con el panel cerrado. Chips en varias líneas, una card por fila y paginación que envuelve.
- **768 px.** Filtros visibles en dos columnas, etiquetas sobre cada control, grilla de dos cards.
- **1280 px.** Filtros visibles en cuatro columnas y cuatro cards por fila. Se mantiene el orden de lectura por filas. Los títulos, etiquetas de promoción y chips largos envuelven incluso dentro de una palabra.

### 4. Estados y casos extremos

| Estado | Qué ve el visitante |
|---|---|
| Carga inicial / transición | Durante la espera inicial, siluetas de cards con imagen cuadrada y líneas de texto, ocultas al lector. Al actualizar, conservar controles y selección, marcar resultados ocupados y anunciar la espera una vez. Sustituir el anuncio por el recuento al resolver. |
| Con resultados | Una card por programa publicado con al menos una salida disponible. Mostrar el marcador «Sin imagen» mientras no se entreguen medios. Las facetas reflejan el catálogo elegible completo. Los meses corresponden a salidas disponibles y las promociones a las vigentes hoy. |
| Cero coincidencias | Mantener controles, valores y chips. Mostrar el recuento cero y la acción «Limpiar filtros» hacia `/`. Ocultar grilla y paginación. |
| Catálogo vacío | Si no existe ningún programa elegible, mostrar el mensaje de catálogo vacío y «Volver a consultar» hacia `/`. Omitir los controles sin opciones, las cards y la paginación. |
| Error de lectura | Conservar cabecera y pie. En resultados, ofrecer «Reintentar» con la misma URL y consulta. Mostrar solo el mensaje de §6. |

### 5. Interacciones y validaciones

- Enter en búsqueda o «Buscar» envía consulta, filtros y orden, también sin JavaScript. Limitar la consulta a 120 caracteres. Todos sus términos deben coincidir en el contenido del programa, incluso repartidos entre campos. Admitir prefijos, tildes omitidas, diferencias de caja y código con o sin «MTPE-».
- País, zona, mes, duración, categoría y promoción son selectores de valor único con opción inicial neutra. Crucero es una casilla. Combinar todos los criterios por conjunción. Mostrar el mes en español y enviar `mes=YYYY-MM`. Duración envía `1-7`, `8-14` o `15+`. Promoción admite `activas` o una etiqueta vigente. Crucero marcado envía `crucero=1`.
- Tab y Shift+Tab recorren controles en orden visual. El panel móvil usa un control de divulgación nativo operable sin JavaScript. Con el panel abierto, Escape lo cierra y devuelve el foco a «Filtros». Cerrar conserva los valores. El resumen del disparador comunica el estado abierto/cerrado.
- Cada chip enlaza a la consulta sin ese criterio. Al quitarlo, mantener los demás y el orden, volver a página 1 y enfocar el chip siguiente o el buscador si era el último. «Limpiar filtros» abre `/`, vacía la consulta, repone el orden inicial y enfoca el buscador.
- Orden inicial por próxima salida ascendente y, en empate, por MTPE ascendente. Buscar y cambiar el orden reinician la página al enviar. Tras aplicar o paginar, enfocar el encabezado «Resultados» y anunciar el recuento mediante `role="status"`. Compartir, recargar o usar Atrás restaura controles, chips, orden y página desde la URL.
- Con más de 12 coincidencias, «Anterior» y «Siguiente» enlazan a la página contigua conservando consulta, filtros y orden. Mostrar la posición actual y omitir el enlace que sobrepase un extremo. Una página inválida muestra la primera y una superior al total muestra la última. Omitir de la URL los valores vacíos y predeterminados.

### 6. Microcopy exacto

| Ubicación | Texto |
|---|---|
| Portada y búsqueda | «Catálogo», «Programas de viaje», «Buscar programas», ejemplo «Destino, hotel o código MTPE», «Buscar», «Filtros». |
| Selectores | «País», «Zona», «Mes de salida», «Duración», «Categoría», «Promoción». Opciones neutras «Todos los países», «Todas las zonas», «Todos los meses», «Cualquier duración», «Todas las categorías», «Con o sin promoción». |
| Opciones | «{mes} de {año}», «De 1 a 7 días», «De 8 a 14 días», «15 días o más», «Cualquier promoción vigente», «Solo cruceros». Los demás valores conservan el nombre editorial. |
| Orden | «Ordenar por». «Próxima salida» (`proxima`), «Menor precio» (`precio_asc`), «Mayor precio» (`precio_desc`), «Menor duración» (`duracion_asc`). |
| Chips y recuento | «Búsqueda: {consulta}», «{filtro}: {valor}», «Solo cruceros». Nombre de la acción «Quitar {texto del chip}». «Limpiar filtros», «Resultados», «1 programa», «{n} programas», «Página {actual} de {total}», «Anterior», «Siguiente». |
| Espera y recuperación | «Buscando programas…», «No encontramos programas con estos filtros», «Por ahora no hay programas con salidas disponibles», «Volver a consultar», «No pudimos cargar los programas», «Reintentar». |

### 7. Criterios de aceptación UX

- [ ] UX-7. Abrir una URL con consulta, país, mes, duración, promoción y crucero. Recargar y comprobar campos, chips, resultados y orden. Quitar un chip, usar Atrás y limpiar todo. Repetir el envío del formulario con JavaScript desactivado.
- [ ] UX-8. Buscar un prefijo de ciudad, un hotel con tildes omitidas, el código con y sin prefijo MTPE y dos términos que coincidan en campos distintos. Al añadir un término ausente aparece el cero de §4. Comprobar los tres tramos en sus límites (7, 8, 14 y 15 días) y que un mes o promoción sin salidas elegibles queda fuera de sus opciones.
- [ ] UX-9. Con 25 coincidencias recorrer 12, 12 y 1 cards. Verificar recuento total, posición, enlaces de extremos, orden y foco. Con 12, ocultar paginación. Probar las cuatro ordenaciones, empate en próxima salida y página fuera de rango.
- [ ] UX-10. Comparar carga, cero coincidencias, catálogo vacío y fallo de lectura. Confirmar textos y destino de cada acción de §6. Tras reintentar una consulta que falló, se recuperan los resultados para esa consulta.
- [ ] UX-11. A 360, 768 y 1280 px comprobar 1, 2 y 4 columnas, imagen ausente, chip largo y más de 50 programas. Recorrer con teclado búsqueda, filtros, chips, cards, paginación y pie. Verificar Escape en móvil, foco visible, anuncios, áreas táctiles y ausencia de desplazamiento horizontal.

**Decisiones abiertas para el Board.** P4 recomienda (a) búsqueda en el snapshot cacheado con prefijos y todos los términos. Con (b), FTS de PostgreSQL, revisar UX-8 para flexiones en español y comprobar por separado prefijos y MTPE. P5 recomienda (a) mes, tramos y páginas de 12 compartibles. Con (b), el mes y su chip pasan a «Desde» y «Hasta» y la paginación se sustituye por «Ver más». Habrá que ajustar los textos de rango, el anuncio de cards añadidas, el foco y UX-7 a UX-9.
