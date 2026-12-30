# QA · Spec 017 · Portada y ficha contra el prototipo

Fecha: 2026-12-12 · Rama `AdriannDev/s017-detail` · Prototipo `prototipos-mega-web/operaciones-next` @7ab149e (`/programas/10104`).

## Entorno

- App: `next dev -p 3100` sobre una base de QA con datos sembrados: 90017 (programa completo, «Turquía y Grecia Clásica»), 90018 (programa mínimo) y 90019–90023 (relacionados).
- Las imágenes de R2 no se resuelven en este entorno. Por eso aparecen «Galería en preparación» y los marcadores de imagen, y no se ven las fotos del itinerario ni las experiencias. La comparación visual de esas piezas queda pendiente para la preview de `develop`.
- Herramientas: `impeccable shot` para las capturas de página completa, y Playwright con axe-core 4 para el teclado, axe, impresión y la prueba sin JavaScript (script desechable, sin dependencias nuevas).

## Capturas (`qa/`)

| Ancho | Prototipo | App | Otras |
|---|---|---|---|
| 360 | `detail-360-proto.png` | `detail-360-app.png` | `detail-360-dialog-app.png` (itinerario completo), `detail-360-minimal-app.png` |
| 768 | `detail-768-proto.png` | `detail-768-app.png` | — |
| 1280 | `detail-1280-proto.png` | `detail-1280-app.png` | `detail-1280-dialog-app.png`, `detail-1280-minimal-app.png` |
| Portada | `home-{360,768,1280}-proto.png` | `home-{360,768,1280}-app.png` | (tarea 2) |

## Teclado, axe, impresión y sin JS (ficha 90017)

| Comprobación | Resultado |
|---|---|
| Al llegar, el foco pasa al H1. El primer Tab desde el inicio llega a «Saltar al programa». | OK |
| Diálogos de contacto, itinerario, suplementos y relacionados: se abren con Enter, tienen título accesible, el Tab no sale a la página, Escape y el clic en el fondo cierran el diálogo y el foco vuelve al botón que lo abrió. | OK (el itinerario muestra 12/12 días y los suplementos, 4/4 filas) |
| Calendario: «Mes siguiente» salta al siguiente mes con salidas. Un día del resumen elige esa salida y enfoca su fila. | OK (`2027-01 → 2027-02`, `article#salida-2027-02-11`) |
| Carruseles: «Anterior» empieza desactivado, «Siguiente» desplaza la pista y los puntos miden 44 × 44. | OK |
| Barra de secciones fija: el ancla lleva a la sección, `aria-current` la sigue y el título no queda debajo de la barra. | OK (título a 179 px del borde superior) |
| A 360 px, la barra móvil no tapa el último enlace del pie. | OK (enlace hasta 617 px, barra desde 697 px) |
| Sin desbordamiento horizontal a 360, 768 y 1280 px. | OK (0 px) |
| Movimiento reducido: desplazamiento instantáneo. | OK |
| Impresión (UX12): se ocultan la cabecera, el pie, la barra de secciones, la barra móvil y el reel; el itinerario sale completo. | OK (12 días) |
| Sin JavaScript (UX9): el itinerario completo y todos los suplementos se ven, y los botones de diálogo se ocultan. | OK (12 días, 4 filas) |
| axe a 360, 768 y 1280 px | Solo `color-contrast` en el antetítulo `#6f8198` (D4a, ver D-03) y `region` en la franja superior heredada (D-04). Corregí los fallos nuevos de contraste (recuento por mes, «N días más», etiquetas de ciudad y marcador de imagen) y el landmark duplicado de relacionados. |

## Hallazgos

| ID | Página | Sev. | Hallazgo | Estado |
|---|---|---|---|---|
| H-01 | Portada | P2 | Sin WhatsApp configurado, la cabecera no mostraba «Equipo comercial». | Corregido: siempre se muestra y, sin WhatsApp configurado, usa el contacto por defecto del prototipo. |
| H-02 | Portada | P2 | La pareja de banners del final del catálogo no seguía la proporción 1.4fr/1fr hasta 530 px. | Corregido en `promo-banner-strip.tsx`. |
| H-03 | Portada | P3 | Filtros en hoja inferior, beneficios con desplazamiento automático y proporción del hero (H20–H22 de `brechas.md`). | Se mantienen (decisión de la tarea 2). |
| D-01 | Ficha | P1 | Error de Next en desarrollo: «unstable value `new Date()` while prerendering» (año del pie dentro del fallback de Suspense). | Corregido: render en tiempo de petición con `connection()`, como en la portada, y fallback sin pie. |
| D-02 | Ficha | P2 | Se mostraban 0 países y 0 ciudades en programas sin esos datos. | Corregido: se ocultan; días y noches se muestran siempre. |
| D-03 | Ambas | P2 | El antetítulo `#6f8198` a 11 px tiene un contraste de 3,98:1 sobre blanco y 3,74:1 sobre `#f6f8fb` (WCAG AA pide 4,5:1). | Resuelto en la spec 006 por decisión del Board del 2026-12-14. El token `--color-home-eyebrow` pasa a `#566b84`. |
| D-04 | Ambas | P3 | axe `region`: la franja superior azul está fuera de los landmarks. | Abierto (shell heredado). |
| D-05 | Ficha | P3 | En Windows, las banderas emoji se ven como letras («TR», «GR»). | Solo en el entorno: con `flagUrl` de R2 se muestra la imagen. |
| D-06 | Ficha | P3 | A 360 px, la cabecera muestra «Equipo comercial» en lugar del menú hamburguesa del prototipo. | Decisión de la tarea 2 (no hay menú móvil en el alcance). |
| D-07 | Ficha | P3 | El CTA dice «Reservar ahora» (spec) y el prototipo, «Reservar Ahora». | Se sigue la spec. |
| D-08 | Ficha | P3 | Los reels de YouTube o Instagram ya no se reproducen dentro de la página: se muestra la portada con enlace a «Ver publicación», sin iframe de terceros. Los MP4 sí se reproducen. | Decisión de privacidad. |
| D-09 | Ficha | P3 | Los H3 siguen en negrita; con el preflight del prototipo se ven con peso 400. | Se mantiene por jerarquía. |
| D-10 | Ficha | P3 | Las páginas 404 y de error siguen usando el shell anterior. | Fuera de alcance (no son archivos de la tarea). |
| D-11 | Ficha | — | Fotos, experiencias e itinerario con imágenes no verificados visualmente (R2 no está disponible en QA). | Pendiente para la preview de `develop`. |

Veredicto de la ficha: **APROBADO CON NOTAS** (sin P0 ni P1 abiertos).
