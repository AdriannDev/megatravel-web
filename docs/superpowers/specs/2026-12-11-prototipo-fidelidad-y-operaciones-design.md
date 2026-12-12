# Diseño: fidelidad al prototipo y web de Operaciones

Fecha: 2026-12-11 · Estado: **aprobado** por el responsable del producto (2026-12-11)

## 1. Intención

Megatravel tiene un prototipo navegable (`C:\Users\KelingMireyaMachacua\prototipos-mega-web`) que define cómo deben verse y comportarse las cuatro zonas del producto:

| Zona | Ruta | Para quién |
|---|---|---|
| Portada y catálogo | `/` | Público y agencias |
| Ficha del programa | `/programas/[codigo]` | Público y agencias |
| CMS | `/admin` | Producto, Marketing, Administrador (y lectura para Ventas y Reservas) |
| Operaciones | `/admin/operaciones` | Área de Reservas, más lectura para el resto |

El objetivo es doble:

1. **Fidelidad total** al prototipo en lo visual y en la UX (orden de secciones, componentes, interacciones, modales, estados y textos).
2. **Funcionalidad real**: el CMS alimenta la web pública; Operaciones sustituye el Excel con el que Reservas controlaba bloqueos, cupos, reservas, pasajeros y plazos, y es quien manda sobre el cupo que ve la web.

Lo construido hasta hoy (specs 001–005, 009, 013) se conserva donde encaja y se adapta donde el prototipo dice otra cosa.

## 2. Fuente de verdad

- **Prototipo de referencia:** carpeta `prototipos-mega-web`. Contiene `operaciones-next/` (portada, ficha, montaje del CMS y Operaciones), `cms-prototipo/src/` (interfaz del CMS) y `prototipo landing/src/` (ficha del programa). Las carpetas `guias-desarrollo/` y `prototipo/` que cita su README pertenecían a una versión anterior y no se usan.
- **Congelar la referencia:** el prototipo tiene cambios sin commitear sobre `e7e5cc4`. Antes de la primera spec de construcción, el responsable hace commit en ese repo y cada spec cita el SHA que usa como referencia.
- **Regla de prioridad:** cuando prototipo y specs aprobadas no coinciden, **manda el prototipo**, también en datos y reglas, con estas excepciones decididas por el responsable:
  - Los precios son **siempre en USD** (el selector USD/PEN del prototipo no se implementa).
  - **Aerolínea y origen son del programa**, no de cada salida (el prototipo los repite por salida; aquí no).
  - **Roles y permisos** los define la sección 4, no el prototipo (que no tiene control de roles).
- Las specs ya aprobadas que choquen con esta regla se enmiendan en la spec de la fase que las toque, citando este documento.

## 3. Objetivos, no objetivos y antiobjetivos

**Objetivos**
- Las cuatro zonas se ven y se comportan como el prototipo, con datos reales en PostgreSQL.
- Operaciones controla el cupo de cada salida y la web muestra el disponible sin intervención manual.
- Cinco roles con permisos comprobados en el servidor.
- Los datos personales de pasajeros solo los ven y editan quienes deben.

**No objetivos**
- Sincronización con Google Drive y conciliación por correo (spec 012, v1.1).
- Chatbot (RF-50).
- Precios en otra moneda que USD.
- Una app o un login separados para Operaciones: vive en la misma app Next.js, bajo `/admin/operaciones`, con la misma sesión.

**Antiobjetivos** (sería un fracaso aunque funcione)
- Dos fuentes de verdad para el cupo (CMS y Operaciones editándolo a la vez).
- Pantallas montadas sobre datos falsos que luego haya que rehacer.
- Datos de pasajeros accesibles desde la web pública, en el bucket público de medios o en registros sin control de acceso.
- Perder la accesibilidad ya ganada (foco visible, objetivos táctiles, AA donde el diseño no fija color) al copiar el aspecto.

## 4. Roles y permisos

Se añaden dos roles a los tres actuales (`marketing`, `producto`, `administrador`): **`ventas`** y **`reservas`**.

