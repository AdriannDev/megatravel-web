# Spec 011 · Importación y carga inicial

Estado: **borrador** pendiente de aprobación del responsable.\
Diseño de origen: [Prototipo, fidelidad y Operaciones](../../superpowers/specs/2026-12-11-prototipo-fidelidad-y-operaciones-design.md) (§9, «011 (reescrita)», y cupo inicial en altas). Desarrolla la fila 011 del [roadmap](../../roadmap.md) ([RF-43, RF-44, RF-45 y RF-71](../../producto/requisitos.md)).\
Referencia: `prototipos-mega-web` @ `7ab149e` · `cms-prototipo/src/components/programs/{WordImportModal,ProgramEditorView}.tsx` y `cms-prototipo/src/components/dashboard/DashboardSalidasView.tsx`. Capturas [04 CSV de salidas](../../diseno/cms/capturas/04-inicio-salidas-modal-csv.png) y [06 Importar Word](../../diseno/cms/capturas/06-programas-modal-importar-word.png).\
UX: [ux.md](ux.md). Plan: [2026-12-14-011-importacion.md](../../superpowers/plans/2026-12-14-011-importacion.md).\
Depende de: [009](../009-cms-gestion-programas/spec.md) (programas y salidas), [018](../018-cms-prototipo/spec.md) (Inicio y editor), [006](../006-documentos/spec.md) (convivencia con descriptivos) y [016](../016-operaciones-modelo-cupo/spec.md) (cupo inicial). Sin migraciones. Dependencias de lectura Word sujetas al [ADR-011](../../arquitectura/adr/ADR-011-importacion-word.md).

## 1. Problema y objetivo

Inicio ya descarga un reporte de la vista de salidas. Las altas ingresadas desde el CMS inicializan el cupo en Operaciones. Para crear programas en lote o completar una ficha desde el Word de Producto, hoy hay que transcribir los datos.

Al terminar esta spec, Producto puede preparar salidas desde Excel, dar de alta las fichas base en lote y revisar los bloques que se detecten en el Word de cada programa. El responsable de la carga dispone de un procedimiento para verificar las fichas activas y publicarlas antes de v1.

## 2. Pantallas

| Pantalla | Ruta | Qué muestra |
|---|---|---|
| Inicio · CSV de salidas | `/admin` | «Importar / Exportar CSV» reúne la plantilla, el reporte actual y el CSV editable de la vista filtrada. La importación muestra altas, cambios, filas sin cambios y errores con su número de fila. |
| Programas · Importar programas | `/admin/programas` | «Importar programas (CSV)» ofrece una plantilla, la vista previa y el resultado por MTPE con enlaces a los nuevos borradores. El alta de un programa ofrece «Importar Word». |
| Editor · Importar Word | `/admin/programas/[id]` | Diálogo de análisis con nivel por bloque, comparación entre contenido del editor y propuesta y selección explícita. Al aplicar la selección, el editor muestra los cambios pendientes de guardado. |

## 3. Backend

En `src/lib/content/` y las rutas de importación del CMS, con tests unitarios y sobre la base de pruebas.

