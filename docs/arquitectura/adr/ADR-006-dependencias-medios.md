# ADR-006 · Dependencias para optimización y subida de medios

- Estado: **aceptado** (Board, `gate_a83aaa1018d1`, 2026-12-05 · `windows/spec005-medios`@`59fbba6`; enmienda Mega Blog HTML 2026-12-05)
- Fecha: 2026-12-05 · Revisar en: spec 010 (CMS de medios) o si se incorpora transcodificación de video

## Decisión
Adoptar la **opción A de P1** (spec 005) junto con `@aws-sdk/client-s3@3.1185.0` (ya aprobado en ADR-001):
- **`sharp@0.35.6`** (`Apache-2.0`, `node >= 20.9.0`): optimización de imágenes en servidor (auto-rotación, eliminación de EXIF/GPS, recorte 16:9 a 1200 × 675 px en `banners`, redimensionado por carpeta con `limitInputPixels: 40_000_000`, salida WebP) y soporte nativo de `next/image` en Railway (RF-38, RNF-08).
- **`@aws-sdk/s3-request-presigner@3.1185.0`** (`Apache-2.0`, `node >= 20.0.0`): generación de URLs prefirmadas `PUT` de corta duración (≤ 300 s) contra `R2_ENDPOINT` fijando `Content-Type` y `Content-Length` para videos MP4/WebM ≤ 100 MB sin pasar el cuerpo por Next.js (RF-36, RNF-03).
- **Extractor HTML propio sin dependencias** (`src/lib/media/blog-html.ts`, ~150 líneas): extrae hasta los últimos 6 artículos de `https://www.megatravel.pe/es/blog` (`MEGA_BLOG_URL`, sin feed RSS/Atom) mediante escaneo lineal libre de ReDoS sobre `#blogResults`, decodifica entidades acotadas y limpia texto con `plain()` (RF-70).

Se descarta:
- **`cheerio` / `htmlparser2` (y `fast-xml-parser`, evaluado antes de verificar que `/es/blog` no publica RSS/Atom):** incorporan dependencias externas de runtime innecesarias para leer un documento HTML acotado (~116 KB) con 4 selectores conocidos; un extractor puro sin dependencias cubre RF-70 con 0 dependencias adicionales.
- **Cero dependencias fuera de ADR-001 (opción C):** subir videos de 100 MB por Node.js arriesga OOM/timeout en la única instancia de Railway, y Cloudflare Image Transformations introduce riesgo de coste sobre la cuota gratuita sin limpiar EXIF en la subida.
- **Transcodificación con `ffmpeg` (P2-B):** satura CPU/RAM de 1 instancia en Railway; los videos subidos se validan y sirven con `<video controls preload="none">` y para piezas pesadas se enlaza YouTube/Vimeo (P2-A).

## Motivo y trade-offs
- Cumple RF-36, RF-38, RF-70, RNF-02 y RNF-08 con solo 2 dependencias nuevas de runtime (`Apache-2.0`, compatibles con Node 24 LTS).
- **Coste:** `sharp` usa binarios nativos (`libvips`); DevOps valida `npm ci` y el despliegue en Railpack/Railway (`develop`).
- **Coste:** el extractor HTML propio depende de la estructura de `www.megatravel.pe/es/blog` y exige tests sobre el fixture real (`docs/specs/005-medios-promocion/fixtures/mega-blog.html`); si un rediseño devuelve 0 artículos, la sincronización falla sin sobrescribir `blog_posts` y dispara la alerta del cron.

## Impacto por agente
- **DevOps:** instala `@aws-sdk/client-s3@3.1185.0`, `sharp@0.35.6` y `@aws-sdk/s3-request-presigner@3.1185.0` en `package.json`/`package-lock.json` (T2), verifica CI/build y configura CORS de R2 restringido a `APP_ORIGIN`.
- **Backend:** implementa `src/lib/media/blog-html.ts` sin dependencias (T4), `storage.ts` y `optimize.ts` (T5).
- **Frontend:** consume `next/image` respaldado por `sharp` en Railway (T7, T11, T12). **Auditor:** revisa vulnerabilidades en T2, anti-SSRF/saneamiento/anti-ReDoS en T4 y magic bytes/`limitInputPixels` en T5.

## Cómo revertir
Reemplazar la llamada interna de `optimize.ts` o `createVideoUploadUrl` en `storage.ts` (encapsulados en `src/lib/media/`) y retirar la dependencia mediante un nuevo ADR. Sustituir el extractor HTML afecta solo a `src/lib/media/blog-html.ts`.

## Fuentes (consultadas el 2026-12-05)
- `sharp@0.35.6` (`Apache-2.0`, `node >= 20.9.0`): https://www.npmjs.com/package/sharp/v/0.35.6 · https://registry.npmjs.org/sharp/latest
- `@aws-sdk/s3-request-presigner@3.1185.0` (`Apache-2.0`, `node >= 20.0.0`): https://www.npmjs.com/package/@aws-sdk/s3-request-presigner/v/3.1185.0 · https://registry.npmjs.org/@aws-sdk/s3-request-presigner/latest
- `@aws-sdk/client-s3@3.1185.0` (ADR-001, `Apache-2.0`): https://www.npmjs.com/package/@aws-sdk/client-s3/v/3.1185.0 · https://registry.npmjs.org/@aws-sdk/client-s3/latest
- Inspección directa de `https://www.megatravel.pe/es/blog` (2026-12-05): respuesta `text/html;charset=UTF-8` (~116 KB, sin feed RSS/Atom ni `<link rel="alternate">`), fixture recortado en `docs/specs/005-medios-promocion/fixtures/mega-blog.html`.
- Spec 005: `docs/specs/005-medios-promocion/spec.md` (R2, R3, R6, §6 P1–P2 y §7).