| Capacidad | Administrador | Producto | Marketing | Reservas | Ventas |
|---|---|---|---|---|---|
| Ver todo el CMS | Sí | Sí | Sí | Sí | Sí |
| Programas: datos, salidas, tarifas, itinerario, catálogos | Edita | Edita | Ve | Ve | Ve |
| Contenido visual: imágenes de programas, galería, Biblioteca, banners, popups, Mega Blog | Edita | Edita | **Edita** | Ve | Ve |
| Promociones: crear y editar | Edita | Ve | **Edita** | Ve | Ve |
| Promociones: asignar a salidas | Sí | **Sí** | No | No | No |
| Eliminar programas, salidas, promociones, banners | Sí | No | No | No | No |
| Administración (usuarios, configuración, historial) | Edita | Ve historial | No | No | No |
| Ver Operaciones | Sí | Sí | Sí | Sí | Sí |
| Operaciones: datos internos de la salida (tipo, cupo inicial, estado operativo, umbral, plazos, tarifa interna) | Edita | **Edita** | Ve | Ve | Ve |
| Operaciones: movimientos de cupo (ampliación, devolución) | Edita | **Edita** | Ve | **Edita** | Ve |
| Operaciones: ver reservas y pasajeros (incluidos pasaporte y nacimiento) | Sí | Sí | **No** | Sí | **Sí** |
| Operaciones: reservas, pasajeros, notas, imágenes, acciones sobre plazos | Edita | Ve | No | **Edita** | Ve |

Notas:
- Marketing ve el resto de Operaciones (cupos, consolidado, alertas, ventas) pero **no** las reservas ni los pasajeros: las rutas, pestañas y columnas de reservas y pasajeros se ocultan y se rechazan en el servidor para ese rol.
- Ventas ve todos los datos de pasajeros porque trata directamente con ellos: es quien los recoge y se los pasa a Reservas, que los registra.
- Eliminar sigue siendo exclusivo del Administrador (002 R8); el prototipo no lo restringe, pero la regla de roles es del responsable, no del prototipo.
- Se resuelve el conflicto P1 detectado en el análisis: queda **una sola** acción de asignar promoción (la de `salidas/actions.ts`, para Producto y Administrador) y se elimina `assignPromotion` de `promociones/actions.ts`.

## 5. El cupo: Operaciones manda

**Regla**
- Cada salida tiene en Operaciones un **cupo inicial** (garantizado con la aerolínea) que fija Producto.
- Los **movimientos** (ampliación, devolución, no devuelto) ajustan el cupo: `cupo vigente = inicial + Σ movimientos`.
- **Vendidos** = número de pasajeros de reservas **activas** de la salida (1 pasajero = 1 PAX). No se escribe a mano.
- **Disponible** = `max(0, cupo vigente − vendidos)`.
- La web pública muestra ese disponible en cuanto cambia.

**Un solo lugar donde se guarda, dos pantallas que lo escriben**
- El cupo inicial y los movimientos se guardan **solo** en las tablas de Operaciones. No hay un segundo valor editable en el CMS.
- **Producto asigna el cupo inicial al crear la salida en el CMS** (alta manual, alta rápida y CSV de la 011): el campo es obligatorio y se guarda directamente en Operaciones. Una salida no se crea sin cupo inicial.
- Producto también puede cambiar el cupo después, cuando lo pidan, desde Operaciones o desde las acciones de cupo del CMS («Asignar cupo» en Inicio). En los dos casos el cambio se registra como **movimiento** de Operaciones con su motivo. *Decisión del diseñador: así no se rompe la fuente única y el CMS sigue siendo útil mientras no existan las pantallas de Operaciones (fase 4).*
- `departures.quota` sigue existiendo como el valor que lee la web, pero es **derivado**: lo recalcula el servidor (disponible) en la misma transacción que la reserva, el pasajero o el movimiento que lo cambia, sube `version` e invalida la caché pública (`updateTag`). Nadie lo escribe a mano.
- `quota_history` registra cada cambio con un nuevo origen `operaciones`. Si algún día se hace la sincronización con Drive (spec 012), escribirá también como movimiento de Operaciones.
- «Confirmar cupos» y la vigencia de cupos (`quotaReviewedAt`) se revisan en la spec 016: con Operaciones como fuente pueden desaparecer o pasar a Operaciones.

