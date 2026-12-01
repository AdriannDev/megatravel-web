# CMS Megatravel · Guía Funcional del Prototipo para Desarrollo

Este entregable complementa las capturas de pantalla (`capturas/`) y el documento consolidado (`CMS-Megatravel-Prototipo-Global.pdf`), documentando **todo lo que no se aprecia en imágenes estáticas**: qué hace cada botón, cálculos automáticos, interacciones inline y reglas de negocio para implementar en desarrollo.

---

## Estructura del entregable

- **`CMS-Megatravel-Prototipo-Global.pdf`**: Documento global en formato horizontal listo para lectura y revisión técnica (portada, guía de interacciones y catálogo visual completo).
- **`capturas/`**: 33 capturas en alta resolución (`1440px`, 2x) ordenadas por módulo y nombradas de forma descriptiva (`01-...` a `33-...`).
- **`README.md`**: Esta guía rápida de referencia para el equipo de desarrollo.

---

## 1. Navegación global y barra superior

| Elemento / Botón | Comportamiento esperado |
| --- | --- |
| **Buscador global (Topbar)** | Filtra en vivo por código `MTPE`, nombre del programa, destino o ciudad. Al hacer clic en un resultado abre directamente el editor de ese programa. |
| **Ver catálogo público** | Abre en nueva pestaña `https://bloqueosmegatravel.pe/`. |
| **Importar Word** | Abre el flujo asistido de carga `.docx` para crear un programa nuevo o precargar bloques sobre uno existente (sin sobrescribir a ciegas). |
| **Nuevo Programa** | Crea un borrador con código `MTPE` consecutivo, hereda las notas/condiciones globales y abre el editor en el Bloque 1. |
| **Contraer / Expandir menú** | Alterna la barra lateral entre modo completo (`252px`) e iconos (`74px`). El badge naranja en *Inicio / Salidas* indica salidas próximas a retirarse (`<= 7 días`). |

---

## 2. Inicio / Salidas (Operación diaria tipo Excel)

- **4 Tarjetas KPI clickeables:**
  - *Programas (MTPE)* navega a la vista de Programas.
  - *Salidas publicadas*, *Próximas a retirarse* (`<= 7 días` para fecha de retiro) y *Cupos por revisar* (vigencia vencida) filtran directamente la tabla inferior.
- **Vistas y filtros:** Pestañas rápidas (*Publicadas, Próximas a retirarse, Cupos por revisar, Borradores, Retiradas, Todas*), buscador libre y filtros por Destino, Promoción y Mes. **No incluye columna ni filtro de Origen.**
- **Vista plana (Excel) vs. Agrupada por MTPE:** Alterna entre tabla corrida de salidas y filas agrupadas desplegables por código `MTPE` con precio mínimo del programa.
- **Edición inline en tabla:**
  - Clic en **Precio desde**, **Precio anterior (tachado)** o **Cupos** activa un input directo en la celda (`Enter` guarda, `Esc` cancela).
  - Si **Cupos** se edita a `0`, la salida pasa a etiqueta **Agotado**, se desactiva **Últimos cupos** y se renueva la marca de confirmación.
  - **Botón «Revisar»** junto a cupos vencidos confirma el saldo en 1 clic y actualiza `seatsCheckedAt` (renovando la vigencia configurada en Administración, por defecto 48 h).
  - **Botón «Últ. cupos»** alterna el flag comercial (`Activo` / `Off`, deshabilitado si cupos = `0`).
  - **Promoción** y **Estado** (`Publicado`, `Borrador`, `Retirado`) se actualizan en línea vía `<select>`.
- **Acciones por fila:**
  - *Editar* abre el editor del programa directo en el Bloque 2 (*Salidas y Fechas*).
  - *Duplicar* crea una copia en estado `Borrador` desplazando la fecha `+14 días` y recalculando su fecha de retiro.
- **Barra flotante de acciones masivas:** Aparece al marcar checkboxes en la tabla y permite en lote: **Asignar cupos** (con opción de activar *Últimos cupos*), **Confirmar cupos**, **Aplicar/Quitar promoción**, **Retirar** (con selector de motivo: *Sin stock, Solicitud del área, Cambio de precio, Otro*) y **Eliminar**.
- **Añadir salida rápida:** Permite agregar 1 o varias fechas a un `MTPE` existente en un solo paso, calculando automáticamente el retiro según los días de anticipación, y publicarlas o guardarlas como borrador.
- **Importar / Exportar CSV:** Valida el archivo en vista previa antes de aplicar cambios; *Exportar* descarga un `.csv` con los registros filtrados actualmente (sin columna Origen).

---

## 3. Programas (MTPE) y Editor de Ficha (9 Bloques)

