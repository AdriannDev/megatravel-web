# 025 B · Imagen en tours propios · Plan de implementación

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Que cada tour propio de un programa pueda tener una imagen opcional que la ficha muestre (R4).

**Architecture:** Columna opcional `optional_tours.media_asset_id` (FK `media_assets`, `ON DELETE RESTRICT`), guardada por el grupo `tours` del editor con su versión y auditoría actuales. La lectura pública resuelve las imágenes de tours propios y del catálogo con la misma lógica. La UI reutiliza el `MediaPicker context="tours"` de `CreateTour`.

**Tech Stack:** Drizzle + PostgreSQL 18, Next.js 16 Server Actions, React 19, Vitest.

**Spec:** `docs/specs/025-ajustes-ficha-operaciones-reservas/spec.md` (R4).

## Global Constraints

- Migración `0018` generada con drizzle-kit (meta y journal), con `drizzle/rollback/0018_*.down.sql` siguiendo el patrón de `0016`.
- Sin dependencias ni cambios de lockfile. Imagen opcional; sin imagen sigue «Imagen no disponible».
- Solo imágenes (`media_assets.kind = 'image'`).
- Panel solo escritorio (1280/1440).

## Review Focus

- Borrar desde la Biblioteca una imagen usada por un tour propio: se bloquea y la lista de usos muestra el tour y su programa.
- Clonar un programa: el tour propio clonado conserva la imagen.
- Guardar tours propios con un `mediaAssetId` inexistente o que es un vídeo: rechazo de validación, sin cambios.
- «Añadir también al catálogo» con imagen: el tour del catálogo se crea con la misma imagen.
- Programa con tours propios con imagen y tours del catálogo: cada tarjeta pública muestra su propia imagen, en su orden.

---

### Task 1 (backend): columna, guardado y lectura

**Files:**
- Modify: `src/db/schema/catalog.ts:170-178` (`optionalTours.mediaAssetId`, índice)
- Create: `drizzle/0018_*.sql`, `drizzle/meta/*`, `drizzle/rollback/0018_*.down.sql`
- Modify: `src/lib/content/blocks.ts:75-80` (parse + insert), `:281-290` (alta en catálogo con imagen), `:342-358` (`listProgramTours` devuelve el `mediaAssetId` propio)
- Modify: `src/lib/content/public-detail.ts:114-117` (imágenes de tours propios además del catálogo)
- Modify: `src/lib/content/delete.ts:108-113` y `src/lib/media/library.ts:47-52,84-86` (usos de la imagen incluyen tours propios, con el programa)
- Check: `src/lib/content/clone.ts` copia la columna; `src/lib/content/editor.ts` la pasa al editor; la auditoría del grupo `tours` registra el cambio de imagen.
- Tests: `blocks.test.ts`, `public-detail.test.ts`, `clone.test.ts`, `delete.test.ts` / `library.test.ts`, `src/db/schema.test.ts` (rollback 0018)

**Interfaces:**
- Produces: fila de tour propio `{ id, name, body, amount, position, shared: false, city: null, mediaAssetId: string | null }` en `listProgramTours`; el spec `tours` acepta `mediaAssetId: string | null` (uuid de imagen existente o null).

- [ ] **Step 1: Tests que fallan** — guardar un tour propio con imagen y releerlo; rechazo con id inexistente o de vídeo; `addToCatalog` crea el tour de catálogo con la imagen; la ficha pública devuelve `imageUrl` del tour propio; borrar la imagen en uso devuelve bloqueo y la lista de usos la incluye; clonar conserva la imagen; rollback de 0018 deja la tabla como antes.
- [ ] **Step 2:** verlos fallar.
- [ ] **Step 3:** implementar y generar la migración (`npx drizzle-kit generate`), más el rollback manual.
- [ ] **Step 4:** tests en verde.
- [ ] **Step 5: Commit** `feat(tours): store an optional image on program tours`

### Task 2 (UI): selector de imagen en el tour propio

**Files:**
- Modify: `src/app/admin/programas/[id]/_editor/block-7.tsx:190-235` (fieldset del tour propio y vista de lectura)
- Test: `block-7.test.tsx` (o el test del editor existente)

**Interfaces:**
- Consumes: `mediaAssetId` del tour propio (Task 1) y la URL resuelta para la miniatura (misma función `image(tour)` que usan los tours del catálogo).

- [ ] **Step 1: Test** — en edición, cada tour propio muestra «Imagen» con miniatura, «Elegir de biblioteca» / «Cambiar imagen» y «Quitar imagen»; elegir una imagen la marca como cambio pendiente del grupo `tours`; en lectura se ve la miniatura.
- [ ] **Step 2:** verlo fallar.
- [ ] **Step 3:** implementar copiando el bloque «Imagen» de `CreateTour` (`MediaPicker context="tours"`, `SafeImage`, botones con los estilos del kit). Bloqueado (`editing.blocked`) deshabilita los botones.
- [ ] **Step 4:** test en verde.
- [ ] **Step 5: Commit** `feat(tours): pick an image for program tours in the editor`

### Verificación final

- `bash scripts/with-test-db.sh npx vitest run <tests tocados> --hookTimeout=60000 --testTimeout=60000` → código 0.
- `npm run lint && npm run typecheck && npm run dup && npm run knip` → código 0.
- Capturas en `megatravel-auditoria/025/b/`: editor con un tour propio con imagen (1280) y la tarjeta del tour en la ficha (1280 y 360).
