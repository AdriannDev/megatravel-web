# Roadmap

Estado: aprobado por el Board (MEG-25). Alcance del prototipo del CMS repartido en MEG-57, aprobado por el Board (MEG-57).

**Antes de la 001:** `auditoria` de arranque (Auditor) → `stack` MEG-27 (Arquitecto: ADR del stack y del hosting según RNF-01 y RNF-02; el Board decide las piezas con una tarjeta de 4 capas) → 001.

## Specs
| NNN | Spec | Prioridad | Depende de | Sensible (seguridad) | Estado |
|---|---|---|---|---|---|
| 001 | **Fundaciones:** repo, app esqueleto, CI y sensores (lint, tipos, duplicación, knip, tests). Lo demás pasa a 001b, 005, 003 y Board (spec 001 §4) | Must | ADR de stack | Sí | hecha |
| 001b | **Datos y acceso al CMS:** base de datos (Postgres en Railway, Drizzle y migraciones), autenticación del CMS y comprobación de roles en el servidor (RF-24, RF-28, RNF-05), entornos, deploy en Railway y preview de `develop`, backups de la BD con restauración probada (RNF-16 BD). Aceptada por el Board en MEG-31 | Must | 001 | Sí | hecha |
| 002 | **Modelo de contenido y API:** programas, salidas, tarifas, suplementos, taxonomías, cupos con historial y vigencia, estados (borrador, publicado, retirado), retirada por los días de anticipación de cada programa, retirada automática y manual, precio «desde», código MTPE consecutivo, promociones, eliminación solo por el Administrador, permisos por rol y concurrencia (RF-11, RF-18, RF-20 a RF-23, RF-25 a RF-27, RF-30, RF-33, RF-35, RF-46, RF-47, RF-51, RF-57, el modelo de RF-58, RF-63 y RF-69, RNF-04, RNF-14) | Must (RF-51 Could) | 001b | Sí (permisos) | hecha |
| 003 | **Web: listado, buscador y filtros:** cards con «Reservar» (Meganet) y precio anterior tachado (RF-01 a RF-04, RF-52, RF-53). **Parte 1 hecha** (`28be6f8`, 2026-12-05): card reutilizable para web pública. **Parte 2 hecha en `develop`** (olas 1 a 3 con QA aprobado): portada pública `/`, buscador, filtros combinables, paginación y URL compartible | Must | 002 | No | hecha en develop |
| 004 | **Web: detalle del programa** con bloques, tarifas, cupos, Cotizar/WhatsApp, contacto y compartir, salidas en calendario, barra de acciones y recurso visual con embeds; inventario contra Figma (RF-06, RF-07, RF-09, RF-10, RF-12 a RF-16, RF-54 a RF-56). **Parte 1 hecha** (`28be6f8`, 2026-12-05): detalle reutilizable para web pública. **Parte 2 hecha en `develop`** (olas 1 a 3 con QA aprobado): ruta pública `/programas/[codigo]`, cargadores publicados, relacionados, contacto por configuración, HTTP 404 real y ajuste P2 `next/link` de la card | Must | 002 | No | hecha en develop |
| 005 | **Medios y promoción:** subida y enlace de fotos y videos, optimización, galería, banners y popups en portada, Mega Blog por HTML y almacenamiento en R2 (RF-05, RF-36, RF-38, RF-39, RF-70). **Integrada en `develop`** (`96775bc`, 2026-12-07); en `production` queda pendiente la publicación autorizada por el Board (incluida `0006_media_video_uploads`), el montaje público de medios, promoción y blog pasa a **005 · Anexo** y R11 (Board, 2026-12-07) deja `ops/media-backup/` bajo demanda (`--orphans-report`) sin copia diaria ni restauración | Must | 002 | Sí (archivos, R2, HTML externo) | hecha en develop · production pendiente del Board |
| 005 · Anexo | **Montaje de la 005 en la web pública y retirada de la vista previa del CMS:** portada `/` (`HomeHeroBanner`, franjas `rompetrafico` e `inicio_grilla`, `PromoPopup` y `MegaBlogSection`), imagen real de card en catálogo y relacionados (`getProgramCardImages`), galería/hero/itinerario/collage en `/programas/[codigo]` (`getProgramMedia`) y retirada en código de la vista previa del CMS (RF-32 retirado, Board 2026-12-07). Contrato en `docs/specs/005-medios-promocion/spec.md` §11 | Must | 003, 004, 005 | No | pendiente de aprobación del Board |
| 006 | **Documentos:** adjuntos descargables, condiciones y documento generado sin marca (RF-17, RF-41, RF-42; RF-42 pasa a Must) | Must | 002 | No | pendiente |
| 007 | **SEO y analítica:** URLs amigables, meta, sitemap, Open Graph, analítica y aviso de cookies, que cubre los embeds de redes (RNF-15) | Must | 003, 004 | No | pendiente |
| 020 | **API de programas para terceros** (RF-73). Listado y ficha versionados para la publicación automática en otra web de Megatravel, con Bearer, sincronización incremental y límite de solicitudes. Objetivo v1 sin bloquear el lanzamiento | Could | 002, 006, 007, 010 | Sí (acceso y carga de la instancia única) | aprobada · implementación pendiente de 007 |
| — | **Hito: llega el prototipo del CMS** (MEG-56). Decisiones del Board en la tarjeta 1cf58589; alcance repartido en MEG-57. RNF-18 cumplido. | — | Board | — | hecho |
| 008 | **CMS (UI): administración:** usuarios con contraseña temporal y roles, configuración global e historial de auditoría (RF-29, RF-60, RF-72, RNF-06) | Must | 002 | Sí | pendiente |
| 009 | **CMS (UI): gestión de programas:** Inicio con tabla de salidas, edición en línea, vigencia de cupos, acciones en lote, alta rápida de salidas, editor de 9 bloques, ~~vista previa~~ *(retirada, Board 2026-12-07)*, clonar, eliminar, búsqueda global, catálogos maestros, pegado de itinerario y tarifas, y punto de control de automatizaciones (RF-31, ~~RF-32~~, RF-34, RF-48, RF-59, RF-61, RF-62, RF-64 a RF-67, y la interfaz de RF-58 y RF-63) | Must | 002 | No | hecha |
| 010 | **CMS (UI): gestión de marketing y medios:** ~~banners y popups, promociones~~ *(pantallas movidas a la spec 013 por decisión del Board D3(b), 2026-12-07)*; flyers, galería y collage, Biblioteca Visual y Mega Blog (RF-37, RF-40, RF-68, y la interfaz de RF-70) | Must | 005 | No | pendiente |
| 011 | **Importación y carga inicial:** importación en lote, prellenado desde Word, CSV de salidas y carga de los ~70 programas (RF-43 a RF-45, RF-71); el formato de importación se fija aquí con los datos mínimos. Las muestras reales de Word no se versionan; si hace falta un ejemplo, se crea uno anonimizado | Must | 009 | No | pendiente |
| 013 | **Web: rediseño de la home pública y adaptación del CMS:** fidelidad visual y UX en `/` contra `bloqueosmegatravel.pe` manteniendo 1 tarjeta por programa, 3 acciones («Reservar en Meganet», «Ver salidas» y «Ver descriptivo» desde `programs.cafe_url`, D1(a)), calendario Desde/Hasta y 9 filtros (con `categoria_hotel` separada de `categoria` 003, aerolínea, naviera y destino con lista desplazable y buscador progresivo; sin Origen ni Programa; flujo GET sin JS a 360 px), pestañas de promoción, vista Tarjetas/Lista, textos fijos con contacto de agencia, tokens `--font-home` y `--color-home-*` aditivos (desviación AA D4(a) ampliada por fidelidad al diseño el 2026-12-07: `#ff7420`/`#e8620f`/`#cc540c` con blanco, Flash Sale `#ff5420`/`#ff4b1e` con blanco y precio anterior `#ffd43b`, WhatsApp `#25d366`/`#20bd5a` con blanco sin `active`; AA en lo no definido por el diseño; respaldo SVG inline hasta `public/megatravel-logo.(svg\|png)` D5; rompetráfico máx. 2), migración `0007`, optimización `banners` 1600 px sin recorte (D2(a)), Bloque 1 en 009 y pantallas CMS `/admin/promociones` y `/admin/banners` (Marketing y Administrador crean/editan; solo Administrador elimina según 002 R8; Producto solo lee y asigna promociones a salidas, D3(b)) (RF-01 a RF-05, RF-11, RF-13, RF-15, RF-25, RF-28, RF-35, RF-39, RF-52, RF-53, RF-58, RF-69, RF-70, RNF-03, RNF-04, RNF-07, RNF-08, RNF-10 a RNF-14) | Must | 003, 005 · Anexo, 009 | Sí (migración, acciones y pantallas CMS) | hecha (develop) |
| — | **Lanzamiento v1:** dictamen pre-merge, merge a `main` por el Board | — | 001–011, 013 | — | pendiente |
| 012 | **v1.1: sincronización de cupos desde Google Drive y conciliación por correo** (RF-49) | v1.1 | 002, 009 | Sí (credenciales de Google) | pendiente |
| — | **Futuro: chatbot** de consultas (RF-50), sin número ni fecha | Won't (v1) | 002 | — | — |