- **Listado de Programas:** Muestra barra de completitud automática (`X/9 bloques Figma listos`), salidas activas, precio mínimo y acciones: **Editar ficha**, **Preview**, **Word** (importa bloques sobre ese programa), **Clonar** (copia profunda como borrador con nuevo MTPE) y **Eliminar** (abre modal de confirmación indicando cuántas salidas asociadas también se eliminarán en cascada).
- **Encabezado fijo del Editor:** Permite **Importar Word**, **Clonar**, **Eliminar** (con confirmación), **Vista Previa** en vivo, **Guardar borrador** y **Publicar**.
- **Reglas de cada bloque del editor:**
  1. **General, Ruta y Vuelo:** Países con bandera (Catálogo Maestro), ciudades ordenables con sugerencias automáticas según los países marcados, aerolíneas con logo visual, enlaces a Meganet / Café Megatravel y etiqueta destacada opcional para la card.
  2. **Salidas y Fechas:** Sincronizado en tiempo real con *Inicio / Salidas*. Calcula automáticamente la **fecha de regreso** (`fecha_salida + (días - 1)`) y la **fecha de retiro automático** (`fecha_salida - días_anticipación`). Sin campo Origen.
  3. **Galería y Recursos:** Imagen principal (Hero y Card), galería multi-selección desde Biblioteca Visual y recursos descargables híbridos (**Word** y **PDF**: *Auto CMS / Subir archivo / Enlace*; **Contenido para redes**: *Subir / Enlace*).
  4. **Incluye / No incluye y Recurso Visual:** Listas editables (aceptan pegado multilínea desde Word + chips sugeridos) + **Control del recurso visual lateral** con 4 modos: **Red Social** (Instagram / TikTok / Facebook con URL o código embed HTML y portada), **Video** (YouTube / Vimeo / MP4 con miniatura), **Imagen** u **Ocultar**, con vista previa en vivo.
  5. **Itinerario Día a Día:** Botón **Pegar y dividir por días automáticamente** (detecta encabezados `Día 1`, `Día 2`... y genera tarjetas reordenables con flechas subir/bajar) + carrusel lateral de fotos con pie de foto.
  6. **Hoteles, Tarifas y Suplementos:** Botón **Pegar desde Excel** (soporta tabulaciones, `;` o `,`). El selector de **Categoría de Hotel** carga dinámicamente las categorías del Catálogo Maestro (`Confort`, `Superior`, `Lujo` y cualquier nueva categoría creada). Notas «Ten en cuenta» editables con botón *Restaurar plantilla global*.
  7. **Tours Opcionales:** Selección en 1 clic desde biblioteca reutilizable + creación rápida inline (guarda en Catálogos Maestros y vincula automáticamente al programa).
  8. **Experiencias de Pasajeros:** Selección múltiple desde carpeta *Pasajeros* de Biblioteca Visual con pie de foto editable.
  9. **Relacionados y Condiciones:** Modo **Automático** (por destino/zona) o **Selección manual por MTPE**. Condiciones heredables de la plantilla global con interruptor para personalizar excepciones puntuales + aviso legal inferior.

---

## 4. Vista Previa Pública (Card del Catálogo y Página de Detalle)

- **Card del Catálogo:** Muestra exactamente 3 acciones: **Reservar** (CTA principal), **Ver salidas** (lleva directo al calendario de salidas del detalle) y **Ver descriptivo** (botón de solo texto).
- **Página de Detalle (Figma):**
  - **Barra de 6 acciones bajo Países/Ciudades:** `Word`, `PDF`, `Contenido para redes`, `Imprimir`, `Copiar enlace` y **`Compartir`** (despliega opciones rápidas: WhatsApp, Correo y Copiar enlace).
  - **Salidas con Calendario:** Calendario mensual interactivo a la izquierda (días resaltados por estado: *Disponible*, *Últimos cupos*, *Agotado*; clic en una fecha filtra la lista) + lista agrupada por mes a la derecha con precios y botones `Reservar` (oculto si está Agotado) y `Cotizar ahora`, **sin mostrar Origen**.
  - **Incluye / No incluye:** Renderiza dinámicamente el recurso configurado en el Bloque 4 (Embed social, reproductor de video YouTube/URL, imagen o ancho completo si se ocultó).

---

## 5. Módulos Complementarios

