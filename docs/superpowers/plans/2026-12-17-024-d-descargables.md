# Spec 024 · PR D — Word y PDF con diseño (R14)

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans. Steps use checkbox (`- [ ]`) syntax.

**Goal:** que el Word y el PDF del programa dejen de ser texto plano: imagen principal, títulos con color de marca, días destacados y cuadros para salidas, hoteles, tarifas y suplementos. **Sin logo.**
**Architecture:** misma proyección `projectProgramDocument` (`src/lib/documents/program.ts`); el diseño vive en `word.ts` (docx 9) y `pdf.ts` (pdfkit 0.21). La imagen principal se obtiene del primer medio de la galería y se reduce con `sharp` (ya es dependencia) antes de incrustarla.
**Spec:** `docs/specs/024-ajustes-panel-ficha-promociones/spec.md` (R14)

## Global Constraints
- Sin logo. Sin dependencias nuevas (docx, pdfkit y sharp ya están).
- Mismo contenido y mismo orden de secciones que hoy; la variante «condiciones» conserva su forma corta.
- Límites actuales: 5 s y 2 MB por descarga, 2 renders a la vez, 409 si el programa cambia. La imagen: JPEG de 1200 px de ancho como máximo y calidad 75; si falta, falla o tarda más de 1,5 s, el documento sale sin imagen.
- PDF etiquetado y accesible como hoy (texto alternativo de la imagen, tablas con cabecera). Fuente actual del PDF; Arial en Word.
- Colores de marca existentes: azul `#063b80` (títulos), azul `#0049fc` (acentos), gris `#52677f` (texto secundario), borde `#e0e7ef`, fondo de cabecera de tabla `#eaf1fa`.

## Review Focus
- Programa sin imágenes, sin salidas, sin hoteles o sin suplementos: sin cuadros vacíos.
- Imagen enorme o caída del almacenamiento: el documento se entrega igual dentro de 5 s.
- Tabla larga (25 salidas, 24 hoteles): se parte entre páginas repitiendo la cabecera.
- Textos largos en celdas (nombre de hotel de 80 caracteres): ajustan sin salirse.
- Word abierto en Word y en LibreOffice: tablas con ancho completo.

---

### Task 1: diseño de Word y PDF
**Files:** `src/lib/documents/{program,render,word,pdf}.ts`, `src/lib/documents/program-fixture.ts`, `src/lib/documents/render.test.ts`, y la ruta `src/app/programas/[codigo]/descargables/[tipo]/route.ts` solo si hace falta pasar la imagen.
- [ ] Tests: el Word contiene una imagen y 4 tablas (salidas: fecha, regreso, precio doble, estado; hoteles: ciudad, hotel, categoría; tarifas: habitación, precio; suplementos: concepto, precio) y no contiene logo; el PDF tiene las mismas tablas y la imagen con texto alternativo; sin imagen o con fallo del almacenamiento sigue generándose; tamaño < 2 MB con la imagen.
- [ ] Implementar: cabecera con título, código, días/noches y destinos; imagen principal a ancho completo; títulos de sección en azul con línea fina; días del itinerario con su número destacado; cuadros con cabecera coloreada y filas alternas.
- [ ] Commit `feat(documents): give the program Word and PDF a designed layout`.

### Verificación
Tests de `src/lib/documents` y de la ruta con `bash scripts/with-test-db.sh npx vitest run …`, sensores y `npm run build`. Capturas: primeras páginas del PDF y del Word (convertido a PNG) de un programa sintético completo y de uno sin imagen, antes y después.