**«Últimos cupos»**
- Se muestra **automáticamente** cuando el disponible baja del umbral de la salida (definido en Operaciones).
- Producto puede además **forzarla** a mano (se mantiene `last_seats` como forzado manual; `last_seats_threshold` pasa a ser el umbral de Operaciones).

**Datos actuales**
- Todos los datos actuales son ficticios. Los programas y la operación real se cargarán desde cero, así que no hace falta transición: las migraciones pueden convertir o reiniciar los datos de prueba sin conservarlos.

**Estado operativo y web**
- Estados operativos: abierta, en reducción, cerrada, anulada. Cerrar o anular exige motivo.
- **Cerrar o anular en Operaciones retira la salida de la web** y deja el motivo en `state_changes` (fuente `operaciones`).
- **Reabrirla en Operaciones la republica sola.** Mientras esté cerrada o anulada en Operaciones, el CMS no puede publicarla (la acción se rechaza con un mensaje que lo explica).
- Sin cupo vigente o sin disponible, la salida se muestra según la regla de la web (agotada o «últimos cupos»), sin retirarse sola.
- **Tipos de salida:** bloqueo y tarifa publicada. Las dos se ven en la web y su cupo viene de Operaciones. Solo los bloqueos generan alertas de T/L.
- Umbral de «últimos cupos»: se define por salida en Operaciones (como en el prototipo). La visibilidad del número de cupos en la web sigue en el CMS (`quotaVisible`). *Decisión del diseñador; la spec de la fase 2 puede ajustarla.*

## 6. Modelo de Operaciones (nuevo)

Entidades, todas ligadas a una salida del CMS por su id (no por la clave MTPE + fecha + aerolínea del prototipo):

- **Datos internos de la salida:** tipo (bloqueo / tarifa publicada), estado operativo y motivo, cupo inicial, umbral, tarifa interna en USD, días de T/L aéreo, PT y cantidad de PT, días de T/L de PT.
- **Movimiento de cupo:** delta, motivo (ampliación, devuelto, no devuelto), autor, fecha.
- **Plazo:** etiqueta, fecha, resolución, cerrado en, autor. El T/L aéreo se calcula en **días calendario** antes de la salida; Producto puede añadir plazos.
- **Reserva:** asesor, agencia, ciudad de la agencia, id externo, fecha, estado (activa / anulada), estado de reserva (texto).
- **Pasajero:** nombre, tratamiento (MR, MRS, CHD, INF), nacimiento, pasaporte, vencimiento, estado del pasaporte, habitación, Assist Card, asesor, observaciones, documento.
- **Nota:** texto (máx. 1500 caracteres), autor, fecha.
- **Imagen adjunta:** JPG, PNG o WebP de hasta 5 MB, reescalada a 1280 px, en almacenamiento **privado**.
- **Aviso leído:** por usuario (en el prototipo es global).

Reglas que se copian del prototipo (`operaciones-next/lib/operations.ts`): estatus derivado (cerrada/anulada manda; luego «Sin cupo» si el vigente es 0; luego «Vendido» si el disponible es 0), niveles de alerta por días al T/L (negra < 0, roja 0–20, ámbar 21–60, gris 61–120, fuera > 120, atendida si el plazo está cerrado), validaciones (no vender más que el disponible, no vender en salida cerrada, no bajar el vigente por debajo de lo vendido). La fecha de referencia es **hoy en America/Lima**, no la fecha fija de la demo.

Se descartan del prototipo: programas y salidas «simulados» creados desde Operaciones, y editar nombre o zona del programa desde Operaciones. Todo programa y toda salida nacen en el CMS.

## 7. Datos personales

Operaciones guarda datos personales de pasajeros (pasaporte, nacimiento). El brief se amplía: el sistema deja de ser solo contenido público. Medidas mínimas:

- Solo con sesión; permisos por rol en el servidor (§4).
- Imágenes y documentos en un **bucket o prefijo privado** de R2, servidos solo a usuarios con sesión mediante URL firmada de vida corta; nunca en el bucket público de medios.
- Registro de auditoría de cada alta, cambio y anulación de reservas y pasajeros (quién, cuándo, qué).
- Las reservas no se borran: se anulan.
- Los backups de BD ya cifrados cubren estas tablas; el runbook documenta su tratamiento.
- **Conservación indefinida:** los datos de pasajeros se guardan siempre, también como respaldo histórico; no hay borrado por plazo.
- **Consentimiento:** los datos se piden al pasajero, que sabe para qué se usan (decisión del responsable). La spec 016 deja constancia de ello en relación con la Ley 29733 de Perú, sin añadir flujos de consentimiento en el sistema.

## 8. Enfoques considerados

| Enfoque | Qué es | Por qué sí o no |
|---|---|---|
| A. Todo lo visual primero | Copiar las 4 zonas con datos de ejemplo y conectar después | Descartado: Operaciones y los módulos nuevos se montarían sobre datos falsos que habría que rehacer |
| B. Módulo a módulo de punta a punta | Cada módulo con diseño y backend, uno tras otro | Descartado: el aspecto general tarda mucho en parecerse al prototipo |
| **C. Mixto (elegido)** | Primero la base común, luego el modelo, luego reskin de lo que ya tiene backend, luego lo nuevo de punta a punta | Elegido por el responsable: se ve el prototipo pronto donde ya hay backend y nada se hace dos veces |

## 9. Fases

Cada fase se entrega como una o más specs en `docs/specs/NNN-*` (spec, UX y API), aprobadas antes de lanzar workers. Numeración propuesta a partir de la 014.

| Fase | Spec | Contenido | Depende de |
|---|---|---|---|
| 1. Base | **014** | Roles `ventas` y `reservas`, matriz de permisos de §4 en `permissions.ts` y su test; marco visual común del CMS y Operaciones del prototipo (menú lateral plegable con iconos y logo, barra superior con migas y avatar, fuentes DM Sans y Manrope, tokens `mt-*`, tabla estilo Excel); limpieza del P1 de promociones | — |
| 2. Modelo | **015** | Alineación del modelo del CMS al prototipo: días de retirada por salida, condición de precio y prioridad por salida, enlaces de reserva y descriptivo propios, tours compartidos, ubicaciones y formatos de banners del prototipo, promoción con nombre interno y fechas opcionales, ciudades por país, notas de hotel/tarifas/suplementos separadas, condiciones y aviso legal por programa, pie del reel, promociones destacadas en tarjeta, zonas múltiples y categoría. Migraciones con conversión de datos existentes | 014 |
| 2. Modelo | **016** | Modelo y reglas de Operaciones (§5, §6, §7): tablas, cálculo de disponible, escritura en `departures.quota`, retiro al cerrar o anular, auditoría, almacenamiento privado. Solo backend y tests | 014, 015 |
| 3. Reskin | **017** | Web pública: ajustes de portada (fila Origen/Destino, filtros Origen y Programa, condición de precio, tonos) y ficha del programa completa como el prototipo (galería con modal, navegación fija, barra móvil, modales de itinerario, suplementos y relacionados, logos y banderas, calendario de salidas). Enmienda la regla 013 R9 que prohibía tocar la ficha | 015 |
| 3. Reskin | **018** | CMS existente como el prototipo: Salidas y cupos (cupo inicial al crear y cambios de cupo como movimientos de Operaciones), Programas en tarjetas, editor de 9 secciones, Banners, Promociones, Catálogos | 014, 015, 016 |
| 4. Operaciones | **019** | Todas las pantallas: Dashboard, Consolidado (con exportación CSV), Programas, Reservas, Alertas, Ventas, ficha de salida (pasajeros, notas e imágenes, movimientos, datos, plazos) y campana de avisos | 016 |
| 5. Módulos nuevos del CMS | **010** (reescrita) | Biblioteca multimedia y Mega Blog con el diseño del prototipo; bloques 3 y 8 del editor | 018 |
| 5. | **008** (reescrita) | Administración: configuración y plantillas, usuarios con invitación y rol, historial | 014 |
| 5. | **006** (reescrita) | Documentos: recursos Word, PDF y redes (modo automático, subir o enlace) | 015 |
| 5. | **011** (reescrita) | Importación: CSV de salidas e importar Word con nivel de confianza; carga de los ~70 programas | 018, 006 |
| 6. Cierre | **007** + carga inicial | SEO y analítica; carga desde cero de los programas reales y de la operación de Reservas; paso a producción | todo lo anterior |

