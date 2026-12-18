# QA final de la spec 022

**Veredicto — APROBADO CON NOTAS**

Rama `AdriannDev/022-ajustes-web`, revisión inicial `977e262`, cierre `eac31dd` y base `4e6d0e4`. Datos sintéticos y compilación de producción local. Web a 360, 768, 1280 y 1440 px. CMS a 1280 y 1440 px.

## Requisitos

| Requisito | Resultado | Evidencia |
|---|---|---|
| R1 · Banner principal en móvil | Conforme | A 360 px se mostró solo el banner con imagen móvil, sin descargar el arte ni el video de escritorio. Sin ninguna imagen móvil, la sección no ocupó espacio ni solicitó recursos. Formulario con aviso e imagen opcional. Captura 04. |
| R2 · Banners de la grilla | Conforme | Ambos emplazamientos mostraron el arte sin velo ni degradado. Al inicio, el texto, la acción y el contador tienen fondos acotados. Entre resultados se ve solo el arte y el título está disponible para lectores de pantalla. Captura 01. |
| R3 · Banners y filtros | Conforme | Se ocultaron con búsqueda, facetas, promoción, cruceros y fechas. Se mantuvieron con orden, vista y paginación y volvieron al limpiar. Capturas 01 y 02. |
| R4 · Fechas de salida | Conforme | Primer filtro, abierto, con calendario bajo el campo. Elección y borrado inmediatos, entrada parcial sin efecto, combinación, validación, historial y envío sin JavaScript. Captura 03. |
| R5 · Altura de tarjetas | Conforme | En una fila con y sin «¡Últimos cupos!» y con oferta flash coincidieron el borde inferior, el precio y ambos botones. |
| R6 · Datos de la tarjeta | Conforme | Cuadrícula y lista mostraron origen y destino. La ficha conservó país y aerolínea. |
| R7 · Enlaces de redes | Parcial | El perfil de Instagram abrió en otra pestaña y la ficha conservó su ubicación. Se comprobó el permiso de apertura externa en los cinco reproductores. TikTok limitó el acceso y la apertura real se verificó en Instagram. |
| R8 · Tarjeta de Instagram | Conforme | Esquinas redondeadas, aro del perfil y acciones de línea. Sin cifras ni pie debajo. Captura 07. |
| R9 · Tamaño de publicaciones | Conforme | Los formatos verticales respetaron la proporción y la anchura de columna. Instagram alcanzó el máximo de 780 px y se ajustó en móviles. |
| R10 · Precio anterior | Conforme | El precio actual y el anterior tachado, con texto accesible, ocuparon una línea cada uno hasta USD 12,499.50 sin desborde horizontal a 761, 1024, 1180, 1181, 1280 y 1440 px. Se conservó la distribución hasta 760 px. Captura 06. |
| R11 · Flecha de opcionales | Conforme | La flecha se distinguió en reposo, al pasar el cursor, con foco y deshabilitada. Captura 08. |
| R12 · Experiencias | Conforme | Movimiento continuo con pausa al pasar el cursor, tocar o enfocar. Se respetó el movimiento reducido y se ocultaron los duplicados a lectores de pantalla. Sin botón de pausa. La prueba verifica la imagen, su texto alternativo y la ausencia de pies visibles. Captura 09. |
| R13 · Programas relacionados | Conforme | «Ver detalles» pasó directamente a la ficha del programa relacionado. Captura 12. |
| R14 · Título y carrusel de cabecera | Conforme | Título de grosor 600 y flechas de 44 px con fondo circular semitransparente sobre fotos claras y oscuras. Capturas 05 y 10. |
| R15 · Fotos del itinerario | Conforme | Producto eligió, subió, reordenó y quitó fotos. El orden persistió tras recargar y los dos editores guardaron por separado. El pie editado por Marketing apareció en la ficha sin «Foto:». Se verificaron el conflicto de versión y el clon con tres fotos. Capturas 11 y 13. |

## Comandos

- `npm ci` → 0 en la preparación del entorno.
- `npx vitest run "src/app/programas/[codigo]/page.test.tsx"` → 0. Pasaron las 21 pruebas.
- `bash scripts/with-test-db.sh npx vitest run --hookTimeout=60000 --testTimeout=60000` → 1. De 2533 pruebas, pasaron 2531, se omitió una y falló una en la preparación de `src/db/schema.test.ts:66` por `Connection terminated due to connection timeout`.
- `bash scripts/with-test-db.sh npx vitest run src/db/schema.test.ts --hookTimeout=60000 --testTimeout=60000` → 0. Pasaron las 100 pruebas del archivo sin modificarlo.
- `npm run lint && npm run typecheck && npm run dup && npm run knip` → 0 en los cuatro comandos.
- `npm run build` → 0.

## Hallazgos

- **P2 · R2.** Se reclasificó el hallazgo porque el banner entre resultados ya mostraba solo el arte y reservaba el título para lectores de pantalla en `4e6d0e4`. Se descarta una regresión. El campo «Mensaje» del CMS no tiene efecto en esa ubicación. Queda pendiente la decisión de Producto.
- P0 0 · P1 0 · P2 1 · P3 0.

## Contratos y evidencias

- El JSON público del programa devolvió las mismas 52 rutas de campos frente a `4e6d0e4`, incluidas las claves anidadas.
- El catálogo mantuvo los mismos 12 programas en el mismo orden en la primera página, la segunda y la vista ordenada por precio frente a `4e6d0e4`. La reproducción se inició al pulsar.
- Word y PDF descargaron como adjuntos con respuesta 200 y firma de formato válida.
- Sin cambios en el diff del esquema, permisos, importaciones ni Operaciones. La ficha mínima mostró una salida y omitió galería, opcionales y experiencias. Sin desborde horizontal ni errores de aplicación en consola en las vistas revisadas.
- Trece capturas adjuntas. La 03 muestra el calendario nativo abierto a 1280 px. En la 11, las tres miniaturas sintéticas se sirvieron desde el mismo origen de la página. Se renovaron las capturas 06 a 09 y se añadieron la 12 y la 13 a 1280 × 900 px, con el desplazamiento detenido y la fila de experiencias en pausa durante la toma.