**Paralelismo posible:** 003, 004, 005 y 006 dependen solo de la 002 y pueden ir en olas paralelas. El prototipo ya llegó (MEG-56): las specs 008 a 010 pueden ir en paralelo cuando estén la 002 y, para la 010, la 005.

**Capturas por spec** (en `docs/diseno/cms/capturas/`, salvo `detalle-programa.png`, que está en `docs/diseno/web/`):
- 002 (modelo): `01-inicio-salidas-tabla.png`, `05-programas-listado.png`, `07-programas-modal-eliminar.png`, `08-programa-editar-01-general.png`, `09-programa-editar-02-salidas.png`, `24-promociones.png`, `30-administracion-configuracion.png`.
- 003: `01-inicio-salidas-tabla.png`, `17-vista-previa-card-catalogo.png`.
- 004: `18-vista-previa-detalle-hero.png`, `19-vista-previa-detalle-salidas-calendario.png`, `20-vista-previa-detalle-incluye-hoteles.png`, `11-programa-editar-04-incluye-multimedia.png`, `detalle-programa.png`.
- 005: `21-biblioteca-visual.png`, `22-banners-popups-listado.png`, `25-mega-blog.png`.
- 006: `10-programa-editar-03-galeria-recursos.png`, `16-programa-editar-09-relacionados-condiciones.png`, `18-vista-previa-detalle-hero.png`.
- 008: `30-administracion-configuracion.png`, `31-administracion-usuarios.png`, `32-administracion-historial.png`.
- 009: `01-inicio-salidas-tabla.png`, `02-inicio-salidas-agrupada-mtpe.png`, `03-inicio-salidas-modal-nueva-salida.png`, `05-programas-listado.png`, `07-programas-modal-eliminar.png`, `08-programa-editar-01-general.png`, `09-programa-editar-02-salidas.png`, `10-programa-editar-03-galeria-recursos.png`, `11-programa-editar-04-incluye-multimedia.png`, `12-programa-editar-05-itinerario.png`, `13-programa-editar-06-hoteles-tarifas.png`, `14-programa-editar-07-tours-opcionales.png`, `15-programa-editar-08-pasajeros.png`, `16-programa-editar-09-relacionados-condiciones.png`, `17-vista-previa-card-catalogo.png` a `20-vista-previa-detalle-incluye-hoteles.png`, `26-catalogos-paises.png`, `27-catalogos-aerolineas.png`, `28-catalogos-categorias-hotel.png`, `29-catalogos-tours-opcionales.png`.
- 010: `10-programa-editar-03-galeria-recursos.png`, `15-programa-editar-08-pasajeros.png`, `21-biblioteca-visual.png`, `25-mega-blog.png` *(banners/popups y promociones pasan a 013 por D3(b))*.
- 013: `22-banners-popups-listado.png`, `23-banners-popups-editor.png`, `24-promociones.png` (más referencia pública `https://bloqueosmegatravel.pe/`).
- 011: `04-inicio-salidas-modal-csv.png`, `06-programas-modal-importar-word.png`.
- 012: `33-administracion-correos.png`.