| ID | Cambio |
|---|---|
| B1 | Analizar ambos CSV con el formato y límites de D1. Las vistas previas devuelven totales y filas con número de línea inicial, clave, acción, campos propuestos y errores por columna. Exigir sesión habilitada, permiso de escritura del conjunto, mismo origen para cargas multipart y respuestas `no-store`. Confirmar con el mismo archivo y una vista previa firmada de hasta 15 min, ligada al operador, al conjunto, a la huella del archivo y al resultado que pudo revisar. Volver a validar con los datos actuales dentro de la transacción. Si difieren las filas, referencias o versiones relevantes, pedir otra vista previa. Invalidar el catálogo público después del commit cuando corresponda. |
| B2 | Salidas: alta con `salida_id` y `version` vacíos. Edición por UUID y versión vigentes, con MTPE y fecha de salida sin cambios. Detectar claves repetidas en el archivo. Para las altas, comprobar también si ya existe una salida del mismo programa en la misma fecha. Serializar la comprobación bajo bloqueo de los programas afectados en orden estable, compatible con los bloqueos de alta manual. Conservar la capacidad de dar de alta manualmente salidas distintas en esa fecha. Cada alta queda en borrador e inicializa el cupo y su historial en Operaciones con el mismo contrato que un alta manual. Actualizar con control de versión y conservar el estado y el cupo de Operaciones. Validar precios, retiro y visibilidad con las reglas existentes. Registrar la auditoría de cada entidad modificada dentro del commit. Una repetición o confirmación concurrente que ya se aplicó no crea otra entidad ni añade otro evento. |
| B3 | Programas: alta masiva por MTPE único y creación mediante el flujo de borrador, sus valores iniciales y su auditoría. Resolver referencias opcionales con el catálogo existente. Los códigos repetidos en el archivo o ya existentes se marcan como error. Devolver el resultado por fila con el identificador y enlace de cada alta confirmada. |
| B4 | Analizar un `.docx` del formato interno en servidor Node.js. Aplicar la validación multipart, permisos de `programs.write` y `rates.write` para proponer o guardar tarifas, con las mismas guardas del editor para cada bloque. Limitar el archivo a 10 MiB, el XML descomprimido leído a 16 MiB en total y el paquete a 256 entradas. Comprobar el contenedor y las partes de OOXML, contar bytes reales al descomprimir y procesar solo XML permitidos. Rechazar documentos cifrados o con macros y XML con DTD. Ignorar recursos incrustados y relaciones externas. Aplicar un plazo de 5 s y hasta dos análisis concurrentes por instancia, sin cola. Responder con bloques de texto y datos normalizados con confianza y avisos. Mantener el archivo en memoria durante la solicitud y entregar el resultado sin persistir el original en R2 ni exponerlo en logs o auditoría. |
| B5 | Aplicar la selección de Word al estado local del editor. Para un programa nuevo, el primer guardado explícito crea un borrador con los campos mínimos y los bloques revisados en una transacción. Para uno existente, el editor usa sus validaciones, versiones y guardado por grupos. Si una selección reemplaza parte del grupo de listas, conservar las listas y la configuración de herencia ajenas a esa selección. Ante conflicto, conservar el trabajo local y pedir que se revise frente a la versión vigente. El análisis y la selección se pueden repetir sin escrituras. Los guardados dejan la auditoría y la invalidación habituales. La publicación usa su acción y su permiso actuales. |

## 4. Requisitos

### R1 · Plantillas y vista previa de CSV (RF-43, RF-71)

- La plantilla abre en Excel en español (Perú) y el archivo guardado como CSV UTF-8 se puede previsualizar. Se aceptan los dos separadores y las fechas de D1. Se verifican tildes, campos entrecomillados, líneas múltiples, una fila vacía al final y archivos en cada límite.
- La vista previa identifica errores de archivo, encabezado o fila, muestra el detalle de cada acción y no escribe en la base de datos. Un error bloquea todo el lote. Si al aplicar cambian el archivo, la versión o las referencias usadas, no queda ninguna escritura parcial ni auditoría de éxito. Se puede corregir y volver a previsualizar.

### R2 · Altas, ediciones y exportación de salidas (RF-71)

- Un alta sin cupo inicial es inválida. Un alta con cupo inicial `0` crea un borrador y registra `0` en Operaciones y su historial. Un alta con cupo positivo deja ese valor en ambos lugares. Las ediciones por ID y versión conservan el cupo vigente y el estado, y una fila que intenta cambiar el cupo indica que se gestiona en Operaciones.
- El CSV editable vuelve a previsualizarse como «Sin cambios» al exportarlo y subirlo sin editar. Actualizar un precio modifica solo los campos confirmados. Dos ediciones de la misma versión, altas concurrentes desde el mismo CSV y confirmaciones repetidas dejan una sola escritura por entidad, una auditoría por mutación y el historial de cupo correspondiente. Un ID desconocido y un alta ambigua por MTPE y fecha fallan con indicaciones para resolverlas.
- El reporte conserva las filas de la vista filtrada y sus columnas actuales en orden: `MTPE`, `Programa`, `Destino`, `Salida`, `Regreso`, `Precio`, `PrecioAnterior`, `Cupos`, `UltimosCupos`, `Promocion`, `Retiro` y `Estado`. El CSV editable conserva ese filtro y usa las columnas de D1. Su `cupo_inicial` va vacío. El reporte conserva el significado de `Cupos` según la vista actual.

### R3 · Fichas base en lote (RF-43)

- Un CSV válido crea un borrador por MTPE con título, días y noches. Destino y categoría se asignan si se indicó una etiqueta única del catálogo. Un MTPE ocupado muestra el registro a editar si el operador puede verlo. El resultado lista fila, MTPE, acción y enlace cuando existe. Producto puede abrir el borrador y completarlo con el editor o con su Word.

### R4 · Extracción mínima y revisión de Word (RF-44)