Paralelismo posible: 017 y 016 tras la 015; 008 tras la 014; 019 y 018 pueden solaparse si comparten la 014.

## 10. Restricciones

- Stack de ADR-001: una sola app Next.js 16, Drizzle, PostgreSQL en Railway, R2, **una sola instancia**.
- **Dependencias nuevas con ADR antes de usarse** (AGENTS.md regla 5). El prototipo usa: `lucide-react` (iconos, fase 1), `recharts` (gráficos de Operaciones, fase 4), `docx` y `jspdf` (documentos, fase 5). DM Sans y Manrope se cargan con `next/font` sin dependencia nueva. El bucket o prefijo privado de R2 (fase 2) también lleva ADR o enmienda de ADR-006.
- Permisos comprobados en el servidor en cada acción y página (`requireRole`), con el test de guardas existente.
- Concurrencia optimista con `version` (ADR-005) en todo lo nuevo, incluido el cupo.
- Accesibilidad: se mantiene AA donde el prototipo no fija color, foco visible y objetivos táctiles de 44 px.
- Nada sin spec aprobada; ninguna regla de CI se debilita.

## 11. Qué queda para quien construya

- Nombres de tablas, columnas y enumerados, y cómo se dividen las migraciones.
- Cómo se reparte cada fase en tareas y olas de workers.
- Qué componentes del prototipo se copian casi literales y cuáles se reescriben para encajar en Server Components, siempre que el resultado visual sea el mismo.
- Cómo se convierten los datos existentes en las migraciones de la 015 (por ejemplo, `retirementLeadDays` del programa copiado a sus salidas).

## 12. Carga de datos reales

- **Pasajeros y reservas:** los ingresa Reservas a mano en Operaciones, desde cero.
- **Programas:** los ingresa Producto en el CMS. Para acelerarlo, la **importación desde Word** (spec 011) lee el Word de estructura ya definida que usa la empresa, que contiene todos los datos de la ficha del programa, y prellena el editor con la mayor parte que pueda identificar, indicando el nivel de confianza de cada bloque. No se espera que lo lea todo; Producto revisa y completa antes de publicar.
- La 011 debe incluir pruebas con Words reales (no versionados; si hace falta un ejemplo en el repo, uno anonimizado) y fijar en sus criterios qué bloques debe extraer como mínimo.

## 13. Decisiones del diseñador (revisables)

- El cupo se guarda solo en Operaciones; el CMS puede cambiarlo, pero como movimiento de Operaciones.
- Cupo inicial obligatorio al crear una salida.
- `last_seats` queda como forzado manual de «Últimos cupos»; el umbral pasa a Operaciones.
- La futura sincronización con Drive (012) escribiría como movimiento de Operaciones.
- Eliminar sigue siendo exclusivo del Administrador.
- Imágenes de pasajeros en almacenamiento privado con URL firmada; reservas que se anulan, no se borran; auditoría de cada cambio.

## 14. Enmiendas

- 2026-12-11 (specs 015 y 016): Reservas también registra movimientos de cupo; las salidas agotadas se ocultan sin retirar el programa; se elimina la revisión de cupos («Confirmar cupos»); las imágenes van por salida; una salida con reservas no se puede borrar; los pasajeros se anulan uno a uno.
