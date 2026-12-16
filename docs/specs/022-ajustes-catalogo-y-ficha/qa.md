# QA final de la spec 022

**Veredicto — CAMBIOS REQUERIDOS**

Rama `AdriannDev/022-ajustes-web`, aplicación revisada en `977e262` y revisión base `4e6d0e4`. Datos sintéticos y compilación de producción. Web a 360, 768, 1280 y 1440 px. CMS a 1280 y 1440 px.

## Requisitos

| Requisito | Resultado | Evidencia |
|---|---|---|
| R1 · Banner principal en móvil | Conforme | A 360 px se mostró solo el banner con imagen móvil, sin descargar el arte ni el video de escritorio. Sin ninguna imagen móvil, la sección no ocupó espacio ni solicitó recursos. Formulario con aviso e imagen opcional. Captura 04. |
| R2 · Banners de la grilla | P1 | Ambos emplazamientos mostraron el arte sin velo ni degradado. Al inicio, el texto, la acción y el contador tienen fondos acotados. El banner entre resultados omite su mensaje guardado. Captura 01. |
| R3 · Banners y filtros | Conforme | Se ocultaron con búsqueda, facetas, promoción, cruceros y fechas. Se mantuvieron con orden, vista y paginación y volvieron al limpiar. Capturas 01 y 02. |
| R4 · Fechas de salida | Conforme | Primer filtro, abierto, con calendario bajo el campo. Elección y borrado inmediatos, entrada parcial sin efecto, combinación, validación, historial y envío sin JavaScript. Captura 03. |
| R5 · Altura de tarjetas | Conforme | En una fila con y sin «¡Últimos cupos!» y con oferta flash coincidieron el borde inferior, el precio y ambos botones. |
| R6 · Datos de la tarjeta | Conforme | Cuadrícula y lista mostraron origen y destino. La ficha conservó país y aerolínea. |
| R7 · Enlaces de redes | Parcial | El perfil de Instagram abrió en otra pestaña y la ficha conservó su ubicación. Se comprobó el permiso de apertura externa en los cinco reproductores. TikTok limitó el acceso y la apertura real se verificó en Instagram. |
| R8 · Tarjeta de Instagram | Conforme | Esquinas redondeadas, aro del perfil y acciones de línea. Sin cifras ni pie debajo. Captura 07. |
| R9 · Tamaño de publicaciones | Conforme | Los formatos verticales respetaron la proporción y la anchura de columna. Instagram alcanzó el máximo de 780 px y se ajustó en móviles. |
| R10 · Precio anterior | Conforme | Las salidas con descuento mostraron ambos importes y el anterior tachado con texto accesible. Captura 06. |
| R11 · Flecha de opcionales | Conforme | La flecha se distinguió en reposo, al pasar el cursor, con foco y deshabilitada. Captura 08. |
| R12 · Experiencias | P1 en pruebas | Título y movimiento continuo verificados, con pausa al pasar el cursor, tocar o enfocar. Movimiento reducido respetado y duplicados ocultos a lectores de pantalla. Sin botón de pausa ni pie sobre la foto. Captura 09. |
| R13 · Programas relacionados | Conforme | «Ver detalles» pasó directamente a la ficha del programa relacionado. |
| R14 · Título y carrusel de cabecera | Conforme | Título de grosor 600 y flechas de 44 px con fondo circular semitransparente sobre fotos claras y oscuras. Capturas 05 y 10. |
| R15 · Fotos del itinerario | Conforme | Producto eligió, subió, reordenó y quitó fotos. El orden persistió tras recargar y los dos editores guardaron por separado. El pie editado por Marketing apareció en la ficha sin «Foto:». Se verificaron el conflicto de versión y el clon con tres fotos. Captura 11. |

## Comandos

- `npm ci` → 0.
- `bash scripts/with-test-db.sh npx vitest run --hookTimeout=60000 --testTimeout=60000` → 1. Pasaron 2 528 pruebas, fallaron cuatro y se omitió una.
- `npm run lint && npm run typecheck && npm run dup && npm run knip` → 0 en los cuatro comandos.
- `npm run build` → 0.

## Hallazgos

- **P1 · R2.** El CMS conserva el subtítulo del banner entre resultados en el campo «Mensaje». En el catálogo, el banner muestra la imagen enlazada y omite el subtítulo guardado.
- **P1 · R12.** La prueba aún exige «Foto de pasajero» sobre la galería de experiencias. La interfaz cumple R12 y esa aserción deja la suite en rojo. [page.test.tsx, línea 235](../../../src/app/programas/%5Bcodigo%5D/page.test.tsx#L235).
- Tres fallos adicionales, dos de auditoría y uno de promociones, terminaron por tiempo de espera de conexión a la base de pruebas.
- P0 0 · P1 2 · P2 0 · P3 0.

## Contratos y evidencias

- El JSON público del programa devolvió las mismas 52 rutas de campos frente a `4e6d0e4`, incluidas las claves anidadas.
- El catálogo mantuvo los mismos 12 programas en el mismo orden en la primera página, la segunda y la vista ordenada por precio frente a `4e6d0e4`. La reproducción se inició al pulsar.
- Word y PDF descargaron como adjuntos con respuesta 200 y firma de formato válida.
- Sin cambios en el diff del esquema, permisos, importaciones ni Operaciones. La ficha mínima mostró una salida y omitió galería, opcionales y experiencias. Sin desborde horizontal ni errores de aplicación en consola en las vistas revisadas.
- Once capturas numeradas 01 a 11, adjuntas a la entrega de QA. La 03 muestra el calendario nativo abierto en la vista de 1280 px. Para la 11, las tres miniaturas sintéticas se sirvieron desde el mismo origen de la página.
