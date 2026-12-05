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
