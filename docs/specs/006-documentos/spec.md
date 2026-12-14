# Spec 006 · Documentos

Estado: **borrador** (2026-12-14, pendiente de aprobación del responsable)
Diseño de origen: [Prototipo, fidelidad y Operaciones](../../superpowers/specs/2026-12-11-prototipo-fidelidad-y-operaciones-design.md) (§4 roles y §9, «006 (reescrita)»). Desarrolla la fila 006 del [roadmap](../../roadmap.md) ([RF-17, RF-41 y RF-42](../../producto/requisitos.md)) sobre la barra de acciones de RF-55 y los recursos de RF-40.\
Referencia: `prototipos-mega-web` @ `7ab149e` · `cms-prototipo/src/components/programs/{ProgramEditorView,ProgramEditorRichSections}.tsx` y `prototipo landing/src/{download.ts,components/Presentation.tsx,components/ProgramSections.tsx,components/GeneralTermsLink.tsx}`. Capturas [10 Galería y recursos](../../diseno/cms/capturas/10-programa-editar-03-galeria-recursos.png), [16 Relacionados y condiciones](../../diseno/cms/capturas/16-programa-editar-09-relacionados-condiciones.png) y [18 Detalle público](../../diseno/cms/capturas/18-vista-previa-detalle-hero.png).\
UX: [ux.md](ux.md). Plan: [2026-12-14-006-documentos.md](../../superpowers/plans/2026-12-14-006-documentos.md).\
Depende de: [015](../015-modelo-cms-prototipo/spec.md) (modelo y publicación), [010](../010-medios-blog/spec.md) (D1, D4, D15 y D16) y [008](../008-administracion/spec.md) (plantillas y auditoría). Una migración (`program_downloads`, B1). Dependencias nuevas sujetas al [ADR-010](../../arquitectura/adr/ADR-010-generacion-documentos.md).

## 1. Problema y objetivo

El CMS ya admite subir o enlazar un descriptivo Word o PDF y enlazar «Contenido para redes». Las dos tarjetas de descriptivos muestran «Auto CMS» deshabilitado. El prototipo genera ambos formatos en el navegador con datos de ejemplo y elementos de marca. En la ficha actual, «Condiciones» resuelve las plantillas y puede enlazar a los términos generales, pero todavía carece de un recurso completo por programa.

Al terminar esta spec, el equipo puede elegir el modo de cada recurso y el visitante puede descargar un descriptivo sin marca desde el contenido publicado. «Condiciones» ofrece un resumen y acceso a su propio documento completo (D1–D4).

## 2. Pantallas

| Pantalla | Ruta | Qué muestra |
|---|---|---|
| Editor · Galería y recursos | `/admin/programas/[id]?seccion=media-resources` | Tarjetas «Word» y «PDF» con «Auto CMS», «Subir archivo» y «Enlace». El estado guardado indica si la descarga automática ya está disponible en la ficha pública. «Contenido para redes» conserva su enlace. |
| Editor · Relacionados y condiciones | `/admin/programas/[id]?seccion=related-conditions` | Tarjeta «Documento completo de condiciones», debajo del aviso legal. Los textos y la restauración de plantillas conservan su guardado. La tarjeta configura su propio PDF automático, archivo PDF o enlace. |
| Ficha · Barra de acciones | `/programas/[codigo]` | «Descargar Word» y «Descargar PDF» cuando el formato está disponible, junto a las demás acciones actuales. |
| Ficha · Condiciones | `/programas/[codigo]#condiciones` | Resumen de condiciones, aviso legal y botón «Ver documento completo de condiciones (PDF)» para Auto CMS o archivo, o «Ver documento completo de condiciones» para enlace. «Ver términos y condiciones generales» conserva su enlace independiente. |
| Descarga automática | `/programas/[codigo]/descargables/[tipo]` | Descarga de `word`, `pdf` o `condiciones`. Si falla, ofrece volver a la ficha y, para errores temporales, reintentar. |

## 3. Backend

En `src/lib/media/`, `src/lib/content/` y las rutas de descargables, con tests sobre la base de pruebas.

