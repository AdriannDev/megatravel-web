# Spec 017 · UX

Referencia visual y de comportamiento: prototipo @ `7ab149e` (rutas en `spec.md`). Informe de brechas con archivo y línea de cada elemento: anexo de esta carpeta, `brechas.md`.

## Criterios generales

| ID | Criterio |
|---|---|
| UX1 | Fidelidad visual a 360, 768 y 1280 px contra el prototipo (`npm run dev` en `prototipos-mega-web/operaciones-next`, puerto 3000): portada `/` y una ficha `/programas/<slug>`. Capturas lado a lado en `qa/`. |
| UX2 | Tokens nuevos aditivos en `globals.css` (`--color-detail-*`, `--shadow-detail-*`, radios que falten); no se sobrescriben `--color-cms-*`, `--color-mt-*` ni los `--color-home-*` existentes salvo los tonos de §2 de la spec. |
| UX3 | Pictogramas con `lucide-react`; no se copian los SVG del prototipo a `public/`. Inter con `--font-home`. |
| UX4 | Diálogos: `<dialog>.showModal()`, `aria-labelledby`, Escape, clic en el fondo solo si el gesto empezó fuera, foco inicial en Cerrar o `[data-initial-focus]`, foco devuelto al disparador. Un componente común. |
| UX5 | Carruseles: flechas desactivadas en los extremos, puntos con `aria-current` y ≥ 44 × 44 px, pista enfocable, snap. Un componente común (tours, relacionados, fotos del itinerario). |
| UX6 | Movimiento: pase automático de galería (2,8 s) y experiencias se desactivan con `prefers-reduced-motion`; scroll suave también. |
| UX7 | Navegación fija: umbral de 145 px para la sección activa, `aria-current="location"`, listener pasivo con `requestAnimationFrame`. |
| UX8 | Barra móvil ≤ 760 px con área segura (`env(safe-area-inset-bottom)`) y relleno inferior de la página para no tapar contenido. |
| UX9 | Sin JavaScript la ficha muestra todo el contenido (secciones completas en línea o enlaces a anclas); las islas interactivas son Client Components pequeños. |
| UX10 | Textos del prototipo en español, con «Últimos cupos» (no «Últimas plazas»). Precios con `formatUsd`. Fecha de salida «Lun 14 ene. 2027». |
| UX11 | Estados vacíos: sección oculta; galería sin fotos «Galería en preparación»; tour sin imagen con marcador estilizado. |
| UX12 | Impresión: ocultar cabecera, pie, navegación fija, barra móvil, reel y diálogos. |
