# ADR-006 · Dependencias para optimización y subida de medios

- Estado: **aceptado** (Board, `gate_a83aaa1018d1`, 2026-12-05 · `windows/spec005-medios`@`59fbba6`)
- Fecha: 2026-12-05 · Revisar en: spec 010 (CMS de medios) o si se incorpora transcodificación de video

## Decisión
Adoptar la **opción A de P1** (spec 005) junto con `@aws-sdk/client-s3@3.1185.0` (ya aprobado en ADR-001):
- **`sharp@0.35.6`** (`Apache-2.0`, `node >= 20.9.0`): optimización de imágenes en servidor (auto-rotación, eliminación de EXIF/GPS, recorte 16:9 a 1200 × 675 px en `banners`, redimensionado por carpeta con `limitInputPixels: 40_000_000`, salida WebP) y soporte nativo de `next/image` en Railway (RF-38, RNF-08).
- **`@aws-sdk/s3-request-presigner@3.1185.0`** (`Apache-2.0`, `node >= 20.0.0`): generación de URLs prefirmadas `PUT` de corta duración (≤ 300 s) contra `R2_ENDPOINT` fijando `Content-Type` y `Content-Length` para videos MP4/WebM ≤ 100 MB sin pasar el cuerpo por Next.js (RF-36, RNF-03).
- **Parser RSS 2.0 / Atom propio sin dependencias** (`src/lib/media/rss.ts`, ~130 líneas): rechaza `<!DOCTYPE`/`<!ENTITY` y extrae los últimos 6 artículos limpios con `plain()` (RF-70).

Se descarta:
- **`fast-xml-parser` (`5.12.1`, MIT):** incorpora un parser XML generalista con historial reciente de vulnerabilidades de expansión de entidades; un parser acotado a RSS 2.0/Atom cubre RF-70 con 0 dependencias.
- **Cero dependencias fuera de ADR-001 (opción C):** subir videos de 100 MB por Node.js arriesga OOM/timeout en la única instancia de Railway, y Cloudflare Image Transformations introduce riesgo de coste sobre la cuota gratuita sin limpiar EXIF en la subida.
- **Transcodificación con `ffmpeg` (P2-B):** satura CPU/RAM de 1 instancia en Railway; los videos subidos se validan y sirven con `<video controls preload="none">` y para piezas pesadas se enlaza YouTube/Vimeo (P2-A).

## Motivo y trade-offs
- Cumple RF-36, RF-38, RF-70, RNF-02 y RNF-08 con solo 2 dependencias nuevas de runtime (`Apache-2.0`, compatibles con Node 24 LTS).
- **Coste:** `sharp` usa binarios nativos (`libvips`); DevOps valida `npm ci` y el despliegue en Railpack/Railway (`develop`).
- **Coste:** el parser RSS propio exige tests sobre fixtures RSS 2.0/Atom reales, a cambio de acotar la superficie de ataque XML.

## Impacto por agente
- **DevOps:** instala `@aws-sdk/client-s3@3.1185.0`, `sharp@0.35.6` y `@aws-sdk/s3-request-presigner@3.1185.0` en `package.json`/`package-lock.json` (T2), verifica CI/build y configura CORS de R2 restringido a `APP_ORIGIN`.
- **Backend:** implementa `src/lib/media/rss.ts` sin dependencias (T4), `storage.ts` y `optimize.ts` (T5).
- **Frontend:** consume `next/image` respaldado por `sharp` en Railway (T7, T11, T12). **Auditor:** revisa vulnerabilidades en T2, rechazo de `<!DOCTYPE`/`<!ENTITY` en T4 y magic bytes/`limitInputPixels` en T5.

## Cómo revertir
Reemplazar la llamada interna de `optimize.ts` o `createVideoUploadUrl` en `storage.ts` (encapsulados en `src/lib/media/`) y retirar la dependencia mediante un nuevo ADR. Sustituir el parser RSS afecta solo a `src/lib/media/rss.ts`.

## Fuentes (consultadas el 2026-12-05)
- `sharp@0.35.6` (`Apache-2.0`, `node >= 20.9.0`): https://www.npmjs.com/package/sharp/v/0.35.6 · https://registry.npmjs.org/sharp/latest
- `@aws-sdk/s3-request-presigner@3.1185.0` (`Apache-2.0`, `node >= 20.0.0`): https://www.npmjs.com/package/@aws-sdk/s3-request-presigner/v/3.1185.0 · https://registry.npmjs.org/@aws-sdk/s3-request-presigner/latest
- `@aws-sdk/client-s3@3.1185.0` (ADR-001, `Apache-2.0`): https://www.npmjs.com/package/@aws-sdk/client-s3/v/3.1185.0 · https://registry.npmjs.org/@aws-sdk/client-s3/latest
- `fast-xml-parser@5.12.1` (descartado, `MIT`): https://www.npmjs.com/package/fast-xml-parser/v/5.12.1 · https://registry.npmjs.org/fast-xml-parser/latest
- Spec 005: `docs/specs/005-medios-promocion/spec.md` (R2, R3, R6, §6 P1–P2 y §7).