| ID | Cambio |
|---|---|
| B1 | Migración `0014` con rollback. Añadir `conditions` a los tipos de `program_downloads` y `auto` a sus modos mediante reemplazo de enums y conversión de las columnas. Mantener filas y objetos R2 de 010 y la unicidad por programa y tipo. Recrear el `CHECK`: `auto` admite Word, PDF y condiciones con `object_key`, `external_url`, `file_name`, `mime_type` y `bytes` nulos. `upload` admite `.docx` para Word y `.pdf` para PDF y condiciones, con los metadatos y límites actuales. `link` admite los cuatro tipos y redes solo admite `link`. Sin altas masivas. El rollback conserva los Word, PDF y redes configurados en `upload`/`link` y retira filas `auto` y `conditions`. Antes de un rollback operativo, guardar las filas afectadas según el runbook y registrar las claves R2 de condiciones para recuperación o limpieza aprobada. |
| B2 | Reutilizar `getProgramDownloads`, `writeDownload`, la subida multipart y las acciones de Medios. Validar el modo en servidor y aplicar `program_media.write` a alta, cambio y retirada (Administrador, Producto y Marketing). Reservas y Ventas solo leen. Sesiones con cambio de contraseña obligatorio quedan restringidas. Cada mutación aplica `programs.version`, registra el cambio en auditoría dentro de la transacción e invalida `PUBLIC_CATALOG_TAG` tras el commit. Reutilizar la compensación de R2 y la eliminación del objeto reemplazado después del commit. |
| B3 | Resolver el recurso efectivo con las mismas reglas en CMS, ficha y ruta de descarga. Word/PDF surgen de su fila. Para `conditions`, la ausencia de fila equivale a Auto CMS cuando hay condiciones o aviso efectivo. Quitar un archivo o enlace de condiciones vuelve a Auto CMS. Reutilizar `serializeProgram` y las reglas de publicación y salidas vigentes de la ficha y el exportador. Leer sin caché programa, modo y configuración efectiva en una misma instantánea de base de datos para generar. Aplicar `useGlobalConditions` y la precedencia del aviso de 008. Exponer enlaces HTTPS de 010 y rutas automáticas del propio sitio construidas por el servidor. |
| B4 | Proyectar los datos y el orden de D1 y D4 y renderizar DOCX/PDF en servidor Node.js. Usar encabezados y listas nativos en Word, etiquetas estructurales y orden de lectura en PDF, texto seleccionable, título neutro e idioma `es-PE`. Incrustar en el PDF una fuente con licencia compatible y cobertura de los caracteres de la ficha. Paginar sin cortar texto ni perder filas. Limitar la proyección a 256 KiB en UTF-8 y el archivo generado a 2 MiB. Aplicar un plazo de 5 s por solicitud y hasta dos renderizados concurrentes por instancia, sin cola. Mantener el cupo ocupado hasta que termine su trabajo. |
| B5 | Route Handler `GET` en Node.js. Comprobar elegibilidad pública y modo `auto` antes de renderizar. Antes de responder, verificar de nuevo elegibilidad, modo y proyección efectiva (incluidas las plantillas y las salidas). Ante un cambio de contenido aún público, pedir reintento con una nueva solicitud. Responder con MIME exacto, `Content-Disposition: attachment` (`MTPE-<código>-descriptivo.docx`, `MTPE-<código>-descriptivo.pdf` o `MTPE-<código>-condiciones.pdf`) y `X-Content-Type-Options: nosniff`. Aplicar `Cache-Control: no-store` a toda respuesta. Devolver 404 si no existe un recurso automático elegible, 409 si el contenido cambió, 422 si supera el límite, 503 por saturación o plazo (`Retry-After: 5`) y 500 para fallos inesperados. Entregar el archivo completo o un error en español con retorno seguro a la ficha (al catálogo si dejó de estar disponible). Registrar formato, duración y código de resultado sin textos ni URLs. |

## 4. Requisitos

### R1 · Modos por recurso (RF-41)

