# Spec 024 · PR A — menú fijo, sin contador, imágenes e impresión

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans. Steps use checkbox (`- [ ]`) syntax.

**Goal:** R1 a R5 de la spec 024.
**Architecture:** clases Tailwind y marcado en el menú y la ficha; se elimina el contador del menú con su consulta. Sin migraciones ni dependencias.
**Tech Stack:** Next.js 16, React 19, Tailwind v4, Vitest, Playwright (solo capturas y PDF de impresión).
**Spec:** `docs/specs/024-ajustes-panel-ficha-promociones/spec.md`

## Global Constraints
- Solo tokens y clases existentes. Nada de dependencias, migraciones ni imágenes nuevas.
- Panel y Operaciones: 1280 y 1440 px. Ficha pública: 360, 760 y 1280 px, más un PDF A4 de impresión.
- Las tarjetas del catálogo, redes y Experiencias no cambian.

## Review Focus
- Ventana baja (1280×600): el menú sigue siendo usable (scroll propio solo ahí).
- Menú plegado y menú móvil (< 640 px) del Panel siguen funcionando como hoy.
- Galería con una sola imagen o sin imágenes: el hueco vacío también es 16:9.
- Foto del itinerario vertical: se recorta centrada, sin deformarse.
- Impresión de un programa largo (20 días, 15 tours): ningún día ni tarjeta partido.

---

### Task 1: Menú lateral (R1, R2)
**Files:** `src/app/admin/_shell/{sidebar,shell,shell.test}.tsx`, `src/app/admin/layout.tsx`, y `src/lib/content/board.ts`(+test) solo si `retiringSoonCount` queda sin uso.
- [ ] Tests: el `<aside>` lleva `sm:sticky sm:top-0 sm:h-dvh sm:self-start`; «Salidas y cupos» no muestra número ni el aviso de error; `CmsShell` ya no recibe `retirementCount`.
- [ ] Implementar; borrar `RetirementBadge`, `RetirementError`, `badgeFor` y lo que knip marque sin uso.
- [ ] Commit `fix(admin): keep the side menu fixed and drop the retirement counter`.

### Task 2: Imágenes (R3, R4)
**Files:** `src/components/programs/detail/gallery.tsx`, `src/components/programs/program-detail-sections.tsx` (itinerario y relacionados) y sus tests.
- [ ] Tests: principal, hueco vacío y miniaturas `aspect-video`; fotos del itinerario `aspect-video` sin variante móvil distinta; relacionados `aspect-square` como `program-card.tsx`. `object-cover` centrado en todas.
- [ ] Ajustar `sizes` de next/image a los nuevos anchos.
- [ ] Commit `feat(programs): use 16:9 images on the program page and square related cards`.

### Task 3: Impresión (R5)
**Files:** los componentes de la ficha con variantes `print:` y `src/app/globals.css` (`@media print`).
- [ ] Generar con Playwright `page.pdf({ format: "A4" })` de un programa sintético largo, antes y después, y revisar las páginas.
- [ ] Imagen principal visible en impresión (16:9, ancho completo); fotos del itinerario siguen ocultas.
- [ ] Tours: descripción completa (sin `line-clamp` ni `overflow-clip` al imprimir); imágenes de tours y relacionados cargadas antes de imprimir (sin `loading="lazy"` efectivo en impresión).
- [ ] `break-inside-avoid` en días, tarjetas, tablas y bloques; sin márgenes negativos ni desbordes a la derecha en A4.
- [ ] Commit `fix(programs): print the program page in order without cut content`.

### Verificación
`bash scripts/with-test-db.sh npx vitest run <archivos de test tocados> --hookTimeout=60000 --testTimeout=60000` y `npm run lint && npm run typecheck && npm run dup && npm run knip`, código 0 una vez. Capturas: Panel y Operaciones a 1280×800 (arriba y con scroll), ficha a 360 y 1280 (cabecera e itinerario), relacionados, y el PDF A4 antes/después.