- El Word de prueba reconoce los datos generales explícitos (título, MTPE y duración en días y noches, recorrido, ciudades, países, aerolínea y vuelo cuando estén rotulados), incluye y no incluye como listas independientes, itinerario por día con título y texto, tabla de hoteles con país, ciudad, nombre y categoría y tabla de tarifas con concepto e importe en USD cuando la moneda consta en el documento. Una referencia a catálogo se propone solo si se resuelve de forma unívoca. Un dato ausente o ambiguo queda señalado y se puede completar en el editor. Si el Word identifica un MTPE distinto al de la ficha existente, pedir elegir un Word de esa ficha.
- Cada bloque muestra «Alta», «Revisar» o «No detectado» según D4. En una ficha existente se comparan los valores en el editor, incluso los cambios locales, con los extraídos. Se puede aplicar un bloque válido mientras los demás conservan su contenido. Un bloque vacío o ilegible no reemplaza ningún dato. Para uno nuevo, los campos de alta pendientes se completan antes de guardar el borrador.
- Probar `.docx` válido, ilegible, cifrado, sobredimensionado y con partes excluidas. Ante un fallo se puede elegir otro archivo y volver al editor conservando el trabajo. Una importación no crea adjuntos ni aplica cambios a salidas, precios de salida, cupos, recursos o promociones.

### R5 · Permisos, concurrencia y publicación (RF-43, RF-44, RF-71)

- Administrador y Producto pueden importar conforme a `departures.write` y `programs.write`. El reporte conserva su acceso actual. Marketing, Reservas, Ventas, sesiones restringidas y usuarios sin sesión quedan fuera de las escrituras incluso al llamar directamente a las rutas o acciones. Validar el permiso y la versión de nuevo en el guardado.
- Aplicar bloques del Word solo modifica el borrador del editor. Guardar sobre un programa publicado solicita una confirmación que indica el efecto en la ficha pública, conserva el estado y vuelve a comprobar la versión. Un Word importado a un programa nuevo sigue el flujo de revisión y publicación explícita de Producto.

### R6 · Carga inicial y evidencia (RF-45)

- El runbook incluye plantillas, inventario de MTPE activos, secuencia para cargar, revisar y publicar y lista de comprobación de incidencias. Producto concilia el inventario real (aprox. 70 programas) con fichas, Word revisados, salidas vigentes y cupos iniciales contrastados en Operaciones. Cada programa esperado está cargado, publicado y accesible por su MTPE antes de v1. Cada discrepancia tiene responsable y se resuelve antes de cerrar la carga. El responsable decide en §7 si se exige el resultado en la aceptación de 011.
- La CI usa un Word anonimizado construido a mano, con datos sintéticos y expectativas por bloque. Una prueba optativa lee muestras reales desde `IMPORT_WORD_FIXTURES_DIR` fuera del repositorio y contrasta sus bloques con expectativas preparadas por Producto. Se guardan solo recuentos y tipos de discrepancia anonimizados. Los archivos reales, sus nombres, sus datos y capturas derivadas quedan fuera del historial y la CI.

## 5. No debe cambiar

- Reporte de Inicio, filtros, alta rápida, alta manual, control de versión ([ADR-005](../../arquitectura/adr/ADR-005-concurrencia-optimista.md)) y retiro automático. Las operaciones de cupo después del alta conservan su flujo e historial en Operaciones.
- Reglas del editor, publicación y permisos de 008/015/018, herencia de plantillas y auditoría. El catálogo conserva sus criterios de visibilidad y la invalidación vigente.
- Descriptivos y medios de 010 y 006, Word publicado, generación de descargas, adjuntos privados, exportador JSON y objetos de R2.

## 6. Decisiones

**D1 (diseñador) · Formato CSV.** Exportar UTF-8 con BOM, `;`, CRLF y coma decimal. Aceptar UTF-8 con o sin BOM, LF o CRLF y archivos separados por `;` o `,`. Admitir decimal con coma o punto, entre comillas si coincide con el separador, fechas `AAAA-MM-DD` o `DD/MM/AAAA` y `Sí`/`No` para booleanos. Usar comillas dobles y escape de comillas duplicadas. Rechazar separadores de millares, símbolos monetarios, encabezados duplicados o ajenos a la plantilla y filas con ancho incorrecto. Resolver columnas por nombre. Límite de 1 MiB por archivo y de 500 salidas o 100 programas por lote. Aplicar escape reversible contra fórmulas al exportar campos de texto editables y probar el retorno de apóstrofos literales y prefijos de fórmula.