- Word y PDF se configuran por separado. Guardar Auto CMS en uno conserva el otro y los recursos previos siguen operativos tras migrar. Guardar en un borrador deja la selección preparada para que aparezca al cumplir la publicación de 015.
- El documento de condiciones admite Auto CMS, PDF de hasta 20 MiB con la validación de 010 y enlace HTTPS. Subir, enlazar y volver al modo automático actualizan la ficha después del guardado.

### R2 · Permisos, concurrencia y trazabilidad

- Administrador, Producto y Marketing cambian solo los recursos autorizados. Reservas, Ventas, sesiones restringidas y usuarios sin sesión reciben denegación al llamar directamente a las escrituras. Marketing conserva el acceso de solo lectura a los textos de condiciones.
- Dos escrituras con la misma versión producen un guardado y un conflicto. Se registra un evento por éxito. Un conflicto conserva la selección vigente y ningún archivo nuevo queda referenciado. Sustituir una subida limpia el objeto anterior después del guardado.

### R3 · Descriptivo sin marca (RF-42, RF-55)

- Word y PDF de un mismo programa muestran el mismo contenido público ordenado (D1). Los fixtures verifican contenido, acentos, precio y fecha donde corresponden, nombre de archivo, metadatos neutros y ausencia de elementos corporativos o campos internos.
- Los archivos multipágina abren completos. El PDF permite seleccionar el texto, presenta etiquetas de encabezados, párrafos y listas con orden de lectura coherente, e informa título e idioma. Word usa estilos semánticos equivalentes.

### R4 · Vigencia y errores

- Una edición de un programa, una actualización de plantilla global o el vencimiento de una salida se reflejan en la próxima descarga. Tras despublicar, retirar o cambiar a `upload`/`link`, la URL automática anterior deja de entregar archivos.
- Un error de generación o archivo sobredimensionado entrega un mensaje legible y una salida a la ficha, sin bytes parciales. Saturación, plazo excedido y cambio concurrente ofrecen reintento según B5. Las respuestas automáticas declaran `no-store`.

### R5 · Resumen y documento completo (RF-17, RF-41)

- Con documento completo disponible, la ficha muestra hasta tres condiciones efectivas no vacías en orden y su aviso legal, cuando existen. El PDF automático incluye todas las condiciones y el aviso resuelto. Al seleccionar una subida o enlace, el botón abre ese recurso. Se conserva «Ver términos y condiciones generales» como acceso independiente.
- El botón puede aparecer sin resumen si se configuró un archivo o enlace. Sin documento completo, mostrar las condiciones efectivas que existan. Con solo términos generales se muestra ese enlace. Si no queda contenido ni enlace, se retiran la sección y su ancla de navegación.

### R6 · Acciones existentes y accesibilidad (RF-40, RF-55)

- La barra conserva los recursos configurados y permite ir a redes, imprimir, copiar el enlace y compartir. La impresión sigue incluyendo todas las condiciones y su aviso legal. El descriptivo de origen conserva su campo y acceso actuales.
- El CMS cumple UX a 1280 y 1440 px y la ficha a 360, 768 y 1440 px. Se puede configurar y descargar con teclado, con nombres y estados accesibles (UX1–UX10).

## 5. No debe cambiar

- Subida y enlaces de 010, límite de 20 MiB, validación del contenido del archivo, URLs HTTPS y adjuntos públicos de R2 según [ADR-006](../../arquitectura/adr/ADR-006-dependencias-medios.md). La clonación conserva su comportamiento actual para recursos configurados.
- Flyers (principal, card y galería) y «Contenido para redes» de RF-40. La barra conserva imprimir, copiar y compartir. «Ver descriptivo original» conserva `programs.descriptionUrl`, que se almacena en `description_url`. El roadmap cita `cafe_url` para el descriptivo de origen.
- Publicación, retiro, salida vigente y reglas de herencia de 015/008. `programs.write` y `settings.write` conservan sus guardas para textos y plantillas.
- Adjuntos privados de Operaciones según [ADR-008](../../arquitectura/adr/ADR-008-adjuntos-privados.md), impresión actual y exportador JSON. Se conserva su contrato de salida.

## 6. Decisiones

