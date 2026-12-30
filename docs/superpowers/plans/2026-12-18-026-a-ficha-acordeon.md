# 026 A · Ficha en acordeón, popup y WhatsApp · Plan de implementación

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Cuatro secciones de la ficha desplegables sin perder SEO, menos espacio vacío, X del popup visible y WhatsApp flotante en la ficha (R1 a R9 y R15 a R17).

**Architecture:** `<details>` nativo renderizado en el servidor, con el contenido completo en el HTML inicial. `DetailFocus`, que ya gestiona las anclas, abre la sección de destino. La impresión muestra el contenido con CSS. Nada de estado de React para abrir o cerrar.

**Tech Stack:** Next.js 16, React 19, Tailwind v4, Vitest.

**Spec:** `docs/specs/026-acordeon-ficha-y-anulados/spec.md`

## Global Constraints

- Sin dependencias, migraciones ni cambios de lockfile. Solo tokens existentes (`--color-home-*`, `--color-detail-*`).
- Web pública responsive: 360, 760 y 1280 px. Foco visible y objetivos táctiles de 44 px.
- Los `id` de sección (`incluye`, `itinerario`, `tarifas`, `opcionales`) y los `*-titulo` no cambian; los `h2` siguen siendo `h2`.
- Salidas, Experiencias, Programas relacionados y Condiciones no son acordeón.

## Review Focus

- Pulsar en el menú fijo una sección cuyo hash ya está en la dirección, después de cerrarla: se vuelve a abrir y se desplaza.
- Abrir una sección de arriba cambia la altura: el menú fijo sigue marcando la sección correcta.
- Programa con solo una o dos de las cuatro secciones: el grupo no deja bordes ni huecos sueltos.
- Imprimir con unas secciones abiertas y otras cerradas: sale todo y al volver quedan como estaban.
- X del popup sobre una imagen totalmente blanca y sobre una totalmente negra.

---

### Task 1: Acordeón, anclas e impresión (R1 a R5)

**Files:**
- Modify: `src/components/programs/program-detail-sections.tsx` (`Inclusions`, `Itinerary`, `HotelsAndRates`, `OptionalTours`)
- Modify: `src/app/programas/[codigo]/detail-focus.tsx`
- Modify: `src/app/globals.css` (bloque `@media print` de la ficha)
- Modify, si hace falta: `src/components/programs/detail/carousel.tsx`
- Test: `program-detail.test.tsx`, `detail-focus.test.tsx`, `carousel.test.tsx`

**Interfaces:**
- Produces: componente local `AccordionSection({ id, kicker, title, children })`: `<section id aria-labelledby>` con un `<details>` sin `open`, cuyo `<summary>` contiene el antetítulo, el `h2` y una flecha decorativa que gira al abrir.

- [ ] **Step 1: Tests** — en el HTML de la ficha hay exactamente cuatro `<details>`, ninguno con `open`, dentro de `#incluye`, `#itinerario`, `#tarifas` y `#opcionales`; cada uno contiene su `h2` en el `<summary>` y su contenido (un servicio incluido, un día, un hotel, un tour). `#experiencias`, `#relacionados`, `#condiciones` y `#salidas` no tienen `<details>` propio. En `DetailFocus`: llegar con `#itinerario`, `hashchange` a `#tarifas` y clic en un enlace `href="#tarifas"` con ese mismo hash ya puesto abren la sección; `#descriptivo` y `#experiencias` no abren nada.
- [ ] **Step 2:** verlos fallar.
- [ ] **Step 3:** implementar. El `OptionalTours` pasa su encabezado al `<summary>`; las flechas del carrusel quedan dentro del contenido, alineadas a la derecha, sin hueco cuando no hay `heading`. El carrusel ya se mide con `ResizeObserver`; comprobar que al abrir queda correcto. Las imágenes de tours dentro del acordeón pasan de `loading="eager"` a carga diferida si no rompe la impresión.
- [ ] **Step 4:** impresión: `::details-content` visible dentro de `#detalle`, más un respaldo para navegadores sin esa regla que abra en `beforeprint` y restaure en `afterprint` solo lo que abrió. El `<summary>` se imprime como título, sin flecha.
- [ ] **Step 5:** tests en verde. **Commit** `feat(program): fold the long detail sections into an accordion`

### Task 2: Espacios y velocidad (R6, R7)

**Files:**
- Modify: `program-detail-sections.tsx` (`Section`, `SectionHeading`, `Conditions`), `program-detail.tsx` (`Presentation`), `departures-calendar.tsx:241`, `detail/experiences.tsx`, `detail/carousel.tsx` (margen bajo el encabezado)
- Test: los existentes de esos archivos

- [ ] **Step 1:** secciones `py-12` en escritorio y `py-8` hasta 760 px; presentación con `pb-12` y `pb-8`; encabezado a contenido `mb-6` (móvil `mb-5`). Las barras del acordeón van seguidas en un solo grupo. Al menos 24 px entre bloques distintos.
- [ ] **Step 2: Test y cambio:** `PIXELS_PER_SECOND = 35` en `experiences.tsx`.
- [ ] **Step 3: Commit** `style(program): tighten section spacing and speed up the passenger photos`

### Task 3: Popup (R8, R9)

**Files:**
- Modify: `src/components/promo/promo-popup.tsx` (botón «Cerrar» e `interval`)
- Test: `promo.test.tsx`

- [ ] **Step 1: Tests** — el carrusel cambia a 1000 ms y no antes; el botón «Cerrar» lleva `cursor-pointer`, fondo oscuro y `text-white` en los tres formatos, y el `className` queda en una línea en el HTML (`src/app/page.test.tsx:140` lo exige).
- [ ] **Step 2:** implementar: círculo oscuro de alta opacidad, más oscuro con el ratón encima, 44 px, foco visible. El estilo «texto» comparte la misma X.
- [ ] **Step 3: Commit** `fix(home): make the popup close button stand out and rotate every second`

### Task 4: Barra de herramientas y WhatsApp (R15 a R17)

**Files:**
- Modify: `src/components/programs/action-bar.tsx` (quitar «Imprimir» y su icono)
- Modify: `src/components/public/whatsapp-contact.tsx`, `src/components/public/home-icons.tsx`
- Modify: `src/components/programs/program-detail.tsx` (renderizar el flotante)
- Test: `action-bar.test.tsx`, `program-detail.test.tsx`, `src/app/programas/[codigo]/page.test.tsx`, `site-shell.test.tsx`

**Interfaces:**
- `WhatsAppContact({ href, desktopOnly? }: { href: string | null; desktopOnly?: boolean })`. En la ficha: `href = programQuoteUrl(contact?.whatsapp, title, code)` y `desktopOnly`, que lo oculta hasta 760 px. Siempre `print:hidden`.

- [ ] **Step 1: Tests** — no hay botón «Imprimir»; Word, PDF, Copiar enlace y Compartir siguen. La ficha con número tiene un solo flotante cuyo enlace menciona el título y el código MTPE, y sin número ninguno. El inicio sigue con uno, también en móvil.
- [ ] **Step 2:** implementar. Icono de WhatsApp nuevo en `home-icons.tsx`: globo con cola y teléfono, trazo redondeado de 1,25 a 1,5, nítido a 26–28 px. Sin copiar paquetes de iconos.
- [ ] **Step 3: Commit** `feat(program): float the WhatsApp button and drop the print button`
