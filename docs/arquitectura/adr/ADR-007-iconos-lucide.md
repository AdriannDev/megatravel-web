# ADR-007 · Iconos con `lucide-react`

- Estado: **aceptado** (responsable, 2026-12-11, con la spec 014)
- Fecha: 2026-12-11 · Revisar en: spec 019 (Operaciones) o al actualizar la versión

## Decisión
Adoptar **`lucide-react@0.511.0`** (licencia ISC, peer `react ^16.5.1 || ^17 || ^18 || ^19`) como única librería de iconos del CMS y de Operaciones, con versión exacta en `package.json` e importación por nombre de cada icono (tree-shaking).

## Motivo
- El prototipo, que es la referencia visual (diseño 2026-12-11 §2), usa `lucide-react@0.511.0` en el menú lateral, la barra superior y todas las pantallas del CMS y Operaciones. Usar la misma versión garantiza iconos idénticos.
- Alternativa descartada: copiar los SVG a mano. Son decenas de iconos en 4 zonas; mantenerlos a mano duplica trabajo y se desalinea del prototipo.
- Alternativa descartada: la última versión (`1.90.0` en npm el 2026-12-11). Algunos nombres y trazos cambian entre la rama 0.x y la 1.x; se actualizará con un ADR propio cuando el prototipo lo haga.

## Coste
- Una dependencia de runtime sin dependencias propias. Los iconos se importan uno a uno, así que solo se empaquetan los usados.

## Cómo revertir
Sustituir los imports de `lucide-react` por SVG propios y quitar la dependencia con `npm uninstall`.

## Fuentes (consultadas el 2026-12-11)
- Registro npm, `npm view lucide-react version license peerDependencies`: https://www.npmjs.com/package/lucide-react
- `prototipos-mega-web/package-lock.json` (`lucide-react-0.511.0.tgz`).