**D1 (diseñador) · Formatos y contenido.** Activar ambos formatos de descriptivo con el mismo contenido. Orden: título, MTPE, duración y destinos, itinerario por día, incluye, no incluye y requisitos, salidas vigentes con sus precios públicos, hoteles, tarifas y suplementos con sus notas, tours opcionales y condiciones efectivas. Omitir bloques vacíos. Usar texto y listas legibles en una plantilla neutra, sin logotipos, fotos, colores de marca, datos de contacto, nombres de autor corporativos, promociones gráficas ni enlaces internos. Producto revisa el texto publicado para retirar referencias promocionales de marca antes de habilitar Auto CMS. Conservar nombres de prestadores y referencias necesarias para la validez de las condiciones. El aviso legal efectivo se entrega en el documento completo de condiciones (D4).

**D2 (diseñador) · Generación.** Bajo demanda con la última información pública, sin guardar los bytes en R2. `programs.version` protege la configuración en el CMS. La descarga consulta además las plantillas vigentes y la elegibilidad de salidas en fecha de Lima, que pueden variar sin cambiar esa versión.

**D3 (diseñador) · Estado.** Elección independiente por formato. Mostrar el modo guardado y su disponibilidad pública. «Auto CMS» queda preparado mientras el programa sigue sin acceso público. Enlazar la descarga de prueba al mismo recurso disponible en la ficha.

**D4 (diseñador) · Condiciones.** Recurso propio en Relacionados y condiciones, con PDF independiente como modo automático. Aplicarlo a programas existentes con texto efectivo. El PDF automático incluye el título «Condiciones», el título del programa, el MTPE, todas las condiciones efectivas y su aviso legal con el texto vigente. Un adjunto o enlace es una decisión editorial sobre el documento completo.

**D5 (diseñador) · Tecnología y límites.** Recomendar `docx` y `pdfkit` en servidor con los límites de B4 y B5, sujeto al ADR-010. Los PDF buscan estructura accesible y lectura verificable sin declarar una certificación PDF/UA.

**D6 (responsable, 2026-12-14) · Superficies.** CMS solo escritorio a 1280 y 1440 px. Web pública adaptable, también en móvil.

**D7 (responsable, 2026-12-14, 010 D1, D15 y D16) · Recursos y permisos.** Se conservan subida y enlace para Word y PDF, redes como enlace y el permiso `program_media.write`. Se mantiene la validación de 010 D4. 006 añade la generación y el recurso de condiciones.

## 7. Preguntas abiertas

1. **Formatos y contenido (D1).** (a) Word y PDF con el contenido y orden propuestos, con condiciones efectivas y aviso legal en el PDF completo. (b) Solo PDF automático y Word como subida/enlace. (c) Ambos formatos con una ficha abreviada de itinerario, incluye y no incluye. **Recomendación: (a)**, por las dos entradas de Auto CMS del prototipo y la paridad entre formatos. Confirmar el tratamiento editorial de referencias de marca dentro del texto de condiciones.
2. **Momento de generación (D2).** (a) Bajo demanda con lectura actual. (b) Al publicar, con regeneración por cambios en textos, plantillas y vigencia. (c) Bajo demanda con caché en R2, con clave por versión del programa, configuración y salidas efectivas, e invalidación al retirar o cambiar de modo. **Recomendación: (a)**, por consistencia con la ficha y coste operativo inicial.
3. **Documento completo (D4).** (a) PDF propio en Relacionados y condiciones, automático por defecto cuando hay texto, con subida y enlace como alternativas. (b) Seleccionar el descriptivo PDF de Galería y recursos si incluye todas las condiciones y el aviso. **Recomendación: (a)**, para controlar el documento por separado y cubrir programas sin descriptivo configurado.
4. **Dependencias (D5).** (a) `docx` + `pdfkit` con etiquetas PDF. (b) `docx` + `jspdf`, cercano al prototipo. (c) `docx` + Playwright/Chromium con PDF etiquetado. **Recomendación: (a)**, por el soporte de estructura PDF y el despliegue sin un navegador adicional. Aprobar el [ADR-010](../../arquitectura/adr/ADR-010-generacion-documentos.md) antes de instalar.