**Preguntas para el ADR de stack (MEG-27):**
- ¿Una app Next.js con el CMS dentro o un monorepo con dos apps?
- Base de datos y ORM.
- Autenticación y roles.
- Almacenamiento de medios: ¿basta la capa gratuita de R2 para unos 10 GB de video, o conviene enlazar YouTube o Vimeo?
- Librería de componentes del CMS y editor de texto enriquecido.
- ¿Seguimos en Railway?
- Cómo se refresca el contenido publicado (RNF-07).
- Tareas programadas: retirada por días de anticipación, vigencia de cupos y lectura del RSS del Mega Blog (sin publicación programada de programas).
- Control de ediciones concurrentes (RF-33).

## Ruta corta
Cambios de una frase y 1–2 archivos, sin spec (siguen pasando por su revisión de 1 stage).

| Fecha | Issue | Cambio | SHA |
|---|---|---|---|
| 2026-12-02 | MEG-93 | 001b y 002 → «hecha» (002 en `main`@7518c81) | rama `MEG-93-Orquestador`, se integra con la ola 1 de la 009 |
| 2026-12-05 | `task_e6bffd349a31` | 009 → hecha (T1–T19 integradas; QA de T19 APROBADO; develop @ 28be6f8) | `28be6f8` |
| 2026-12-06 | `task_265eb72ea32b` | Enmienda R20 de 004 Parte 2 por decisión del Board en `gate_4b5e881ac3e9` (caché en cargadores internos sin anidación, alineada con `43b5158`) | rama `windows/p2-004-r20` |
| 2026-12-06 | `task_dbcd25a9d93c` / `task_3056b263e14c` | Enmienda R16, §6 y §10 de 004 Parte 2 por decisión del Board (mecanismo HTTP 404 real vía `src/proxy.ts` + `HEAD /api/programas/disponibles/[codigo]` + `/programas/no-disponible`, `error.tsx` para UX-10, `detail-focus.tsx` para foco de `#salidas-titulo` en UX-9, y división de T9 en T9a Frontend y T9b Backend/Auditor) | rama `windows/p2-004-t9-404` |
| 2026-12-07 | `task_cb741974481b` | Enmienda R11 y T13 de 005 por decisión del Board (sin copia diaria de medios ni restauración; `ops/media-backup/` bajo demanda con `--orphans-report`) y cierre en `develop`@`96775bc` | rama `windows/s005-cierre-spec` |
| 2026-12-07 | `task_105444d649d5` | Decisión del Board: retirada de la vista previa del programa en el CMS (RF-32; los cambios se revisan publicados en la web), 003 y 004 Parte 2 marcadas hechas en `develop` (olas 1 a 3 con QA aprobado) y alta de la fila del montaje de la 005 en la web pública (`005 · Anexo`) | rama `windows/arq-retirada-montaje` |
| 2026-12-07 | `task_04ea5fb27858` | Alta de la spec 013 (`docs/specs/013-web-home-rediseno/{spec,ux,api}.md`, pendiente de aprobación del Board) y enmiendas mínimas a 003 (filtros, orden y acciones) y a la fila 010 (estilo en promociones, `inicio_grilla` y popup avanzado) | rama `windows/s013-home-spec` |
| 2026-12-07 | `task_bae76ebe4bca` | Spec 013: decisiones del Board D1–D5 y rompetráfico (máx. 2), hallazgos Auditor ronda 1 y enmienda a la fila 010 del roadmap (pantallas `/admin/promociones` y `/admin/banners` movidas a 013 por D3(b)) | rama `windows/s013-home-spec` |
| 2026-12-07 | `task_6d2a83328bc0` | Aprobación del Board de la spec 013 (marca 013 como «aprobada, pendiente de construcción»): cierre de los dos últimos P1 de la ronda 2 del Auditor (borrado solo por Administrador en promociones y banners alineado con 002 R8, y ampliación de D4(a) con `#ff4b1e` más estados `hover`/`active` en AA) | rama `windows/s013-home-spec` |
| 2026-12-07 | `task_f8b2ab4b2e4e` | Ajuste de fidelidad de color en spec 013 por decisión del Board: reversión de los tonos oscurecidos en `44ba8c8` a los valores exactos de referencia (`#e8620f`/`#cc540c`, WhatsApp blanco sobre `#25d366`/`#20bd5a` sin `active`, Flash Sale `#ffdf6b`/`#f2c62e`, «Antes» `#ffd43b`, hover de «Ver descriptivo» `#051d2e` e iconos sociales del pie en `#ff7420`), ampliación de D4(a) en R9/§6/§7/UX-10/T11 y lista final de tokens en T2 | rama `windows/s013-home-spec` |
