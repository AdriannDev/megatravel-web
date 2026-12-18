# ADR-010 · Generación de documentos Word y PDF

- Estado: **aceptado** (responsable, 2026-12-14, opción A con la spec 006): `docx@9.16.2`, `pdfkit@0.21.0` y, si hace falta, `@types/pdfkit@0.17.7` como desarrollo, con versión exacta
- Fecha: 2026-12-14 · Revisar en: al fijar versiones para 006 o al cambiar el runtime de la web

## Decisión

Proponer **`docx`** para Word y **`pdfkit`** para PDF, con **`@types/pdfkit`** como dependencia de desarrollo si la versión aprobada carece de tipos propios. Generar en un Route Handler de Next.js 16 con runtime Node.js 24 en Railway/Railpack. Las dos salidas comparten una proyección de los datos públicos de [006](../../specs/006-documentos/spec.md) y se renderizan en servidor. El PDF usa etiquetas estructurales y una fuente Unicode local con permiso de incrustación (por ejemplo, Source Sans 3, SIL OFL 1.1). La instalación queda pendiente de aprobación de este ADR.

## Motivo

- `package.json` incluye `sharp` para imágenes, pero carece de un generador de DOCX o un renderizador de PDF etiquetado. El generador del prototipo usa `docx` y jsPDF en el navegador. En el servidor se pueden reaprovechar los datos publicados y responder con un adjunto, con límites de tiempo y tamaño.
- `docx` se mantiene en las tres opciones. Su `Packer` genera un búfer de Word con encabezados y listas nativos. La versión evaluada `9.16.2` es MIT, pesa 20,64 MB descomprimida, publica tipos y declara Node ≥16. Su historial registra correcciones recientes al empaquetado de XML. Declara `@types/node` 26 como dependencia transitiva. Verificar `npm ls` y TypeScript con los tipos raíz de Node 24 antes de fijar versión. [Registro npm de docx](https://registry.npmjs.org/docx/9.16.2) · [Versiones de docx](https://github.com/dolanmiu/docx/releases) · [Packer](https://github.com/dolanmiu/docx/blob/master/src/export/packer/packer.ts).

| Opción | Licencia y peso descomprimido | Compatibilidad con el servidor | Mantenimiento y alcance |
|---|---|---|---|
| A · `docx` + `pdfkit@0.21.0` | MIT en ambos. PDFKit añade 4,83 MB. `@types/pdfkit@0.17.7` añade 0,04 MB de desarrollo, MIT. | PDFKit publica entradas para Node y escribe a un stream. Adecuado para un Route Handler Node 24, sin binario de navegador. Probar traza de recursos y cobertura de tipos en Next 16/Railpack. | Publica versiones y notas de cambios de fuentes y dependencias. API documentada de etiquetas, texto y estructura. Verificar lectura y paginación de los documentos de la spec. [Registro de PDFKit](https://registry.npmjs.org/pdfkit/0.21.0) · [Registro de tipos](https://registry.npmjs.org/@types%2Fpdfkit/0.17.7) · [Versiones de PDFKit](https://github.com/foliojs/pdfkit/releases) · [Accesibilidad en PDFKit](https://pdfkit.org/docs/accessibility.html). |
| B · `docx` + `jspdf@4.2.1` | MIT en ambos. jsPDF añade 30,19 MB. | Entrada específica para Node, adecuada en principio para el mismo Route Handler. Requiere adaptar el helper del prototipo al servidor y probar empaquetado. | Versiones con correcciones de seguridad. La API pública consultada documenta texto y paginación, pero carece de una API documentada de árbol de etiquetas para cumplir D5 con este alcance. [Registro de jsPDF](https://registry.npmjs.org/jspdf/4.2.1) · [Uso de jsPDF en Node](https://github.com/parallax/jsPDF#running-in-nodejs) · [Versiones de jsPDF](https://github.com/parallax/jsPDF/releases). |
| C · `docx` + `playwright@1.66.0` y Chromium | MIT para DOCX, Apache 2.0 para Playwright y `playwright-core` (5,11 MB + 14,15 MB), más Chromium y sus licencias de terceros. | Playwright declara Node ≥20. `page.pdf({ tagged: true })` requiere Chromium instalado con bibliotecas de sistema compatibles con la imagen de Railway. Implica provisionar el binario en el despliegue y medir arranque y memoria. | Versiones frecuentes de Playwright con navegador acoplado a cada versión. La plantilla HTML puede compartir semántica de impresión, con mantenimiento del navegador y su imagen de ejecución. [Registro de Playwright](https://registry.npmjs.org/playwright/1.66.0) · [Registro de Playwright Core](https://registry.npmjs.org/playwright-core/1.66.0) · [API de PDF](https://playwright.dev/docs/api/class-page#page-pdf) · [Dependencias de navegador](https://playwright.dev/docs/browsers#install-system-dependencies) · [Versiones de Playwright](https://github.com/microsoft/playwright/releases). |

La opción A cubre Word y la estructura accesible de PDF con un proceso Node. La B conserva la librería visual del prototipo. La C permite maquetar en HTML con el coste operativo de Chromium en el servicio público.

## Coste

- La opción A añade unos 25,47 MB en paquetes directos de producción antes de transitivas y fuentes. Los tamaños de la tabla corresponden a `dist.unpackedSize` de npm, no al despliegue medido. Los paquetes se importan solo en el backend de generación.
- Verificar con `npm ci`, tipos, `next build` y arranque de un artefacto de Railway/Railpack en Node 24. Descargar los tres formatos de recurso, comprobar que el artefacto incluya la fuente y los recursos internos de PDFKit y medir duración y memoria con el caso multipágina. Considerar `serverExternalPackages` o trazas de archivos solo si la prueba identifica una necesidad. [Runtime de Node de Railpack](https://railpack.com/languages/node) · [Paquetes de servidor en Next.js](https://nextjs.org/docs/app/api-reference/config/next-config-js/serverExternalPackages) · [Licencia de Source Sans](https://github.com/adobe-fonts/source-sans/blob/release/LICENSE.md).
- Conservar `@types/node` mayor 24 en el proyecto. Comprobar que las declaraciones de `@types/pdfkit` cubran la API de etiquetas de la versión elegida. Si un paquete impide mantener el toolchain o los criterios de PDF, volver al responsable con la evidencia antes de cambiar la opción aprobada.

## Cómo revertir

Retirar la ruta automática y las referencias a los generadores siguiendo el rollback de 006 (B1), conservar los recursos originales de 010 y quitar las dependencias y la fuente incorporadas por este ADR con el gestor de paquetes. Si se sustituye el generador, conservar el contrato público y repetir las pruebas de apertura, contenido y accesibilidad.

## Fuentes (consultadas el 2026-12-14)

- https://www.npmjs.com/package/docx · https://www.npmjs.com/package/pdfkit · https://www.npmjs.com/package/jspdf · https://www.npmjs.com/package/playwright (versión, licencia, `engines` y tamaño verificados con `npm view` el 2026-12-14: docx 9.16.2 MIT 20,6 MB; pdfkit 0.21.0 MIT 4,8 MB; jspdf 4.2.1 MIT 30,2 MB; playwright 1.66.0 Apache-2.0 Node ≥ 20).
- Metadatos npm de las versiones indicadas (`license`, `engines`, `dist.unpackedSize`, `exports` y dependencias), releases oficiales y documentación enlazada en las opciones.
- Prueba de compatibilidad de aplicación y despliegue pendiente del ADR aprobado y de la implementación.