- **Biblioteca Visual:** Activos organizados en 6 carpetas (*Programas, Tours Opcionales, Experiencias de Pasajeros, Aerolíneas, Países y Banderas, Banners*). Al subir imágenes desde cualquier selector quedan guardadas para reutilizarse en otros programas.
- **Banners y Popups:** Todas las ubicaciones (*Hero, Rompetráfico, Inicio de grilla con contador regresivo, Popup*) utilizan un **formato único unificado `16:9` (`1200 × 675 px`)** y control de vigencia por fechas y publicación en 1 clic.
- **Promociones:** Crea etiquetas comerciales con color y rango de fechas, asignables individualmente o en lote desde *Inicio / Salidas*.
- **Mega Blog:** Sincronización externa automática (cada 5 días) con botón **Actualizar ahora** para refrescar los últimos 6 artículos.
- **Catálogos Maestros:**
  - **Países y Ciudades:** Mecanismo híbrido — al ingresar país o código **ISO de 2 letras**, infiere el ISO y carga la bandera automáticamente (`flagcdn.com`); también permite subir/elegir una imagen personalizada y restaurar a automático.
  - **Aerolíneas:** Mecanismo híbrido — carga el logo automáticamente por código **IATA** (`images.kiwi.com`) con color de respaldo y opción de subir/elegir logo oficial.
  - **Categorías de Hotel:** Permite crear o quitar categorías (`Confort`, `Superior`, `Lujo`, *Boutique*, etc.) que alimentan en tiempo real la tabla de hoteles de todos los programas.
  - **Tours Opcionales, Destinos, Orígenes y Navieras:** Catálogos reutilizables sincronizados con el editor.
- **Administración:** Plantillas globales (condiciones, notas «Ten en cuenta», aviso legal, vigencia de cupos y WhatsApp comercial), gestión de usuarios/roles (`admin` / `editor`), historial de auditoría en vivo y bandeja de correos observados para conciliación de cupos.

---

## 6. Índice de capturas (`capturas/`)

| Archivo | Pantalla / Flujo |
| --- | --- |
| `01-inicio-salidas-tabla.png` | Inicio / Salidas · Tabla operativa tipo Excel (sin Origen) |
| `02-inicio-salidas-agrupada-mtpe.png` | Inicio / Salidas · Vista agrupada por código MTPE |
| `03-inicio-salidas-modal-nueva-salida.png` | Inicio / Salidas · Modal Añadir salidas rápidas |
| `04-inicio-salidas-modal-csv.png` | Inicio / Salidas · Modal Importar / Exportar CSV validado |
| `05-programas-listado.png` | Programas (MTPE) · Listado con progreso y acciones |
| `06-programas-modal-importar-word.png` | Programas · Modal Importación asistida desde Word (.docx) |
| `07-programas-modal-eliminar.png` | Programas · Modal de confirmación Eliminar programa |
| `08-programa-editar-01-general.png` | Editor · Bloque 1: General, Ruta y Vuelo |
| `09-programa-editar-02-salidas.png` | Editor · Bloque 2: Salidas y Fechas |
| `10-programa-editar-03-galeria-recursos.png` | Editor · Bloque 3: Galería y Recursos descargables |
| `11-programa-editar-04-incluye-multimedia.png` | Editor · Bloque 4: Incluye / No incluye y Recurso Visual |
| `12-programa-editar-05-itinerario.png` | Editor · Bloque 5: Itinerario Día a Día |
| `13-programa-editar-06-hoteles-tarifas.png` | Editor · Bloque 6: Hoteles, Tarifas y Suplementos |
| `14-programa-editar-07-tours-opcionales.png` | Editor · Bloque 7: Tours Opcionales |
| `15-programa-editar-08-pasajeros.png` | Editor · Bloque 8: Experiencias de Pasajeros |
| `16-programa-editar-09-relacionados-condiciones.png` | Editor · Bloque 9: Relacionados y Condiciones |
| `17-vista-previa-card-catalogo.png` | Vista Previa · Card del Catálogo (3 botones) |
| `18-vista-previa-detalle-hero.png` | Vista Previa · Detalle Hero con botón Compartir |
| `19-vista-previa-detalle-salidas-calendario.png` | Vista Previa · Detalle Calendario + Salidas con precio |
| `20-vista-previa-detalle-incluye-hoteles.png` | Vista Previa · Detalle Incluye, Multimedia, Itinerario y Hoteles |
| `21-biblioteca-visual.png` | Biblioteca Visual por carpetas |
| `22-banners-popups-listado.png` | Banners y Popups · Listado unificado 16:9 |
| `23-banners-popups-editor.png` | Banners y Popups · Panel Configurar Banner |
| `24-promociones.png` | Promociones · Creación y campañas activas |
| `25-mega-blog.png` | Mega Blog · Sincronización externa |
| `26-catalogos-paises.png` | Catálogos Maestros · Países y Ciudades (banderas) |
| `27-catalogos-aerolineas.png` | Catálogos Maestros · Aerolíneas (logos IATA) |
| `28-catalogos-categorias-hotel.png` | Catálogos Maestros · Categorías de Hotel |
| `29-catalogos-tours-opcionales.png` | Catálogos Maestros · Tours Opcionales |
| `30-administracion-configuracion.png` | Administración · Configuración y Plantillas globales |
| `31-administracion-usuarios.png` | Administración · Usuarios y Roles |
| `32-administracion-historial.png` | Administración · Historial de cambios |
| `33-administracion-correos.png` | Administración · Correos observados |
