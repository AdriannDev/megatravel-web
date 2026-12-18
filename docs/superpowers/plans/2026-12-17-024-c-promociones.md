# Spec 024 · PR C — diseños de campaña de las promociones (R9 a R13)

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans. Steps use checkbox (`- [ ]`) syntax.

**Goal:** que cada promoción elija «Diseño de etiqueta» y «Estilo de tarjeta», y que catálogo y ficha los muestren con los diseños de la guía de la agencia.
**Architecture:** enum nuevo `promotion_design` y valor nuevo `triple_incentivo` en `promotion_style`; la presentación vive en componentes de etiqueta/cinta reutilizados por tarjeta, ficha y filtro. Colores como tokens en `globals.css`.
**Spec:** `docs/specs/024-ajustes-panel-ficha-promociones/spec.md`. **Guía visual (privada):** `C:/Users/KelingMireyaMachacua/megatravel-auditoria/024/estilos-promociones.md` — medidas, colores, SVG y CSS de referencia; manda la spec si difieren.

## Global Constraints
- Diseños: `generica` «Genérica», `fiestas_patrias` «Fiestas Patrias», `semana_santa` «Semana Santa», `crucero_mega` «Crucero Mega», `ano_nuevo` «Año Nuevo», `san_valentin` «San Valentín». Estilos: `estandar` «Normal», `flash_sale` «Flash Sale», `triple_incentivo` «Triple Incentivo».
- Migración `drizzle/0017_promotion_design.sql`: crea `promotion_design` y la columna `design` NOT NULL DEFAULT `generica`; añade `triple_incentivo` a `promotion_style`; pasa las filas `cinta` a `estandar` (hoy se ven igual). Rollback en `drizzle/rollback/0017_*.down.sql`. El valor `cinta` queda en el enum sin uso y el formulario deja de ofrecerlo.
- Colores de la guía como tokens `--color-promo-*` en `globals.css`; nada de hex sueltos en componentes. Animación de brillo solo con `prefers-reduced-motion: no-preference`.
- «¡Últimos cupos!» y la tarjeta naranja de Flash Sale no cambian de diseño.
- Sin dependencias nuevas. SVG de las etiquetas en línea, con IDs de degradado únicos (`useId`).

## Review Focus
- Tarjeta con Flash Sale y Triple Incentivo a la vez: gana Flash Sale; Triple Incentivo pasa al cuerpo como etiqueta.
- Texto azul de más de 18 caracteres: franja superior de ancho completo, sin cortes.
- «Nuevo» con texto propio largo (24 caracteres): tamaño `short`/`medium`/`long` según la regla de la guía.
- Promoción San Valentín renombrada: el filtro y la etiqueta muestran el texto nuevo con corazones.
- 360 px con dos columnas de tarjetas: cintas sin tapar el botón ni bloquear clics.

---

### Task 1 (backend): datos y salida
**Files:** `src/db/schema/taxonomy.ts`, `drizzle/0017_*`, `drizzle/rollback/0017_*`, `drizzle/meta/*`, `src/db/schema.test.ts`, `src/lib/content/promotions.ts` (`parsePromotionInput`, CRUD), `src/app/admin/promociones/*/actions.ts`, auditoría, consultas del catálogo y de la ficha que entregan promociones (tarjetas, salidas, facetas), JSON público si expone promociones; y sus tests.
- [ ] Tests: validar y guardar `design` y `style` (con versión y auditoría); rechazar `cinta` en altas nuevas; la tarjeta recibe `{ style, design, label }` de sus promociones; las salidas de la ficha reciben `design`; las facetas de promoción incluyen `design`.
- [ ] Migración con drizzle-kit y prueba de que una fila `cinta` pasa a `estandar`.
- [ ] Commit `feat(promotions): add label design and triple incentive style`.

### Task 2 (interfaz): formulario, tarjetas y cintas (R9 a R11)
**Files:** `src/app/admin/promociones/_promociones/editor.tsx`, `src/components/programs/program-card.tsx`, componente nuevo de cinta en `src/components/promo/`, `src/app/globals.css`, y sus tests.
- [ ] Formulario: selects «Diseño de etiqueta» y «Estilo de tarjeta» con vista previa de la etiqueta.
- [ ] Tarjeta: cintas diagonales de la guía (Flash Sale, Triple Incentivo, «Nuevo» y su texto propio) en lugar del chip amarillo, con la prioridad de R10; tarjeta azul de Triple Incentivo (R11) en vista tarjetas y lista.
- [ ] Commit `feat(catalog): campaign ribbons and triple incentive card`.

### Task 3 (interfaz): etiquetas especiales y filtro (R12, R13)
**Files:** componente de etiqueta en `src/components/promo/`, `program-card.tsx` (cuerpo), `src/components/programs/detail/departures-calendar.tsx` (sustituye el `Tag` neutro), `src/components/programs/catalog-filters.tsx`, `globals.css`, y sus tests.
- [ ] Seis etiquetas de la guía; en tarjetas destacadas siguen las reglas de color de la guía.
- [ ] Filtro: botón rojo con corazón y marca de selección para diseño San Valentín; los demás igual que hoy.
- [ ] Commit `feat(promotions): special campaign labels and valentine filter`.

### Verificación
Por tarea, tests de los archivos tocados con `bash scripts/with-test-db.sh npx vitest run …` y sensores; `npm run build` una vez al final. Capturas (datos inventados): formulario a 1280; catálogo a 360, 760 y 1280 con Flash Sale, Triple Incentivo (corto y largo), Nuevo y varias etiquetas; ficha con salidas de cada diseño; filtro San Valentín seleccionado y sin seleccionar.