**D2 (diseñador) · Salidas.** Columnas de la plantilla editable: `salida_id`, `version`, `mtpe`, `fecha_salida`, `precio_doble`, `precio_anterior`, `cupo_inicial`, `mostrar_cupo`, `dias_antes_retiro` y `condicion_precio`. Alta requiere MTPE, fecha, precio doble, cupo inicial de 0 a 9999 y mostrar cupo. Los demás campos del alta toman los valores del alta manual. Para editar, exigir ID, versión, MTPE y fecha. Una celda editable vacía conserva el valor actual y `NULO` borra solo el precio anterior. Las dos exportaciones usan la vista filtrada. Mantener el reporte completo y pedir acotar la vista si el editable supera los límites de importación. Las altas y cambios de ambos CSV se confirman por lote íntegro (B1–B3).

**D3 (diseñador) · Programas.** Plantilla con `mtpe`, `titulo`, `dias`, `noches`, `destino` y `categoria`. Los primeros cuatro valores son obligatorios. El lote crea fichas base y el análisis de un Word por ficha completa los bloques del editor. Un MTPE repetido se resuelve desde el registro existente.

**D4 (diseñador) · Word.** Confianza por bloque a partir de reglas de estructura. «Alta» indica etiqueta o tabla esperada y campos inequívocos. «Revisar» indica información útil junto con campos faltantes o ambiguos, que quedan pendientes de edición. «No detectado» identifica un bloque sin propuesta aplicable. La selección comienza vacía y exige revisión. En una ficha existente, el MTPE sirve para identificar el documento y aplicar un bloque reemplaza únicamente su contenido editable tras mostrar el cambio. En una ficha nueva, la propuesta alimenta el borrador y se valida al guardarlo. Para fechas de salida detectadas, dirigir a la plantilla CSV con cupo inicial obligatorio. El guardado explícito de una ficha publicada confirma su efecto público.

**D5 (diseñador) · Lectura y datos de prueba.** Recomendar un lector ZIP incremental y un parser XML con namespaces según el [ADR-011](../../arquitectura/adr/ADR-011-importacion-word.md). Usar el analizador acotado de D1 en CSV. El Word real se usa solo en la carga y en la prueba local de R6. La comprobación del formato interno con muestras representativas queda pendiente de acceso a ellas.

**D6 (diseñador) · Carga inicial.** 011 entrega las herramientas, la lista de comprobación y el runbook. Producto prepara, revisa y publica cada ficha usando los permisos existentes. Registrar la conciliación de los MTPE activos como condición de lanzamiento (R6).

**D7 (responsable, 2026-12-14) · Superficies.** CMS solo escritorio a 1280 y 1440 px.

## 7. Preguntas abiertas

1. **Clave para editar salidas.** (a) UUID y versión, con fecha y MTPE como controles (D2). (b) MTPE y fecha como clave de edición, previa conciliación de coincidencias y cambio de modelo aprobado. Recomendación: a, permite distinguir salidas legítimas del mismo día.
2. **Lote con filas inválidas.** (a) Confirmar solo cuando todas las filas sean válidas (D2–D3). (b) Confirmar las válidas y emitir un fichero de rechazadas con mecanismo de reintento. Recomendación: a, el operador corrige el archivo que controla antes de escribir altas, cupos y auditorías.
3. **Formato del lote de programas.** (a) CSV de datos principales y un Word por ficha (D3). (b) Lote de Word con confirmación de las fichas base en conjunto. Recomendación: a, fija los MTPE de manera explícita y conserva la revisión por ficha.
4. **Guardado de un Word en una ficha publicada.** (a) Preparar cambios locales y confirmar el efecto público al guardar (D4). (b) Exigir una revisión separada de la versión pública antes de promover cambios, con modelo y flujo de publicación propios. Recomendación: a, reutiliza el guardado y mantiene la revisión explícita.
5. **Lectura de Word.** (a) `fflate` y `saxes` con límites durante la lectura. (b) `mammoth` con prevalidación del ZIP y extracción desde su HTML. Recomendación: a, deja inspeccionar las tablas y controlar los bytes extraídos antes del mapeo ([ADR-011](../../arquitectura/adr/ADR-011-importacion-word.md)).
6. **Cierre de la carga inicial.** (a) Aceptar 011 con el flujo, el ensayo y el runbook y cerrar la carga real como tarea operativa de Producto antes de v1. (b) Exigir la publicación y conciliación real para aceptar 011. Recomendación: a, mantiene RF-45 como condición de lanzamiento con evidencia y responsable.
